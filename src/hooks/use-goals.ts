import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelGoalMovement,
  confirmGoalMovement,
  createGoal,
  ensureRetirementGoal,
  fetchGoalMovements,
  fetchGoals,
} from "@/features/goals/api";
import { buildRetirementSummary } from "@/utils/budget";

export function useFinancialGoals() {
  return useQuery({
    queryKey: ["financial-goals"],
    queryFn: fetchGoals,
  });
}

export function useGoals() {
  return useFinancialGoals();
}

export function useCreateGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createGoal,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["financial-goals"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
  });
}

export function useGoalMovements(goalId?: string | number) {
  return useQuery({
    queryKey: ["goal-movements", goalId],
    queryFn: () => fetchGoalMovements(goalId),
  });
}

export function useRetirementGoal(budgetMonthId?: string | number | null) {
  return useQuery({
    queryKey: ["retirement-goal", budgetMonthId],
    queryFn: async () => {
      const [goal, movements] = await Promise.all([ensureRetirementGoal(), fetchGoalMovements()]);
      return buildRetirementSummary({
        retirementGoal: goal,
        movements,
        budgetMonthId,
      });
    },
  });
}

export function useConfirmGoalMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: confirmGoalMovement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["goal-movements"] });
      void queryClient.invalidateQueries({ queryKey: ["retirement-goal"] });
      void queryClient.invalidateQueries({ queryKey: ["financial-goals"] });
      void queryClient.invalidateQueries({ queryKey: ["expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}

export function useCancelGoalMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelGoalMovement,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["goal-movements"] });
      void queryClient.invalidateQueries({ queryKey: ["retirement-goal"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["budget-analysis"] });
    },
  });
}
