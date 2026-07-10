import type { Dish, DishTag } from "../types";
import DishCard from "./DishCard";
import "./MealSection.css";

interface Props {
  title: string;
  dishes: Dish[];
  selectedIds: string[];
  tagFilter: DishTag;
  onToggle: (id: string) => void;
}

export default function MealSection({
  title,
  dishes,
  selectedIds,
  tagFilter,
  onToggle,
}: Props) {
  const filtered =
    tagFilter === "all"
      ? dishes
      : dishes.filter((d) => d.tag === tagFilter);

  if (filtered.length === 0) {
    return (
      <div className="meal-section">
        <h2 className="meal-section-title">{title}</h2>
        <div className="meal-section-empty">这个分类下暂时没有菜品哦～</div>
      </div>
    );
  }

  return (
    <div className="meal-section">
      <h2 className="meal-section-title">{title}</h2>
      <div className="meal-section-grid">
        {filtered.map((dish) => (
          <DishCard
            key={dish.id}
            dish={dish}
            selected={selectedIds.includes(dish.id)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}
