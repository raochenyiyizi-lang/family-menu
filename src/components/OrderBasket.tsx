import { useState, useEffect, useRef } from "react";
import { useDishes } from "../hooks/useDishes.tsx";
import "./OrderBasket.css";

interface Props {
  selected: Record<string, string[]>; // { breakfast: [...], lunch: [...], dinner: [...] }
  onRemove: (id: string, category: "breakfast" | "lunch" | "dinner") => void;
  onClear: (category: "breakfast" | "lunch" | "dinner") => void;
  onClearAll: () => void;
}

type MealKey = "breakfast" | "lunch" | "dinner";

const CATEGORY_LABELS: Record<MealKey, string> = {
  breakfast: "朝食",
  lunch: "昼食",
  dinner: "夕食",
};

export default function OrderBasket({
  selected,
  onRemove,
  onClear,
  onClearAll,
}: Props) {
  const { dishes } = useDishes();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const getDishById = (id: string) => dishes.find((d) => d.id === id);

  // 总数量
  const totalCount =
    selected.breakfast.length + selected.lunch.length + selected.dinner.length;

  // 点击外部关闭
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  // 按 category 分组展示
  const categories: MealKey[] = ["breakfast", "lunch", "dinner"];

  return (
    <div className={`order-basket ${open ? "order-basket--open" : ""}`} ref={panelRef}>
      {/* 浮动按钮 */}
      <button
        className="basket-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label="查看已点菜品"
      >
        <span className="basket-fab-icon">🍱</span>
        <span className="basket-fab-label">点菜单</span>
        {totalCount > 0 && (
          <span className="basket-fab-count">{totalCount}</span>
        )}
      </button>

      {/* 展开面板 */}
      {open && (
        <div className="basket-panel">
          {/* 木钉 */}
          <span className="basket-pin basket-pin--tl" />
          <span className="basket-pin basket-pin--tr" />
          <span className="basket-pin basket-pin--bl" />
          <span className="basket-pin basket-pin--br" />

          {/* 标题 */}
          <div className="basket-header">
            <span className="basket-header-kanji">膳</span>
            <span className="basket-header-title">已点清单</span>
          </div>

          {/* 内容 */}
          <div className="basket-content">
            {totalCount === 0 ? (
              <div className="basket-empty">
                <span className="basket-empty-icon">📜</span>
                <span className="basket-empty-text">尚未点菜</span>
              </div>
            ) : (
              categories.map((cat) => {
                const ids = selected[cat];
                if (ids.length === 0) return null;
                return (
                  <div key={cat} className="basket-group">
                    <div className="basket-group-header">
                      <span className="basket-group-label">
                        {CATEGORY_LABELS[cat]}
                      </span>
                      <button
                        className="basket-clear"
                        onClick={() => onClear(cat)}
                        aria-label="清空此餐"
                      >
                        净
                      </button>
                    </div>
                    <div className="basket-items">
                      {ids.map((id) => {
                        const dish = getDishById(id);
                        if (!dish) return null;
                        return (
                          <div key={id} className="basket-item">
                            <span className="basket-item-icon">
                              {dish.icon}
                            </span>
                            <span className="basket-item-name">
                              {dish.name}
                            </span>
                            <button
                              className="basket-item-remove"
                              onClick={() => onRemove(id, cat)}
                              aria-label="删除"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 底部操作 */}
          {totalCount > 0 && (
            <div className="basket-footer">
              <button className="basket-clear-all" onClick={onClearAll}>
                <span className="basket-clear-all-seal">净</span>
                <span>清空全部</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}