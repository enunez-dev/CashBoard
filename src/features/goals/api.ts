import { supabase } from "@/lib/supabase";
import type {
  FinancialGoal,
  GoalMovementWithRelations,
  GoalWithRelations,
} from "@/types/database";
import { RETIREMENT_GOAL_NAME } from "@/utils/constants";

export async function fetchGoals() {
  const { data, error } = await supabase
    .from("financial_goals")
    .select("*, category:categories(*), budget_item:budget_items(*)")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as GoalWithRelations[];
}

export async function fetchGoalMovements(goalId?: string | number) {
  let query = supabase
    .from("financial_goal_movements")
    .select("*, financial_goal:financial_goals(*), income:incomes(*), budget_month:budget_months(*)")
    .order("movement_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (goalId) {
    query = query.eq("financial_goal_id", goalId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as GoalMovementWithRelations[];
}

export async function createGoal(payload: {
  name: string;
  goal_type: "SAVINGS" | "INVESTMENT" | "RETIREMENT";
  target_amount?: number | null;
  current_amount: number;
  target_date?: string;
  budget_item_id?: string | number | null;
  category_id?: string | number | null;
  is_open_ended?: boolean;
  is_system_goal?: boolean;
}) {
  const { data, error } = await supabase
    .from("financial_goals")
    .insert({
      ...payload,
      target_amount: payload.target_amount ?? null,
      budget_item_id: payload.budget_item_id ?? null,
      category_id: payload.category_id ?? null,
      is_open_ended: payload.is_open_ended ?? false,
      is_system_goal: payload.is_system_goal ?? false,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as FinancialGoal;
}

async function recalculateGoalCurrentAmount(goalId: string | number) {
  const { data, error } = await supabase
    .from("financial_goal_movements")
    .select("*")
    .eq("financial_goal_id", goalId)
    .eq("status", "CONFIRMED");

  if (error) throw error;

  const confirmed = (data ?? []).reduce((acc, movement) => {
    const amount = Number(movement.amount);
    if (movement.movement_type === "WITHDRAWAL") return acc - amount;
    return acc + amount;
  }, 0);

  const { error: updateError } = await supabase
    .from("financial_goals")
    .update({ current_amount: Math.max(0, Number(confirmed.toFixed(2))) })
    .eq("id", goalId);

  if (updateError) throw updateError;
}

async function ensureRetirementExpenseForMovement(movement: {
  id: string;
  financial_goal_id: string | number;
  budget_month_id: string | number | null;
  amount: number | string;
  movement_date: string;
}) {
  if (!movement.budget_month_id) {
    throw new Error("El aporte de retiro necesita un mes presupuestario asociado.");
  }

  const { data: goal, error: goalError } = await supabase
    .from("financial_goals")
    .select("*")
    .eq("id", movement.financial_goal_id)
    .maybeSingle();

  if (goalError) throw goalError;
  if (!goal?.category_id || !goal?.budget_item_id) {
    throw new Error("La meta de retiro no tiene categoria o partida asociada.");
  }

  const description = `Aporte confirmado retiro ${movement.id}`;

  const { data: existingExpense, error: existingExpenseError } = await supabase
    .from("expenses")
    .select("*")
    .eq("budget_month_id", movement.budget_month_id)
    .eq("category_id", goal.category_id)
    .eq("budget_item_id", goal.budget_item_id)
    .eq("description", description)
    .maybeSingle();

  if (existingExpenseError) throw existingExpenseError;
  if (existingExpense) return existingExpense;

  const { data: expense, error: expenseError } = await supabase
    .from("expenses")
    .insert({
      budget_month_id: movement.budget_month_id,
      category_id: goal.category_id,
      budget_item_id: goal.budget_item_id,
      obligation_id: null,
      expense_date: movement.movement_date,
      amount: Number(movement.amount),
      description,
    })
    .select("*")
    .single();

  if (expenseError) throw expenseError;
  return expense;
}

export async function ensureRetirementGoal() {
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", "retiro")
    .maybeSingle();

  if (categoryError) throw categoryError;
  if (!category) {
    throw new Error("La categoria Retiro debe existir antes de registrar ingresos.");
  }

  const { data: existing, error: existingError } = await supabase
    .from("financial_goals")
    .select("*, category:categories(*), budget_item:budget_items(*)")
    .eq("name", RETIREMENT_GOAL_NAME)
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) return existing as unknown as GoalWithRelations;

  const { data: item, error: itemError } = await supabase
    .from("budget_items")
    .select("*")
    .eq("category_id", category.id)
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (itemError) throw itemError;

  const { data, error } = await supabase
    .from("financial_goals")
    .insert({
      name: RETIREMENT_GOAL_NAME,
      goal_type: "RETIREMENT",
      target_amount: null,
      current_amount: 0,
      target_date: null,
      category_id: category.id,
      budget_item_id: item?.id ?? null,
      is_open_ended: true,
      is_system_goal: true,
    })
    .select("*, category:categories(*), budget_item:budget_items(*)")
    .single();

  if (error) throw error;
  return data as unknown as GoalWithRelations;
}

export async function confirmGoalMovement(movementId: string | number) {
  const { data: movement, error } = await supabase
    .from("financial_goal_movements")
    .select("*")
    .eq("id", movementId)
    .maybeSingle();

  if (error) throw error;
  if (!movement) throw new Error("No se encontro el movimiento.");
  if (movement.status === "CONFIRMED") {
    throw new Error("Un movimiento confirmado no puede volver a confirmarse.");
  }
  if (movement.status === "CANCELLED") {
    throw new Error("Un movimiento cancelado no puede confirmarse.");
  }

  await ensureRetirementExpenseForMovement(movement);

  const { data, error: updateError } = await supabase
    .from("financial_goal_movements")
    .update({ status: "CONFIRMED" })
    .eq("id", movementId)
    .select("*")
    .single();

  if (updateError) throw updateError;
  await recalculateGoalCurrentAmount(movement.financial_goal_id);
  return data;
}

export async function cancelGoalMovement(movementId: string | number) {
  const { data: movement, error } = await supabase
    .from("financial_goal_movements")
    .select("*")
    .eq("id", movementId)
    .maybeSingle();

  if (error) throw error;
  if (!movement) throw new Error("No se encontro el movimiento.");
  if (movement.status === "CONFIRMED") {
    throw new Error("Un movimiento confirmado no debe cancelarse desde este flujo.");
  }
  if (movement.status === "CANCELLED") {
    return movement;
  }

  const { data, error: updateError } = await supabase
    .from("financial_goal_movements")
    .update({ status: "CANCELLED" })
    .eq("id", movementId)
    .select("*")
    .single();

  if (updateError) throw updateError;
  return data;
}
