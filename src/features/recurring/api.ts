import { supabase } from "@/lib/supabase";
import type { RecurringExpense } from "@/types/database";

export async function fetchRecurringExpenses() {
  const { data, error } = await supabase
    .from("recurring_expenses")
    .select("*")
    .order("due_day", { ascending: true });

  if (error) throw error;
  return (data ?? []) as RecurringExpense[];
}
