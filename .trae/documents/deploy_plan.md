# Netlify + Supabase 部署计划

## 需求分析

用户新增需求：
1. **数据共享**：两台手机可以共享数据（点菜、看菜单）
2. **定时清空**：每天凌晨12点自动清空已点菜单

这要求使用**持久化数据库**，不能用 JSON 文件。

## 技术方案

### 架构

```
手机A (点菜) → Netlify (前端) → Supabase (数据库) ← 手机B (看菜单)
                                                    ↑
                                              GitHub Actions (定时清空)
```

### 需要修改/创建的文件

| 文件 | 操作 | 说明 |
|------|------|------|
| `netlify.toml` | 新建 | Netlify 配置文件 |
| `supabase/migrations/001_create_tables.sql` | 新建 | 数据库表结构 |
| `src/lib/supabase.ts` | 新建 | Supabase 客户端 |
| `src/api/dishes.ts` | 重写 | 使用 Supabase |
| `src/api/order.ts` | 重写 | 使用 Supabase |
| `src/hooks/useDishes.tsx` | 修改 | 使用 Supabase API |
| `.github/workflows/clear-order.yml` | 新建 | 定时清空任务 |

### 实施步骤

#### 步骤 1：创建 Supabase 项目

1. 访问 https://supabase.com/ 注册登录
2. 创建新项目（免费套餐即可）
3. 获取项目凭证：
   - URL: `https://xxx.supabase.co`
   - API Key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

#### 步骤 2：创建数据库表

**`supabase/migrations/001_create_tables.sql`**：

```sql
-- 菜品表
CREATE TABLE dishes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT[] NOT NULL,
  icon TEXT NOT NULL,
  description TEXT,
  spiciness TEXT DEFAULT 'none',
  tag TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 订单表（按日期存储）
CREATE TABLE orders (
  date TEXT PRIMARY KEY,
  breakfast TEXT[] DEFAULT '{}',
  lunch TEXT[] DEFAULT '{}',
  dinner TEXT[] DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 初始数据
INSERT INTO dishes (id, name, category, icon, description, spiciness, tag) VALUES
('dish-001', '红烧肉', '{"lunch","dinner"}', '🍖', '肥而不腻的红烧肉', 'mild', 'meat'),
('dish-002', '清炒时蔬', '{"lunch","dinner"}', '🥬', '新鲜蔬菜炒制', 'none', 'vegetable'),
-- ... 其他菜品数据

-- 创建索引
CREATE INDEX idx_dishes_category ON dishes USING GIN (category);
```

#### 步骤 3：配置 Supabase 客户端

**`src/lib/supabase.ts`**：

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey);
```

#### 步骤 4：重写 API 层

**`src/api/dishes.ts`**：

```typescript
import type { Dish } from '../types';
import { supabase } from '../lib/supabase';

export async function getDishes(): Promise<Dish[] | null> {
  const { data, error } = await supabase
    .from('dishes')
    .select('*')
    .order('created_at');
  
  if (error) return null;
  return data;
}

export async function saveDishes(dishes: Dish[]): Promise<boolean> {
  const { error } = await supabase
    .from('dishes')
    .upsert(dishes);
  
  return !error;
}

export async function resetDishes(): Promise<boolean> {
  // 这里需要一个重置逻辑，可能需要调用一个特殊的 API
  return false;
}
```

**`src/api/order.ts`**：

```typescript
import type { OrderData } from '../types';
import { supabase } from '../lib/supabase';

export async function getOrder(date: string): Promise<OrderData | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('date', date)
    .single();
  
  if (error || !data) return null;
  
  return {
    date: data.date,
    dishes: {
      breakfast: data.breakfast || [],
      lunch: data.lunch || [],
      dinner: data.dinner || [],
    },
    updatedAt: data.updated_at || '',
  };
}

export async function saveOrder(date: string, dishes: OrderData['dishes']): Promise<OrderData | null> {
  const { data, error } = await supabase
    .from('orders')
    .upsert({
      date,
      breakfast: dishes.breakfast,
      lunch: dishes.lunch,
      dinner: dishes.dinner,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();
  
  if (error || !data) return null;
  
  return {
    date: data.date,
    dishes: {
      breakfast: data.breakfast || [],
      lunch: data.lunch || [],
      dinner: data.dinner || [],
    },
    updatedAt: data.updated_at || '',
  };
}

export async function clearOrder(date: string): Promise<boolean> {
  const { error } = await supabase
    .from('orders')
    .update({
      breakfast: [],
      lunch: [],
      dinner: [],
      updated_at: new Date().toISOString(),
    })
    .eq('date', date);
  
  return !error;
}
```

#### 步骤 5：修改 useDishes Hook

**`src/hooks/useDishes.tsx`**：

```typescript
// 使用 Supabase API 替代本地存储
import { getDishes, saveDishes, resetDishes } from '../api/dishes';

// 初始化时从 Supabase 获取数据
useEffect(() => {
  getDishes().then((remoteDishes) => {
    if (remoteDishes && remoteDishes.length > 0) {
      setDishes(remoteDishes.map(migrateDish));
    }
  });
}, []);

// 修改时同步到 Supabase
useEffect(() => {
  saveDishes(dishes);
}, [dishes]);
```

#### 步骤 6：创建定时清空任务

**`.github/workflows/clear-order.yml`**：

```yaml
name: Clear Daily Order

on:
  schedule:
    - cron: '0 4 * * *'  # UTC 时间 4:00 = 北京时间 12:00

jobs:
  clear:
    runs-on: ubuntu-latest
    steps:
      - name: Clear today's order
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
        run: |
          # 获取今天的日期
          TODAY=$(date +%Y-%m-%d)
          
          # 调用 Supabase API 清空订单
          curl -X POST "$SUPABASE_URL/rest/v1/orders" \
            -H "apikey: $SUPABASE_SERVICE_KEY" \
            -H "Authorization: Bearer $SUPABASE_SERVICE_KEY" \
            -H "Content-Type: application/json" \
            -H "Prefer: return=representation" \
            -d "{\"date\":\"$TODAY\",\"breakfast\":[],\"lunch\":[],\"dinner\":[]}"
```

#### 步骤 7：配置环境变量

在 Netlify 项目设置中添加：

| 变量名 | 值 |
|--------|-----|
| `VITE_SUPABASE_URL` | Supabase 项目 URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase 匿名 API Key |

在 GitHub Secrets 中添加：

| 变量名 | 值 |
|--------|-----|
| `SUPABASE_URL` | Supabase 项目 URL |
| `SUPABASE_SERVICE_KEY` | Supabase Service Role Key |

#### 步骤 8：创建 Netlify 配置

**`netlify.toml`**：

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### 部署流程

1. **创建 Supabase 项目** → 创建数据库表
2. **安装依赖**：
   ```bash
   npm install @supabase/supabase-js
   ```
3. **配置环境变量**：
   - Netlify：VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
   - GitHub：SUPABASE_URL, SUPABASE_SERVICE_KEY
4. **本地测试**：
   ```bash
   npm run dev
   ```
5. **部署到 Netlify**：
   ```bash
   netlify deploy --prod
   ```

### 关键功能

#### 数据共享
- 所有数据存储在 Supabase 数据库
- 两台手机访问同一个网站，读取同一份数据
- 实时更新：修改后立即同步

#### 定时清空
- 使用 GitHub Actions 每天凌晨 12 点执行
- 自动清空当天的订单数据
- 第二天可以重新点菜

### 注意事项

1. **Supabase 免费额度**：
   - 存储空间：500MB
   - 每月请求：10,000 次 API 调用
   - 对于家庭应用完全足够

2. **安全**：
   - 使用匿名 Key 进行前端访问
   - 使用 Service Key 进行定时任务
   - 配置 RLS (Row Level Security) 保护数据

3. **实时同步**：
   - Supabase 支持实时订阅
   - 可以实现菜品/订单的实时更新通知

### 操作清单

- [ ] 创建 Supabase 项目
- [ ] 创建数据库表
- [ ] 安装 supabase-js 依赖
- [ ] 创建 `src/lib/supabase.ts`
- [ ] 重写 `src/api/dishes.ts`
- [ ] 重写 `src/api/order.ts`
- [ ] 修改 `src/hooks/useDishes.tsx`
- [ ] 创建 `.github/workflows/clear-order.yml`
- [ ] 配置 Netlify 环境变量
- [ ] 配置 GitHub Secrets
- [ ] 本地测试
- [ ] 部署到 Netlify

### 风险处理

1. **数据丢失**：
   - Supabase 提供自动备份
   - 定期导出数据作为备份

2. **服务中断**：
   - 监控 Supabase 和 Netlify 的状态
   - 设置邮件提醒

3. **性能限制**：
   - 对于小型家庭应用，免费额度足够
   - 高并发时考虑升级

---

### 方案对比

| 方案 | 数据持久化 | 数据共享 | 定时任务 | 免费额度 |
|------|-----------|---------|---------|---------|
| **Netlify + Supabase** | ✅ | ✅ | ✅ | 足够 |
| **Render 一体化** | ✅ | ✅ | ❌ | 有限 |
| **Netlify + JSON** | ❌ | ❌ | ❌ | 无限 |

**推荐方案：Netlify + Supabase**
