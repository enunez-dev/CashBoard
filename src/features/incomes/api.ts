import { supabase } from "@/lib/supabase";
import type { Category, Income } from "@/types/database";
import { BASE_CATEGORY_DISTRIBUTION, BASE_CATEGORY_SLUGS } from "@/utils/constants";
import { calculateIncomeDistribution } from "@/utils/budget";

export async function fetchIncomes(budgetMonthId: string | number) {
  const { data, error } = await supabase
    .from("incomes")
    .select("*")
    .eq("budget_month_id", budgetMonthId)
    .order("income_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Income[];
}

export async function fetchBaseCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .in("slug", BASE_CATEGORY_SLUGS)
    .order("sort_order", { ascending: true });

  if (error) throw error;

  const categories = (data ?? []) as Category[];

  return BASE_CATEGORY_DISTRIBUTION.map((baseCategory) => {
    const matched = categories.find((category) => category.slug === baseCategory.slug);

    if (!matched) {
      throw new Error(`Falta la categoria base ${baseCategory.name}.`);
    }

    return matched;
  });
}

export async function createIncome(payload: {
  budget_month_id: string | number;
  income_date: string;
  amount: number;
  description: string;
  source: string;
}) {
  const { data, error } = await supabase.from("incomes").insert(payload).select("*").single();
  if (error) throw error;
  return data as Income;
}

export async function createIncomeWithDistribution(payload: {
  budget_month_id: string | number;
  income_date: string;
  amount: number;
  description: string;
  source: string;
}) {
  if (Number(payload.amount) <= 0) {
    throw new Error("El ingreso debe ser mayor a 0.");
  }

  const categories = await fetchBaseCategories();
  const totalPercentage = categories.reduce((acc, category) => acc + Number(category.percentage), 0);
  if (Math.round(totalPercentage * 100) !== 10000) {
    throw new Error("La distribucion de categorias debe sumar 100%.");
  }

  const income = await createIncome(payload);
  const distribution = calculateIncomeDistribution(Number(payload.amount), categories);

  return {
    income,
    distribution,
  };
}

export async function removeIncome(id: string | number) {
  const { error } = await supabase.from("incomes").delete().eq("id", id);
  if (error) throw error;
}
