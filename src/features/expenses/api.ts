import { supabase } from "@/lib/supabase";
import type { Expense } from "@/types/database";

export async function fetchExpenses(budgetMonthId: string | number) {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("budget_month_id", budgetMonthId)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function createExpense(payload: {
  budget_month_id: string | number;
  category_id: string | number;
  budget_item_id: string | number;
  obligation_id?: string | number;
  expense_date: string;
  amount: number;
  description: string;
}) {
  let resolvedObligationId = payload.obligation_id || null;

  if (!resolvedObligationId) {
    const { data: item, error: itemError } = await supabase
      .from("budget_items")
      .select("*")
      .eq("id", payload.budget_item_id)
      .maybeSingle();

    if (itemError) throw itemError;

    if (item?.type === "INSTALLMENT") {
      const { data: pendingObligation, error: obligationError } = await supabase
        .from("monthly_obligations")
        .select("*")
        .eq("budget_month_id", payload.budget_month_id)
        .eq("category_id", payload.category_id)
        .eq("budget_item_id", payload.budget_item_id)
        .neq("status", "paid")
        .not("debt_id", "is", null)
        .order("due_date", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (obligationError) throw obligationError;
      resolvedObligationId = pendingObligation?.id ?? null;
    }
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      budget_month_id: payload.budget_month_id,
      category_id: payload.category_id,
      budget_item_id: payload.budget_item_id,
      obligation_id: resolvedObligationId,
      expense_date: payload.expense_date,
      amount: payload.amount,
      description: payload.description,
    })
    .select("*")
    .single();

  if (error) throw error;
  const expense = data as Expense;

  if (resolvedObligationId) {
    await supabase
      .from("monthly_obligations")
      .update({ status: "paid" })
      .eq("id", resolvedObligationId);

    const { data: obligation } = await supabase
      .from("monthly_obligations")
      .select("*")
      .eq("id", resolvedObligationId)
      .maybeSingle();

    if (obligation?.debt_id) {
      const { data: debt } = await supabase
        .from("debts")
        .select("*")
        .eq("id", obligation.debt_id)
        .maybeSingle();

      if (debt) {
        const nextBalance = Math.max(0, Number(debt.remaining_balance) - Number(payload.amount));
        const nextInstallments = Math.max(0, Number(debt.remaining_installments) - 1);
        await supabase
          .from("debts")
          .update({
            remaining_balance: nextBalance,
            remaining_installments: nextInstallments,
            is_active: nextInstallments > 0 && nextBalance > 0,
          })
          .eq("id", debt.id);
      }
    }
  }

  const { data: item } = await supabase
    .from("budget_items")
    .select("*")
    .eq("id", payload.budget_item_id)
    .maybeSingle();

  if (item?.type === "SAVINGS") {
    const { data: goal } = await supabase
      .from("financial_goals")
      .select("*")
      .eq("budget_item_id", payload.budget_item_id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (goal) {
      await supabase
        .from("financial_goals")
        .update({ current_amount: Number(goal.current_amount) + Number(payload.amount) })
        .eq("id", goal.id);
    }
  }

  return expense;
}

export async function removeExpense(id: string | number) {
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) throw error;
}
