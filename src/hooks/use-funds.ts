import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  closeBudgetMonth,
  fetchGlobalFunds,
  fetchMonthlySurplusTransfers,
} from "@/features/funds/api";

export function useGlobalFunds() {
  return useQuery({
    queryKey: ["global-funds"],
    queryFn: fetchGlobalFunds,
  });
}

export function useMonthlySurplusTransfers(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["monthly-surplus-transfers", budgetMonthId],
    enabled: Boolean(budgetMonthId),
    queryFn: () => fetchMonthlySurplusTransfers(budgetMonthId!),
  });
}

export function useCloseBudgetMonth() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: closeBudgetMonth,
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["budget-months"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-month", variables.budgetMonthId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary", variables.budgetMonthId] });
      void queryClient.invalidateQueries({ queryKey: ["global-funds"] });
      void queryClient.invalidateQueries({ queryKey: ["monthly-surplus-transfers", variables.budgetMonthId] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}
