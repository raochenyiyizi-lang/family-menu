import type { OrderData } from "../types";
import { supabase } from "../lib/supabase";

export async function getOrder(date: string): Promise<OrderData | null> {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("date", date)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    date: data.date,
    dishes: {
      breakfast: data.breakfast || [],
      lunch: data.lunch || [],
      dinner: data.dinner || [],
    },
    updatedAt: data.updated_at || "",
  };
}

export async function saveOrder(
  date: string,
  dishes: OrderData["dishes"]
): Promise<OrderData | null> {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("orders")
    .upsert({
      date,
      breakfast: dishes.breakfast,
      lunch: dishes.lunch,
      dinner: dishes.dinner,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error || !data) {
    return null;
  }

  return {
    date: data.date,
    dishes: {
      breakfast: data.breakfast || [],
      lunch: data.lunch || [],
      dinner: data.dinner || [],
    },
    updatedAt: data.updated_at || "",
  };
}

export async function clearOrder(date: string): Promise<boolean> {
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from("orders")
    .update({
      breakfast: [],
      lunch: [],
      dinner: [],
      updated_at: new Date().toISOString(),
    })
    .eq("date", date);

  return !error;
}
