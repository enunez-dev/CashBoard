import { useQuery } from "@tanstack/react-query";
import { fetchRecurringExpenses } from "@/features/recurring/api";

export function useRecurringExpenses() {
  return useQuery({
    queryKey: ["recurring-expenses"],
    queryFn: fetchRecurringExpenses,
  });
}
