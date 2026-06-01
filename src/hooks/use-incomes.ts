import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createIncomeWithDistribution, fetchIncomes, removeIncome } from "@/features/incomes/api";

export function useIncomes(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["incomes", budgetMonthId],
    queryFn: () => fetchIncomes(budgetMonthId!),
    enabled: Boolean(budgetMonthId),
  });
}

export function useCreateIncome() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createIncomeWithDistribution,
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["incomes", variables.budget_month_id] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary", variables.budget_month_id] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}

export function useRemoveIncome() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeIncome,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["incomes"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}
