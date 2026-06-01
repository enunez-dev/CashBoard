import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createDebt, fetchDebts } from "@/features/debts/api";

export function useDebts() {
  return useQuery({
    queryKey: ["debts"],
    queryFn: fetchDebts,
  });
}

export function useCreateDebt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDebt,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["debts"] });
      void queryClient.invalidateQueries({ queryKey: ["monthly-obligations"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
  });
}
