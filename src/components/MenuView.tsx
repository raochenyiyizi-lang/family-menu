import { useState, useEffect } from "react";
import type { OrderData } from "../types";
import { useDishes } from "../hooks/useDishes.tsx";
import { getIconBg } from "../data/dishes";
import { getOrder } from "../api/order";
import { SPICINESS_ICONS } from "../types";
import "./MenuView.css";

const MEAL_LABELS: Record<string, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
};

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
  return `${m}月${day}日 周${wd}`;
}

interface Props {
  onBack: () => void;
}

export default function MenuView({ onBack }: Props) {
  const tomorrow = getTomorrow();
  const { dishes } = useDishes();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getOrder(tomorrow).then((data) => {
      setOrder(data);
      setLoaded(true);
    });
  }, [tomorrow]);

  const hasOrder =
    order &&
    (order.dishes.breakfast.length > 0 ||
      order.dishes.lunch.length > 0 ||
      order.dishes.dinner.length > 0);

  return (
    <div className="menu-view">
      <div className="menu-view-header">
        <button className="back-btn" onClick={onBack}>
          ← 返回
        </button>
        <h1>明天（{formatDate(tomorrow)}）菜单</h1>
      </div>

      <div className="menu-view-content">
        {!loaded ? (
          <div className="menu-loading">加载中...</div>
        ) : !hasOrder ? (
          <div className="menu-empty">
            <div className="menu-empty-icon">🍽️</div>
            <p>还没有人点菜哦</p>
            <p className="menu-empty-hint">让家人去点菜吧～</p>
          </div>
        ) : (
          Object.entries(order!.dishes).map(([meal, ids]) => {
            if (ids.length === 0) return null;
            return (
              <div key={meal} className="menu-meal">
                <h2 className="menu-meal-title">
                  {MEAL_LABELS[meal]}
                </h2>
                <div className="menu-dish-list">
                  {ids.map((dishId) => {
                    const dish = dishes.find((d) => d.id === dishId);
                    if (!dish) return null;
                    const chiliCount = SPICINESS_ICONS[dish.spiciness];
                    return (
                      <div key={dishId} className="menu-dish-item">
                        <div
                          className="menu-dish-icon"
                          style={{ background: getIconBg(dish.icon) }}
                        >
                          <span>{dish.icon}</span>
                        </div>
                        <div className="menu-dish-info">
                          <span className="menu-dish-name">{dish.name}</span>
                          {chiliCount > 0 && (
                            <span className="menu-dish-chili">
                              {"🌶️".repeat(chiliCount)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
