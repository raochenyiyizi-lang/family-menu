import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Dish } from "../types";
import { defaultDishes } from "../data/dishes";
import { getDishes, saveDishes as saveDishesAPI, resetDishes as resetDishesAPI } from "../api/dishes";

const STORAGE_KEY = "menu-dishes-v1";

function migrateDish(d: any): Dish {
  return {
    ...d,
    category: Array.isArray(d.category) ? d.category : [d.category],
  };
}

function loadFromLocal(): Dish[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultDishes;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(migrateDish);
    }
    return defaultDishes;
  } catch {
    return defaultDishes;
  }
}

function saveToLocal(dishes: Dish[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dishes));
  } catch {
    // ignore
  }
}

interface DishesContextValue {
  dishes: Dish[];
  addDish: (dish: Omit<Dish, "id">) => void;
  updateDish: (id: string, dish: Partial<Omit<Dish, "id">>) => void;
  removeDish: (id: string) => void;
  resetDishes: () => void;
}

const DishesContext = createContext<DishesContextValue | null>(null);

export function DishesProvider({ children }: { children: ReactNode }) {
  const [dishes, setDishes] = useState<Dish[]>(() => loadFromLocal());

  useEffect(() => {
    getDishes().then((remoteDishes) => {
      if (remoteDishes && remoteDishes.length > 0) {
        const migrated = remoteDishes.map(migrateDish);
        setDishes(migrated);
        saveToLocal(migrated);
      }
    });
  }, []);

  useEffect(() => {
    saveToLocal(dishes);
    saveDishesAPI(dishes);
  }, [dishes]);

  function addDish(dish: Omit<Dish, "id">) {
    const newDish: Dish = {
      ...dish,
      id: `dish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setDishes((prev) => [...prev, newDish]);
  }

  function updateDish(id: string, updates: Partial<Omit<Dish, "id">>) {
    setDishes((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
  }

  function removeDish(id: string) {
    setDishes((prev) => prev.filter((d) => d.id !== id));
  }

  async function resetDishes() {
    await resetDishesAPI();
    const fresh = await getDishes();
    if (fresh && fresh.length > 0) {
      const migrated = fresh.map(migrateDish);
      setDishes(migrated);
      saveToLocal(migrated);
    } else {
      setDishes(defaultDishes);
    }
  }

  return (
    <DishesContext.Provider value={{ dishes, addDish, updateDish, removeDish, resetDishes }}>
      {children}
    </DishesContext.Provider>
  );
}

export function useDishes(): DishesContextValue {
  const ctx = useContext(DishesContext);
  if (!ctx) {
    return {
      dishes: defaultDishes,
      addDish: () => {},
      updateDish: () => {},
      removeDish: () => {},
      resetDishes: () => {},
    };
  }
  return ctx;
}

export function getDishesSync(): Dish[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultDishes;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(migrateDish);
    }
    return defaultDishes;
  } catch {
    return defaultDishes;
  }
}

void getDishesSync;
