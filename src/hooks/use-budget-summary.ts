import { useQuery } from "@tanstack/react-query";
import {
  fetchBudgetMonthById,
  fetchBudgetMonths,
  fetchMonthlyObligations,
} from "@/features/budgets/api";
import { fetchCategoriesWithItems } from "@/features/categories/api";
import { fetchDebts } from "@/features/debts/api";
import { fetchExpenses } from "@/features/expenses/api";
import { fetchGlobalFunds, fetchMonthlySurplusTransfers } from "@/features/funds/api";
import { fetchGoalMovements, fetchGoals } from "@/features/goals/api";
import { fetchIncomes } from "@/features/incomes/api";
import { buildBudgetAnalysis, buildDashboardSummary, buildFinancialHealthSummary, buildRetirementSummary } from "@/utils/budget";

export function useDashboardSummary(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["dashboard-summary", budgetMonthId],
    enabled: Boolean(budgetMonthId),
    queryFn: async () => {
      const [budgetMonth, categories, incomes, expenses, obligations, surplusTransfers, debts, goals, goalMovements, globalFunds] =
        await Promise.all([
          fetchBudgetMonthById(budgetMonthId!),
          fetchCategoriesWithItems(),
          fetchIncomes(budgetMonthId!),
          fetchExpenses(budgetMonthId!),
          fetchMonthlyObligations(budgetMonthId!),
          fetchMonthlySurplusTransfers(budgetMonthId!),
          fetchDebts(),
          fetchGoals(),
          fetchGoalMovements(),
          fetchGlobalFunds(),
        ]);

      return buildDashboardSummary({
        budgetMonth,
        categories,
        incomes,
        expenses,
        obligations,
        surplusTransfers,
        debts,
        goals,
        goalMovements,
        globalFunds,
        budgetMonthId,
      });
    },
  });
}

export function useBudgetSummary(budgetMonthId?: string | number | null) {
  return useDashboardSummary(budgetMonthId);
}

export function useFinancialHealth(budgetMonthId?: string | number | null) {
  const dashboard = useDashboardSummary(budgetMonthId);

  return useQuery({
    queryKey: ["financial-health", budgetMonthId, dashboard.data?.health.score],
    enabled: Boolean(dashboard.data),
    queryFn: async () =>
      dashboard.data?.health ??
      buildFinancialHealthSummary({
        totalIncome: 0,
        totalSpending: 0,
        totalSavings: 0,
        fixedObligations: 0,
        installmentObligations: 0,
        obligationsCovered: 0,
        obligationsTotal: 0,
        overspentCount: 0,
      }),
  });
}

export function useBudgetAnalysis() {
  return useQuery({
    queryKey: ["budget-analysis"],
    queryFn: async () => {
      const [months, categories, goals, allMovements] = await Promise.all([
        fetchBudgetMonths(),
        fetchCategoriesWithItems(),
        fetchGoals(),
        fetchGoalMovements(),
      ]);
      const limitedMonths = months.slice(0, 6);

      const incomeEntries = await Promise.all(limitedMonths.map((month) => fetchIncomes(month.id)));
      const expenseEntries = await Promise.all(limitedMonths.map((month) => fetchExpenses(month.id)));
      const obligationEntries = await Promise.all(limitedMonths.map((month) => fetchMonthlyObligations(month.id)));
      const surplusTransferEntries = await Promise.all(
        limitedMonths.map((month) => fetchMonthlySurplusTransfers(month.id)),
      );

      const retirementGoal = goals.find((goal) => goal.goal_type === "RETIREMENT") ?? null;
      const retirementByMonth = new Map(
        limitedMonths.map((month) => [
          month.id,
          buildRetirementSummary({
            retirementGoal,
            movements: allMovements.filter((movement) => movement.budget_month_id === month.id),
            budgetMonthId: month.id,
          }),
        ]),
      );

      const incomesByMonth = new Map(limitedMonths.map((month, index) => [month.id, incomeEntries[index]]));
      const expensesByMonth = new Map(limitedMonths.map((month, index) => [month.id, expenseEntries[index]]));
      const obligationsByMonth = new Map(limitedMonths.map((month, index) => [month.id, obligationEntries[index]]));
      const surplusTransfersByMonth = new Map(
        limitedMonths.map((month, index) => [month.id, surplusTransferEntries[index]]),
      );

      return buildBudgetAnalysis({
        months: limitedMonths,
        incomesByMonth,
        expensesByMonth,
        obligationsByMonth,
        surplusTransfersByMonth,
        retirementByMonth,
        categories,
      });
    },
  });
}
