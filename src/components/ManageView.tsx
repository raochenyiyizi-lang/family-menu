import { useState, useMemo } from "react";
import type { Dish, DishTag } from "../types";
import { useDishes } from "../hooks/useDishes.tsx";
import { getIconBg } from "../data/dishes";
import { SPICINESS_LABELS, DISH_TAG_LABELS } from "../types";
import "./ManageView.css";

type MealKey = "breakfast" | "lunch" | "dinner";

const MEAL_LABELS: Record<MealKey, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
};

const MEAL_KANJI: Record<MealKey, string> = {
  breakfast: "朝",
  lunch: "昼",
  dinner: "夜",
};

const CATEGORY_OPTIONS: MealKey[] = ["breakfast", "lunch", "dinner"];

const TAG_OPTIONS: Exclude<DishTag, "all">[] = [
  "meat",
  "vegetable",
  "soup",
  "seafood",
  "soy",
  "staple",
  "egg",
];

const SPICY_OPTIONS: Dish["spiciness"][] = ["none", "mild", "medium", "hot"];

// 常用 emoji 图标（让用户快速选择）
const ICON_PRESETS = [
  "🥩", "🍗", "🐟", "🦐", "🍤", "🐚", "🦆",
  "🥬", "🥦", "🍅", "🥔", "🍆", "🫛", "🌶️",
  "🍲", "🥣", "🥟", "🥖", "🌯", "🥪", "🍳", "🥛",
  "🫘", "🍜", "🍱", "🍖", "🫀", "🍄",
];

interface FormState {
  name: string;
  category: MealKey[];
  icon: string;
  description: string;
  spiciness: Dish["spiciness"];
  tag: Exclude<DishTag, "all">;
}

const EMPTY_FORM: FormState = {
  name: "",
  category: ["lunch"],
  icon: "🍲",
  description: "",
  spiciness: "none",
  tag: "staple",
};

interface Props {
  onBack: () => void;
}

export default function ManageView({ onBack }: Props) {
  const { dishes, addDish, updateDish, removeDish, resetDishes } = useDishes();
  const [activeTab, setActiveTab] = useState<MealKey>("lunch");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);

  const currentDishes = useMemo(() => {
    let filtered = dishes.filter((d) => d.category.includes(activeTab));
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(d => 
        d.name.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query) ||
        DISH_TAG_LABELS[d.tag].toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [dishes, activeTab, searchQuery]);

  function handleSave() {
    if (!form.name.trim()) return;
    if (editingId) {
      updateDish(editingId, {
        name: form.name.trim(),
        category: form.category,
        icon: form.icon,
        description: form.description.trim() || "一道好吃的菜",
        spiciness: form.spiciness,
        tag: form.tag,
      });
    } else {
      addDish({
        name: form.name.trim(),
        category: form.category,
        icon: form.icon,
        description: form.description.trim() || "一道好吃的菜",
        spiciness: form.spiciness,
        tag: form.tag,
      });
    }
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
  }

  function handleRemove(id: string) {
    if (confirm("确定要删除这道菜吗？")) {
      removeDish(id);
    }
  }

  return (
    <div className="manage-view">
      {/* 顶部 - 固定在顶部 */}
      <div className="manage-view-sticky">
        <div className="manage-view-header">
          <button className="back-btn" onClick={onBack}>
            ← 返回
          </button>
          <div className="manage-view-title">
            <span className="manage-view-eyebrow">菜谱账本</span>
            <h1>管理菜单</h1>
          </div>
          
          {/* 搜索框 */}
          <div className="manage-search">
            <input
              type="text"
              className={`manage-search-input ${isSearchActive ? "is-active" : ""}`}
              placeholder="搜索菜品..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchActive(true)}
              onBlur={() => setIsSearchActive(false)}
            />
            {searchQuery && (
              <button
                className="manage-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="清除搜索"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Tab 切换 */}
        <div className="manage-tabs">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              className={`manage-tab ${activeTab === cat ? "manage-tab--active" : ""}`}
              onClick={() => setActiveTab(cat)}
            >
              <span className="manage-tab-kanji">{MEAL_KANJI[cat]}</span>
              <span className="manage-tab-label">{MEAL_LABELS[cat]}</span>
              <span className="manage-tab-count">
                {dishes.filter((d) => d.category.includes(cat)).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 列表 */}
      <div className="manage-content">
        <div className="manage-list">
          {currentDishes.length === 0 ? (
            <div className="manage-empty">
              <span>📜</span>
              <p>这一餐还没有菜品</p>
              <p className="hint">点下面的按钮添加</p>
            </div>
          ) : (
            currentDishes.map((dish) => (
              <div
                key={dish.id}
                className="manage-item"
                onClick={() => {
                  setForm({
                    name: dish.name,
                    category: [...dish.category],
                    icon: dish.icon,
                    description: dish.description,
                    spiciness: dish.spiciness,
                    tag: dish.tag,
                  });
                  setEditingId(dish.id);
                  setShowForm(true);
                }}
              >
                <div
                  className="manage-item-icon"
                  style={{ background: getIconBg(dish.icon) }}
                >
                  {dish.icon}
                </div>
                <div className="manage-item-info">
                  <div className="manage-item-name">{dish.name}</div>
                  <div className="manage-item-meta">
                    <span className="manage-item-tag">
                      {DISH_TAG_LABELS[dish.tag]}
                    </span>
                    {dish.spiciness !== "none" && (
                      <span className="manage-item-spicy">
                        {SPICINESS_LABELS[dish.spiciness]}
                      </span>
                    )}
                    <span className="manage-item-desc">{dish.description}</span>
                  </div>
                </div>
                <button
                  className="manage-item-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(dish.id);
                  }}
                  aria-label="删除"
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 底部添加按钮 */}
      <div className="manage-footer">
        <button
          className="manage-add-btn"
          onClick={() => {
            setForm({ ...EMPTY_FORM, category: [activeTab] });
            setEditingId(null);
            setShowForm(true);
          }}
        >
          <span className="manage-add-glyph">+</span>
          <span>添加新菜品</span>
        </button>
      </div>

      {/* 添加表单弹窗 */}
      {showForm && (
        <div className="manage-modal" onClick={() => setShowForm(false)}>
          <div className="manage-form" onClick={(e) => e.stopPropagation()}>
            <div className="manage-form-header">
              <h2>{editingId ? "修改菜品" : "新菜入账"}</h2>
              <button
                className="manage-form-close"
                onClick={() => setShowForm(false)}
                aria-label="关闭"
              >
                ×
              </button>
            </div>

            <div className="manage-form-body">
              {/* 名称 */}
              <label className="form-field">
                <span className="form-label">菜名</span>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="例：红烧肉"
                  maxLength={20}
                />
              </label>

              {/* 餐次 */}
              <label className="form-field">
                <span className="form-label">餐次</span>
                <div className="form-radio-group">
                  {CATEGORY_OPTIONS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`form-radio ${form.category.includes(cat) ? "is-on" : ""}`}
                      onClick={() => {
                        const next = form.category.includes(cat)
                          ? form.category.filter((c) => c !== cat)
                          : [...form.category, cat];
                        setForm({ ...form, category: next.length ? next : [cat] });
                      }}
                    >
                      {MEAL_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </label>

              {/* 图标 */}
              <label className="form-field">
                <span className="form-label">图标</span>
                <div className="form-icon-grid">
                  {ICON_PRESETS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      className={`form-icon-btn ${form.icon === icon ? "is-on" : ""}`}
                      onClick={() => setForm({ ...form, icon })}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </label>

              {/* 食材分类 */}
              <label className="form-field">
                <span className="form-label">食材分类</span>
                <div className="form-radio-group">
                  {TAG_OPTIONS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`form-radio ${form.tag === tag ? "is-on" : ""}`}
                      onClick={() => setForm({ ...form, tag })}
                    >
                      {DISH_TAG_LABELS[tag]}
                    </button>
                  ))}
                </div>
              </label>

              {/* 辣度 */}
              <label className="form-field">
                <span className="form-label">辣度</span>
                <div className="form-radio-group">
                  {SPICY_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`form-radio ${form.spiciness === s ? "is-on" : ""}`}
                      onClick={() => setForm({ ...form, spiciness: s })}
                    >
                      {SPICINESS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </label>

              {/* 描述 */}
              <label className="form-field">
                <span className="form-label">简介（可选）</span>
                <input
                  type="text"
                  className="form-input"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="例：肥而不腻，入口即化"
                  maxLength={30}
                />
              </label>
            </div>

            <div className="manage-form-footer">
              <button
                className="manage-form-cancel"
                onClick={() => setShowForm(false)}
              >
                取消
              </button>
              <button
                className="manage-form-submit"
                onClick={handleSave}
                disabled={!form.name.trim()}
              >
                <span className="seal">{editingId ? "改" : "入"}</span>
                <span>{editingId ? "保存修改" : "添加入账"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
