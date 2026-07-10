export type DishTag = "all" | "meat" | "vegetable" | "soup" | "seafood" | "soy" | "staple" | "egg";

export interface Dish {
  id: string;
  name: string;
  category: ("breakfast" | "lunch" | "dinner")[];
  icon: string;
  description: string;
  spiciness: "none" | "mild" | "medium" | "hot";
  tag: Exclude<DishTag, "all">;
}

export interface OrderData {
  date: string;
  dishes: {
    breakfast: string[];
    lunch: string[];
    dinner: string[];
  };
  updatedAt: string;
}

export type SpicinessLevel = "all" | "none" | "mild" | "medium" | "hot";

export const SPICINESS_LABELS: Record<string, string> = {
  all: "全部",
  none: "不辣",
  mild: "微辣",
  medium: "中辣",
  hot: "重辣",
};

export const SPICINESS_ICONS: Record<string, number> = {
  none: 0,
  mild: 1,
  medium: 2,
  hot: 3,
};

export type AppMode = "select" | "ordering" | "cook" | "manage";

export const DISH_TAG_LABELS: Record<DishTag, string> = {
  all: "全部",
  meat: "肉类",
  vegetable: "蔬菜类",
  soup: "汤菜",
  seafood: "海鲜水产",
  soy: "豆制品",
  staple: "主食面点",
  egg: "蛋类",
};

export const DISH_TAG_ICONS: Record<Exclude<DishTag, "all">, string> = {
  meat: "🥩",
  vegetable: "🥬",
  soup: "🍲",
  seafood: "🐟",
  soy: "🫘",
  staple: "🍜",
  egg: "🍳",
};
