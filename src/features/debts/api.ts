import { supabase } from "@/lib/supabase";
import type { Debt, DebtWithRelations } from "@/types/database";

export async function fetchDebts() {
  const { data, error } = await supabase
    .from("debts")
    .select("*, category:categories!debts_category_id_fkey(*), budget_item:budget_items!debts_budget_item_id_fkey(*)")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as DebtWithRelations[];
}

export async function createDebt(payload: {
  name: string;
  total_amount: number;
  monthly_payment: number;
  remaining_balance: number;
  total_installments: number;
  remaining_installments: number;
  start_date: string;
  end_date?: string;
  due_day: number;
  category_id: string;
  budget_item_id: string;
  budget_month_id?: string;
  budget_month_year?: number;
  budget_month_month?: number;
}) {
  const {
    budget_month_id,
    budget_month_year,
    budget_month_month,
    ...debtPayload
  } = payload;

  const { data, error } = await supabase.from("debts").insert(debtPayload).select("*").single();
  if (error) throw error;
  const debt = data as Debt;

  if (budget_month_id && budget_month_year && budget_month_month) {
    const safeDay = Math.min(Math.max(payload.due_day, 1), 28);
    const dueDate = new Date(
      Date.UTC(budget_month_year, budget_month_month - 1, safeDay),
    )
      .toISOString()
      .slice(0, 10);

    const { error: obligationError } = await supabase.from("monthly_obligations").upsert(
      {
        budget_month_id,
        category_id: payload.category_id,
        budget_item_id: payload.budget_item_id,
        recurring_expense_id: null,
        debt_id: debt.id,
        name: payload.name,
        amount: payload.monthly_payment,
        due_date: dueDate,
        status: "pending",
      },
      { onConflict: "budget_month_id,budget_item_id,due_date,name" },
    );

    if (obligationError) throw obligationError;
  }

  return debt;
}
