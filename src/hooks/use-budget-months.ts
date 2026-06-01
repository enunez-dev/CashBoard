import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createBudgetMonth,
  fetchBudgetMonthById,
  fetchBudgetMonths,
  fetchCurrentBudgetMonth,
  fetchMonthlyObligations,
  hydrateBudgetMonthAutomation,
  updateMonthlyObligation,
} from "@/features/budgets/api";

export function useBudgetMonths() {
  return useQuery({
    queryKey: ["budget-months"],
    queryFn: fetchBudgetMonths,
  });
}

export function useBudgetMonth(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["budget-month", budgetMonthId],
    queryFn: () => fetchBudgetMonthById(budgetMonthId!),
    enabled: Boolean(budgetMonthId),
  });
}

export function useCurrentBudgetMonth() {
  return useQuery({
    queryKey: ["budget-month", "current"],
    queryFn: fetchCurrentBudgetMonth,
  });
}

export function useCreateBudgetMonth() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBudgetMonth,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["budget-months"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-month", "current"] });
      void queryClient.invalidateQueries({ queryKey: ["monthly-obligations"] });
    },
  });
}

export function useHydrateBudgetMonthAutomation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: hydrateBudgetMonthAutomation,
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["monthly-obligations", variables.budgetMonthId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary", variables.budgetMonthId] });
    },
  });
}

export function useMonthlyObligations(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["monthly-obligations", budgetMonthId],
    queryFn: () => fetchMonthlyObligations(budgetMonthId!),
    enabled: Boolean(budgetMonthId),
  });
}

export function useUpdateMonthlyObligation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMonthlyObligation,
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["monthly-obligations", variables.budgetMonthId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary", variables.budgetMonthId] });
    },
  });
}
