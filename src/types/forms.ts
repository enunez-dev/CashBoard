import type { CategoryType, GoalType, ItemType, Priority } from "@/types/database";

export interface BudgetMonthFormValues {
  year: number;
  month: number;
  copyFromBudgetMonthId?: string;
}

export interface IncomeFormValues {
  budgetMonthId: string;
  incomeDate: string;
  amount: number;
  description: string;
  source: string;
}

export interface ExpenseFormValues {
  budgetMonthId: string;
  categoryId: string;
  budgetItemId: string;
  obligationId?: string;
  expenseDate: string;
  amount: number;
  description: string;
}

export interface CategoryFormValues {
  categories: Array<{
    id?: string;
    name: string;
    slug: string;
    percentage: number;
    type: CategoryType;
    color: string;
    sortOrder: number;
  }>;
}

export interface BudgetItemFormValues {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  type: ItemType;
  priority: Priority;
  fixedAmount?: number | null;
  recurring: boolean;
  dueDay?: number | null;
  color: string;
  notes?: string;
  sortOrder: number;
}

export interface DebtFormValues {
  name: string;
  totalAmount: number;
  monthlyPayment: number;
  remainingBalance: number;
  totalInstallments: number;
  remainingInstallments: number;
  startDate: string;
  endDate?: string;
  dueDay: number;
  categoryId: string;
  budgetItemId: string;
}

export interface GoalFormValues {
  name: string;
  goalType: GoalType;
  targetAmount?: number | null;
  currentAmount: number;
  targetDate?: string;
  budgetItemId?: string;
  categoryId?: string;
  isOpenEnded?: boolean;
}
