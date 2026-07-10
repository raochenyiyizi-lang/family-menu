import type { Dish } from "../types";
import { supabase } from "../lib/supabase";
import { defaultDishes } from "../data/dishes";

export async function getDishes(): Promise<Dish[] | null> {
  if (!supabase) {
    return defaultDishes;
  }

  const { data, error } = await supabase
    .from("dishes")
    .select("*")
    .order("created_at");

  if (error || !data || data.length === 0) {
    return defaultDishes;
  }

  return data;
}

export async function saveDishes(dishes: Dish[]): Promise<boolean> {
  if (!supabase) {
    return false;
  }

  const { error } = await supabase.from("dishes").upsert(dishes);

  return !error;
}

export async function resetDishes(): Promise<boolean> {
  if (!supabase) {
    return false;
  }

  try {
    await supabase.from("dishes").delete().neq("id", "");

    const { error } = await supabase.from("dishes").insert(defaultDishes);

    return !error;
  } catch {
    return false;
  }
}
