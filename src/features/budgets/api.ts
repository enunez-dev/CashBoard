import { supabase } from "@/lib/supabase";
import type {
  BudgetMonth,
  MonthlyObligation,
  MonthlyObligationWithRelations,
} from "@/types/database";
import { getCurrentMonthParts } from "@/utils/budget";
import { formatMonthLabel } from "@/utils/format";

export async function fetchBudgetMonths() {
  const { data, error } = await supabase
    .from("budget_months")
    .select("*")
    .order("year", { ascending: false })
    .order("month", { ascending: false });

  if (error) throw error;
  return (data ?? []) as BudgetMonth[];
}

export async function fetchBudgetMonthById(budgetMonthId: string | number) {
  const { data, error } = await supabase
    .from("budget_months")
    .select("*")
    .eq("id", budgetMonthId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as BudgetMonth | null;
}

export async function fetchCurrentBudgetMonth() {
  const { year, month } = getCurrentMonthParts();
  const { data, error } = await supabase
    .from("budget_months")
    .select("*")
    .eq("year", year)
    .eq("month", month)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as BudgetMonth | null;
}

export async function fetchMonthlyObligations(budgetMonthId: string | number) {
  const { data, error } = await supabase
    .from("monthly_obligations")
    .select("*, category:categories(*), budget_item:budget_items(*)")
    .eq("budget_month_id", budgetMonthId)
    .order("due_date", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as MonthlyObligationWithRelations[];
}

function makeDueDate(year: number, month: number, day: number) {
  const safeDay = Math.min(Math.max(day, 1), 28);
  return new Date(Date.UTC(year, month - 1, safeDay)).toISOString().slice(0, 10);
}

export async function hydrateBudgetMonthAutomation(input: {
  budgetMonthId: string | number;
  year: number;
  month: number;
}) {
  const [recurringResult, debtsResult] = await Promise.all([
    supabase
      .from("recurring_expenses")
      .select("*")
      .eq("is_active", true)
      .eq("auto_create", true),
    supabase.from("debts").select("*").eq("is_active", true).gt("remaining_installments", 0),
  ]);

  if (recurringResult.error) throw recurringResult.error;
  if (debtsResult.error) throw debtsResult.error;

  const recurringRows = (recurringResult.data ?? []).map((entry) => ({
    budget_month_id: input.budgetMonthId,
    category_id: entry.category_id,
    budget_item_id: entry.budget_item_id,
    recurring_expense_id: entry.id,
    debt_id: null,
    name: entry.name,
    amount: entry.amount,
    due_date: makeDueDate(input.year, input.month, entry.due_day),
    status: "pending",
  }));

  const debtRows = (debtsResult.data ?? []).map((debt) => ({
    budget_month_id: input.budgetMonthId,
    category_id: debt.category_id,
    budget_item_id: debt.budget_item_id,
    recurring_expense_id: null,
    debt_id: debt.id,
    name: debt.name,
    amount: debt.monthly_payment,
    due_date: makeDueDate(input.year, input.month, debt.due_day),
    status: "pending",
  }));

  const allRows = [...recurringRows, ...debtRows];
  if (!allRows.length) return [];

  const { data, error } = await supabase
    .from("monthly_obligations")
    .upsert(allRows, { onConflict: "budget_month_id,budget_item_id,due_date,name" })
    .select("*");

  if (error) throw error;
  return (data ?? []) as MonthlyObligation[];
}

export async function createBudgetMonth(input: {
  year: number;
  month: number;
  copyFromBudgetMonthId?: string | number;
}) {
  const { data, error } = await supabase
    .from("budget_months")
    .insert({
      year: input.year,
      month: input.month,
      name: formatMonthLabel(input.year, input.month),
      status: "active",
    })
    .select("*")
    .single();

  if (error) throw error;
  const budgetMonth = data as BudgetMonth;

  await hydrateBudgetMonthAutomation({
    budgetMonthId: budgetMonth.id,
    year: budgetMonth.year,
    month: budgetMonth.month,
  });

  return budgetMonth;
}

export async function updateMonthlyObligation(params: {
  id: string | number;
  budgetMonthId: string | number;
  amount: number;
  dueDate?: string;
}) {
  const payload: { amount: number; due_date?: string } = {
    amount: params.amount,
  };

  if (params.dueDate) {
    payload.due_date = params.dueDate;
  }

  const { data, error } = await supabase
    .from("monthly_obligations")
    .update(payload)
    .eq("id", params.id)
    .select("*, category:categories(*), budget_item:budget_items(*)")
    .single();

  if (error) throw error;
  return data as unknown as MonthlyObligationWithRelations;
}
