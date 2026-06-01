import { supabase } from "@/lib/supabase";
import type { BudgetItem, Category, CategoryWithItems, ItemType } from "@/types/database";

export async function fetchCategoriesWithItems() {
  const { data, error } = await supabase
    .from("categories")
    .select("*, budget_items(*)")
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as CategoryWithItems[];
}

export async function saveCategories(categories: Array<Partial<Category>>) {
  const payload = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    percentage: category.percentage,
    type: category.type,
    color: category.color,
    sort_order: category.sort_order,
  }));

  const { data, error } = await supabase.from("categories").upsert(payload).select("*");
  if (error) throw error;
  return (data ?? []) as Category[];
}

async function syncRecurringTemplate(item: {
  id: string | number;
  category_id: string | number;
  name: string;
  type: ItemType;
  fixed_amount: number | null;
  recurring: boolean;
  due_day: number | null;
}) {
  const shouldExist =
    item.recurring &&
    (item.type === "FIXED" || item.type === "SAVINGS") &&
    Number(item.fixed_amount || 0) > 0 &&
    Boolean(item.due_day);

  const { data: existing, error: findError } = await supabase
    .from("recurring_expenses")
    .select("*")
    .eq("budget_item_id", item.id)
    .maybeSingle();

  if (findError) throw findError;

  if (!shouldExist && existing?.id) {
    const { error: deleteError } = await supabase
      .from("recurring_expenses")
      .delete()
      .eq("id", existing.id);
    if (deleteError) throw deleteError;
    return;
  }

  if (!shouldExist) return;

  const payload = {
    id: existing?.id,
    category_id: item.category_id,
    budget_item_id: item.id,
    name: item.name,
    amount: item.fixed_amount,
    due_day: item.due_day,
    is_active: true,
    auto_create: true,
  };

  const { error: upsertError } = await supabase.from("recurring_expenses").upsert(payload);
  if (upsertError) throw upsertError;
}

export async function upsertBudgetItem(item: {
  id?: string | number;
  category_id: string | number;
  name: string;
  slug: string;
  type: ItemType;
  priority: "HIGH" | "MEDIUM" | "LOW";
  fixed_amount?: number | null;
  recurring: boolean;
  due_day?: number | null;
  color: string;
  notes?: string;
  sort_order: number;
}) {
  const { data, error } = await supabase
    .from("budget_items")
    .upsert(item)
    .select("*")
    .single();

  if (error) throw error;

  const saved = data as BudgetItem;
  await syncRecurringTemplate(saved);
  return saved;
}

export async function removeBudgetItem(itemId: string | number) {
  await supabase.from("recurring_expenses").delete().eq("budget_item_id", itemId);
  await supabase.from("financial_goals").delete().eq("budget_item_id", itemId);
  const { error } = await supabase.from("budget_items").delete().eq("id", itemId);
  if (error) throw error;
}
