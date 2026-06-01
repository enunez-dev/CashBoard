import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCategoriesWithItems, saveCategories, upsertBudgetItem, removeBudgetItem } from "@/features/categories/api";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategoriesWithItems,
  });
}

export function useSaveCategories() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveCategories,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}

export function useUpsertBudgetItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: upsertBudgetItem,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      void queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}

export function useRemoveBudgetItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeBudgetItem,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      void queryClient.invalidateQueries({ queryKey: ["recurring-expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["financial-goals"] });
      void queryClient.invalidateQueries({ queryKey: ["retirement-goal"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}
