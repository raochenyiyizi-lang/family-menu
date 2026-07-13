# 多用户数据隔离部署方案

## 目标

> 一次部署上线，每个人通过登录自己的账号看到和操作自己的数据，互不干扰。

## 当前架构

```
用户 → Netlify (前端) → Supabase (数据库)
```

前端直接通过 `@supabase/supabase-js` 连 Supabase，**没有传统后端服务器**。

## 方案：Supabase Auth + 多租户数据隔离

利用 Supabase 自带的 **Auth 认证** + **RLS（Row Level Security）**，每个用户登录后只能看到自己的数据。

### 架构示意

```
登录页面 → 注册/登录 (Supabase Auth)
       ↓
 主页面（已认证）
       ↓
 dishes 表 ← RLS: user_id = auth.uid()
 orders 表 ← RLS: user_id = auth.uid()
```

## 需要修改/创建的文件

### 1. 数据库迁移 — `supabase/migrations/002_add_auth.sql`（新建）

```sql
-- 1. dishes 表加 user_id
ALTER TABLE dishes ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE dishes ALTER COLUMN user_id SET NOT NULL;

-- 2. orders 表加 user_id，改为复合主键
ALTER TABLE orders ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE orders ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE orders DROP CONSTRAINT orders_pkey;
ALTER TABLE orders ADD PRIMARY KEY (user_id, date);

-- 3. 开启 RLS
ALTER TABLE dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- 4. RLS 策略：用户只能操作自己的数据
CREATE POLICY "Users can only see their own dishes"
  ON dishes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own dishes"
  ON dishes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own dishes"
  ON dishes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own dishes"
  ON dishes FOR DELETE
  USING (auth.uid() = user_id);

-- orders 表同理
CREATE POLICY "Users can only see their own orders"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own orders"
  ON orders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own orders"
  ON orders FOR DELETE
  USING (auth.uid() = user_id);
```

### 2. Supabase 客户端增强 — `src/lib/supabase.ts`（修改）

目前只有一个基础客户端。需要新增一个服务端客户端（用于定时任务），前端客户端不变（已经使用 anon key，配合 RLS 就够）。

> **实际上无需修改 `supabase.ts`** — anon key + RLS 已经足够。只需要在 API 层传入当前用户 ID。

### 3. 创建 Auth Context — `src/hooks/useAuth.tsx`（新建）

提供一个全局认证上下文：

```typescript
// 功能：
// - 登录（email + password）
// - 注册（email + password）
// - 登出
// - 获取当前用户信息
// - 保护未登录的路由
```

### 4. 添加登录页面 — `src/components/AuthPage.tsx`（新建）

一个简单的登录/注册页面，包含：
- 登录表单（邮箱 + 密码）
- 注册切换
- 错误提示
- 加载状态

### 5. 修改 `src/App.tsx`

```typescript
// 变更：
// - 包裹 AuthProvider
// - 未登录 → 显示 AuthPage
// - 已登录 → 显示 ModeSelect（现有逻辑）
```

### 6. 修改 API 层 — `src/api/dishes.ts` 和 `src/api/order.ts`

所有查询需要带上当前用户的 `user_id`：

```typescript
// dishes.ts
export async function getDishes(userId: string): Promise<Dish[] | null> {
  const { data, error } = await supabase
    .from("dishes")
    .select("*")
    .eq("user_id", userId)    // ← 新增
    .order("created_at");
  // ...
}

// order.ts
export async function getOrder(date: string, userId: string): Promise<OrderData | null> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("date", date)
    .eq("user_id", userId)    // ← 新增
    .single();
  // ...
}
```

### 7. 修改 `src/hooks/useDishes.tsx`

当前 hook 从 localStorage 读取数据并同步到 Supabase。需要改造：
- 从 `useAuth` 获取当前 `user`
- 初始化时传入 `user.id` 来加载对应数据
- 增删改时传入 `user.id`

### 8. 修改各视图组件

在 **OrderView**、**MenuView**、**ManageView** 中，调用 API 时需要传入当前用户 ID。

### 9. 修改定时清空任务 — `.github/workflows/clear-order.yml`

需要清空**所有用户**的当天订单。需要：
- 获取所有用户的 user_id
- 对每个用户执行清空操作

或者修改为调用 Supabase 的存储过程来批量清空。

## 实施步骤

| 步骤 | 内容 | 涉及文件 |
|------|------|---------|
| 1 | 创建新的数据库迁移文件 | `supabase/migrations/002_add_auth.sql` |
| 2 | 创建 Auth Context | `src/hooks/useAuth.tsx` |
| 3 | 创建登录页面 | `src/components/AuthPage.tsx` + `AuthPage.css` |
| 4 | 修改 App.tsx，集成 Auth | `src/App.tsx` |
| 5 | 修改 API 层，支持 user_id | `src/api/dishes.ts`、`src/api/order.ts` |
| 6 | 修改 useDishes hook | `src/hooks/useDishes.tsx` |
| 7 | 修改各视图组件传入 user_id | `OrderView.tsx`、`MenuView.tsx`、`ManageView.tsx` |
| 8 | 更新定时清空任务 | `.github/workflows/clear-order.yml` |
| 9 | 在 Supabase 中启用 Auth 认证方式 | 手动在 Supabase 后台开启 Email Auth |
| 10 | 部署到 Netlify | 部署上线 |

## 关键设计决策

### 1. 认证方式：邮箱+密码登录

Supabase 内置支持，免费，简单。用户只需：
- 注册（邮箱 + 密码）
- 登录（邮箱 + 密码）
- Supabase 会发送确认邮件

### 2. 数据隔离粒度

| 数据 | 隔离方式 |
|------|---------|
| 菜品（dishes） | 每人一套，互不可见 |
| 订单（orders） | 每人一套，互不可见 |
| 初始菜品数据 | 注册时自动导入默认菜品 |

### 3. 新用户注册流程

1. 用户注册邮箱+密码
2. Supabase Auth 创建用户
3. 登录成功 → 第一次进入时，发现 dishes 表为空
4. 自动从本地 `defaultDishes` 导入初始菜品到该用户的 Supabase 空间
5. 进入主界面

### 4. 前端路由控制

```
未登录 → AuthPage（登录/注册）
已登录 → ModeSelect（选择模式）
```

不需要复杂的路由库，用当前的状态管理即可（和现有 `mode` 状态逻辑一致）。

## 注意事项

1. **Supabase Auth 配置**：部署前需要在 Supabase 后台 Settings → Authentication → 开启 Email auth
2. **确认邮件**：免费版 Supabase 每周有 50 封邮件限制，家庭使用完全够
3. **初始数据导入**：新用户注册后首次登录时，自动将 `defaultDishes` 写入该用户的 Supabase dishes 表
4. **RLS 必须先于 API 修改部署**：否则旧代码会导致 RLS 报错。建议先更新数据库，再部署前端
5. **定时清空改造**：GitHub Actions 中的清空任务需要适配多用户场景

## 不涉及的部分

- **不需要改动后端服务器**（Express server 仅用于本地开发）
- **不需要新增第三方依赖**（`@supabase/supabase-js` 已安装，支持 Auth）
- **不需要修改 tsconfig、vite 配置**

## 验证方式

1. 用邮箱 A 注册 → 添加菜品 → 点菜 → 登出
2. 用邮箱 B 注册 → 看不到邮箱 A 的菜品和订单
3. 用邮箱 A 重新登录 → 数据还在
4. 多人同时使用同一链接，数据互不影响
