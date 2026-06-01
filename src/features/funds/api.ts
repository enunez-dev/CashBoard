import { supabase } from "@/lib/supabase";
import type { GlobalFund, MonthlySurplusTransfer } from "@/types/database";

const DEFAULT_GLOBAL_FUNDS = [
  {
    name: "Ahorro a corto plazo",
    slug: "fondo-ahorro-corto-plazo",
    current_amount: 0,
    color: "#0f766e",
    sort_order: 1,
    is_system: true,
  },
  {
    name: "Inversion",
    slug: "fondo-inversion",
    current_amount: 0,
    color: "#0891b2",
    sort_order: 2,
    is_system: true,
  },
  {
    name: "Ahorro",
    slug: "fondo-ahorro",
    current_amount: 0,
    color: "#7c3aed",
    sort_order: 3,
    is_system: true,
  },
  {
    name: "Retiro",
    slug: "fondo-retiro",
    current_amount: 0,
    color: "#a78bfa",
    sort_order: 4,
    is_system: true,
  },
] as const;

export async function ensureGlobalFunds() {
  const { data: existing, error: existingError } = await supabase
    .from("global_funds")
    .select("*")
    .order("sort_order", { ascending: true });

  if (existingError) throw existingError;

  const rows = (existing ?? []) as GlobalFund[];
  if (rows.length >= DEFAULT_GLOBAL_FUNDS.length) {
    return rows;
  }

  const { error: upsertError } = await supabase
    .from("global_funds")
    .upsert(DEFAULT_GLOBAL_FUNDS, { onConflict: "slug" });

  if (upsertError) throw upsertError;

  const { data, error } = await supabase
    .from("global_funds")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as GlobalFund[];
}

export async function fetchGlobalFunds() {
  return ensureGlobalFunds();
}

export async function fetchMonthlySurplusTransfers(budgetMonthId: string | number) {
  const { data, error } = await supabase
    .from("monthly_surplus_transfers")
    .select("*")
    .eq("budget_month_id", budgetMonthId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as MonthlySurplusTransfer[];
}

export async function closeBudgetMonth(params: {
  budgetMonthId: string | number;
  transfers: Array<{
    sourceCategoryId: string | number;
    sourceBudgetItemId: string | number;
    targetGlobalFundId: string | number;
    amount: number;
    notes?: string;
  }>;
}) {
  const { data: month, error: monthError } = await supabase
    .from("budget_months")
    .select("*")
    .eq("id", params.budgetMonthId)
    .maybeSingle();

  if (monthError) throw monthError;
  if (!month) throw new Error("No se encontro el mes presupuestario.");
  if (month.status === "closed") {
    throw new Error("Este mes ya fue cerrado.");
  }

  const sanitizedTransfers = params.transfers
    .filter((transfer) => transfer.targetGlobalFundId && Number(transfer.amount) > 0)
    .map((transfer) => ({
      budget_month_id: params.budgetMonthId,
      source_category_id: transfer.sourceCategoryId,
      source_budget_item_id: transfer.sourceBudgetItemId,
      target_global_fund_id: transfer.targetGlobalFundId,
      amount: Number(Number(transfer.amount).toFixed(2)),
      notes: transfer.notes ?? null,
    }));

  if (sanitizedTransfers.length) {
    const { data: existingTransfers, error: existingError } = await supabase
      .from("monthly_surplus_transfers")
      .select("*")
      .eq("budget_month_id", params.budgetMonthId);

    if (existingError) throw existingError;
    if ((existingTransfers ?? []).length > 0) {
      throw new Error("Este mes ya tiene transferencias de cierre registradas.");
    }

    const { error: insertError } = await supabase
      .from("monthly_surplus_transfers")
      .insert(sanitizedTransfers);

    if (insertError) throw insertError;

    const totalsByFund = new Map<string | number, number>();
    sanitizedTransfers.forEach((transfer) => {
      totalsByFund.set(
        transfer.target_global_fund_id,
        Number((totalsByFund.get(transfer.target_global_fund_id) ?? 0) + transfer.amount),
      );
    });

    for (const [fundId, amount] of totalsByFund.entries()) {
      const { data: fund, error: fundError } = await supabase
        .from("global_funds")
        .select("*")
        .eq("id", fundId)
        .maybeSingle();

      if (fundError) throw fundError;
      if (!fund) throw new Error("No se encontro una bolsa global seleccionada.");

      const { error: updateFundError } = await supabase
        .from("global_funds")
        .update({ current_amount: Number(fund.current_amount) + amount })
        .eq("id", fundId);

      if (updateFundError) throw updateFundError;
    }
  }

  const { data, error } = await supabase
    .from("budget_months")
    .update({ status: "closed" })
    .eq("id", params.budgetMonthId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}
