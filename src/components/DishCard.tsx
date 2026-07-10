import type { Dish } from "../types";
import { SPICINESS_ICONS } from "../types";
import { getIconBg } from "../data/dishes";
import "./DishCard.css";

interface Props {
  dish: Dish;
  selected: boolean;
  onToggle: (id: string) => void;
}

export default function DishCard({ dish, selected, onToggle }: Props) {
  const chiliCount = SPICINESS_ICONS[dish.spiciness];

  return (
    <div
      className={`dish-card ${selected ? "dish-card--selected" : ""}`}
      onClick={() => onToggle(dish.id)}
    >
      <div
        className="dish-card-icon"
        style={{ background: getIconBg(dish.icon) }}
      >
        {dish.icon}
      </div>
      <div className="dish-card-body">
        <div className="dish-card-name">{dish.name}</div>
        <div className="dish-card-meta">
          {chiliCount > 0 && (
            <span className="chili-icons">
              {"🌶️".repeat(chiliCount)}
            </span>
          )}
          <span className="dish-card-desc">{dish.description}</span>
        </div>
      </div>
      {selected && <div className="dish-card-check">✓</div>}
    </div>
  );
}
