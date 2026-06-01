import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createExpense, fetchExpenses, removeExpense } from "@/features/expenses/api";

export function useExpenses(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["expenses", budgetMonthId],
    queryFn: () => fetchExpenses(budgetMonthId!),
    enabled: Boolean(budgetMonthId),
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpense,
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["expenses", variables.budget_month_id] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary", variables.budget_month_id] });
      void queryClient.invalidateQueries({ queryKey: ["monthly-obligations", variables.budget_month_id] });
      void queryClient.invalidateQueries({ queryKey: ["debts"] });
      void queryClient.invalidateQueries({ queryKey: ["financial-goals"] });
      void queryClient.invalidateQueries({ queryKey: ["retirement-goal"] });
      void queryClient.invalidateQueries({ queryKey: ["goal-movements"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}

export function useRemoveExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeExpense,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}
