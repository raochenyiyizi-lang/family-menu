import { useState, useEffect, useRef, useMemo } from "react";
import type { DishTag } from "../types";
import { useDishes } from "../hooks/useDishes.tsx";
import { getOrder, saveOrder } from "../api/order";
import TagFilter from "./TagFilter";
import MealSection from "./MealSection";
import BentoTabs from "./BentoTabs";
import OrderBasket from "./OrderBasket";
import "./OrderView.css";

type MealKey = "breakfast" | "lunch" | "dinner";

function getTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  const wd = weekdays[d.getDay()];
  return `${m}月${day}日 · 周${wd}`;
}

interface Props {
  onBack: () => void;
}

export default function OrderView({ onBack }: Props) {
  const tomorrow = getTomorrow();
  const { dishes } = useDishes();
  const [activeTab, setActiveTab] = useState<MealKey>("breakfast");
  const [tagFilter, setTagFilter] = useState<DishTag>("all");
  const [selected, setSelected] = useState<Record<MealKey, string[]>>({
    breakfast: [],
    lunch: [],
    dinner: [],
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const prevTab = useRef<MealKey>(activeTab);
  const contentRef = useRef<HTMLDivElement>(null);

  const currentDishes = useMemo(
    () => dishes.filter((d) => d.category.includes(activeTab)),
    [dishes, activeTab]
  );

  const tabCounts = useMemo(
    () => ({
      breakfast: selected.breakfast.length,
      lunch: selected.lunch.length,
      dinner: selected.dinner.length,
    }),
    [selected]
  );

  useEffect(() => {
    getOrder(tomorrow).then((order) => {
      if (order?.dishes) {
        setSelected({
          breakfast: order.dishes.breakfast || [],
          lunch: order.dishes.lunch || [],
          dinner: order.dishes.dinner || [],
        });
      }
      setLoaded(true);
    });
  }, [tomorrow]);

  useEffect(() => {
    if (prevTab.current !== activeTab) {
      setAnimKey((k) => k + 1);
      prevTab.current = activeTab;
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    }
  }, [activeTab]);

  function toggleDish(id: string) {
    setSaved(false);
    setSelected((prev) => {
      const current = prev[activeTab];
      const next = current.includes(id)
        ? current.filter((d) => d !== id)
        : [...current, id];
      return { ...prev, [activeTab]: next };
    });
  }

  // 从 OrderBasket 中删除单个菜品
  function handleRemoveDish(id: string, category: MealKey) {
    setSaved(false);
    setSelected((prev) => {
      const next = {
        ...prev,
        [category]: prev[category].filter((d) => d !== id),
      };
      // 同步到后端
      saveOrder(tomorrow, {
        breakfast: next.breakfast,
        lunch: next.lunch,
        dinner: next.dinner,
      });
      return next;
    });
  }

  // 清空某一餐
  function handleClearCategory(category: MealKey) {
    setSaved(false);
    setSelected((prev) => {
      const next = {
        ...prev,
        [category]: [] as string[],
      };
      // 同步到后端
      saveOrder(tomorrow, {
        breakfast: next.breakfast,
        lunch: next.lunch,
        dinner: next.dinner,
      });
      return next;
    });
  }

  // 清空全部
  function handleClearAll() {
    setSaved(false);
    setSelected({
      breakfast: [],
      lunch: [],
      dinner: [],
    });
    // 同步到后端
    saveOrder(tomorrow, {
      breakfast: [],
      lunch: [],
      dinner: [],
    });
  }

  async function handleSave() {
    setSaving(true);
    await saveOrder(tomorrow, {
      breakfast: selected.breakfast,
      lunch: selected.lunch,
      dinner: selected.dinner,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const hasSelection =
    selected.breakfast.length > 0 ||
    selected.lunch.length > 0 ||
    selected.dinner.length > 0;

  return (
    <div className="order-view">
      <div className="order-view-header">
        <button className="back-btn" onClick={onBack}>
          ← 返回
        </button>
        <div className="order-view-title">
          <span className="order-view-eyebrow">明日食单</span>
          <h1>{formatDate(tomorrow)}</h1>
        </div>
      </div>

      <TagFilter value={tagFilter} onChange={setTagFilter} />

      <BentoTabs
        value={activeTab}
        onChange={setActiveTab}
        counts={tabCounts}
      />

      <div className="order-view-content" ref={contentRef}>
        {loaded ? (
          <div key={animKey} className="meal-pane">
            <MealSection
              title=""
              dishes={currentDishes}
              selectedIds={selected[activeTab]}
              tagFilter={tagFilter}
              onToggle={toggleDish}
            />
          </div>
        ) : (
          <div className="order-loading">装盒中...</div>
        )}
      </div>

      <div className="order-view-footer">
        <button
          className={`save-btn ${saved ? "save-btn--saved" : ""}`}
          onClick={handleSave}
          disabled={saving || !hasSelection}
        >
          <span className="save-btn-glyph">🍱</span>
          <span>
            {saving ? "装盒中..." : saved ? "已装入便当" : "装入便当盒"}
          </span>
        </button>
      </div>

      {/* 浮动点菜篮 */}
      <OrderBasket
        selected={selected}
        onRemove={handleRemoveDish}
        onClear={handleClearCategory}
        onClearAll={handleClearAll}
      />
    </div>
  );
}