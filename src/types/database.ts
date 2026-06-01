export type UUID = number | string;

export type BudgetMonthStatus = "draft" | "active" | "closed";
export type ItemType = "FIXED" | "VARIABLE" | "INSTALLMENT" | "SAVINGS";
export type Priority = "HIGH" | "MEDIUM" | "LOW";
export type CategoryType = "EXPENSE" | "SAVINGS" | "INVESTMENT" | "RETIREMENT";
export type GoalType = "SAVINGS" | "INVESTMENT" | "RETIREMENT";
export type GoalMovementType = "CONTRIBUTION" | "WITHDRAWAL" | "ADJUSTMENT";
export type GoalMovementStatus = "PENDING" | "CONFIRMED" | "CANCELLED";
export type ObligationStatus = "pending" | "paid" | "skipped";
export type HealthLevel = "excellent" | "good" | "risk" | "critical";
export type ConsumptionStatus = "healthy" | "warning" | "over";

export interface BudgetMonth {
  id: UUID;
  year: number;
  month: number;
  name: string;
  status: BudgetMonthStatus;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: UUID;
  name: string;
  slug: string;
  percentage: number;
  type: CategoryType;
  color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetItem {
  id: UUID;
  category_id: UUID;
  name: string;
  slug: string;
  type: ItemType;
  priority: Priority;
  fixed_amount: number | null;
  recurring: boolean;
  due_day: number | null;
  color: string;
  notes: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Income {
  id: UUID;
  budget_month_id: UUID;
  income_date: string;
  amount: number;
  description: string;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: UUID;
  budget_month_id: UUID;
  category_id: UUID;
  budget_item_id: UUID;
  obligation_id: UUID | null;
  expense_date: string;
  amount: number;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface RecurringExpense {
  id: UUID;
  category_id: UUID;
  budget_item_id: UUID;
  name: string;
  amount: number;
  due_day: number;
  is_active: boolean;
  auto_create: boolean;
  created_at: string;
  updated_at: string;
}

export interface Debt {
  id: UUID;
  name: string;
  total_amount: number;
  monthly_payment: number;
  remaining_balance: number;
  total_installments: number;
  remaining_installments: number;
  start_date: string;
  end_date: string | null;
  due_day: number;
  category_id: UUID;
  budget_item_id: UUID;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinancialGoal {
  id: UUID;
  name: string;
  goal_type: GoalType;
  target_amount: number | null;
  current_amount: number;
  target_date: string | null;
  category_id: UUID | null;
  budget_item_id: UUID | null;
  is_open_ended: boolean;
  is_system_goal: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinancialGoalMovement {
  id: UUID;
  financial_goal_id: UUID;
  income_id: UUID | null;
  budget_month_id: UUID | null;
  movement_type: GoalMovementType;
  status: GoalMovementStatus;
  amount: number;
  description: string;
  movement_date: string;
  created_at: string;
  updated_at: string;
}

export interface GlobalFund {
  id: UUID;
  name: string;
  slug: string;
  current_amount: number;
  color: string;
  sort_order: number;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface MonthlySurplusTransfer {
  id: UUID;
  budget_month_id: UUID;
  source_category_id: UUID;
  source_budget_item_id: UUID;
  target_global_fund_id: UUID;
  amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlyObligation {
  id: UUID;
  budget_month_id: UUID;
  category_id: UUID;
  budget_item_id: UUID;
  recurring_expense_id: UUID | null;
  debt_id: UUID | null;
  name: string;
  amount: number;
  due_date: string;
  status: ObligationStatus;
  created_at: string;
  updated_at: string;
}

export interface CategoryWithItems extends Category {
  budget_items: BudgetItem[];
}

export interface MonthlyObligationWithRelations extends MonthlyObligation {
  category: Category;
  budget_item: BudgetItem;
}

export interface DebtWithRelations extends Debt {
  category: Category;
  budget_item: BudgetItem;
}

export interface GoalWithRelations extends FinancialGoal {
  category?: Category | null;
  budget_item?: BudgetItem | null;
}

export interface GoalMovementWithRelations extends FinancialGoalMovement {
  financial_goal: FinancialGoal;
  income?: Income | null;
  budget_month?: BudgetMonth | null;
}

export interface GlobalFundWithTransfers extends GlobalFund {
  monthly_surplus_transfers?: MonthlySurplusTransfer[];
}

export interface BudgetItemSummary {
  itemId: UUID;
  categoryId: UUID;
  itemName: string;
  itemColor: string;
  categoryName: string;
  categoryType: CategoryType;
  type: ItemType;
  priority: Priority;
  budgetedAmount: number;
  spentAmount: number;
  savingsAmount: number;
  availableAmount: number;
  consumedPercentage: number;
  fixedAmount: number;
  dueDay: number | null;
  recurring: boolean;
  status: ConsumptionStatus;
}

export interface CategorySummary {
  categoryId: UUID;
  categoryName: string;
  categoryColor: string;
  categoryType: CategoryType;
  percentage: number;
  budgetedAmount: number;
  spentAmount: number;
  savingsAmount: number;
  availableAmount: number;
  consumedPercentage: number;
  status: ConsumptionStatus;
  items: BudgetItemSummary[];
}

export interface ObligationSummary {
  id: UUID;
  name: string;
  amount: number;
  dueDate: string;
  status: ObligationStatus;
  type: ItemType;
  priority: Priority;
  itemName: string;
  categoryName: string;
  isCovered: boolean;
}

export interface DebtSummary {
  id: UUID;
  name: string;
  monthlyPayment: number;
  remainingBalance: number;
  remainingInstallments: number;
  totalInstallments: number;
  progressPercentage: number;
  nextDueDay: number;
  itemName: string;
}

export interface GoalSummary {
  id: UUID;
  name: string;
  goalType: GoalType;
  targetAmount: number | null;
  currentAmount: number;
  progressPercentage: number | null;
  projectedMonthlyContribution: number;
  estimatedMonthsLeft: number | null;
  targetDate: string | null;
  itemName: string;
  isOpenEnded: boolean;
}

export interface GoalMovementSummary {
  id: UUID;
  amount: number;
  status: GoalMovementStatus;
  movementType: GoalMovementType;
  movementDate: string;
  description: string;
  incomeDescription: string | null;
  budgetMonthId: UUID | null;
}

export interface RetirementSummary {
  goal: GoalWithRelations | null;
  totalPending: number;
  totalConfirmed: number;
  totalCancelled: number;
  totalAccumulatedVisual: number;
  totalAccumulatedReal: number;
  monthlyPending: number;
  monthlyConfirmed: number;
  pendingCount: number;
  totalMovements: number;
  averageMonthlyContribution: number;
  monthlyTrend: Array<{
    label: string;
    confirmed: number;
    pending: number;
  }>;
  movements: GoalMovementSummary[];
}

export interface BudgetSummary {
  totalIncome: number;
  totalBudgeted: number;
  totalSpent: number;
  totalSavings: number;
  totalAvailable: number;
  categories: CategorySummary[];
  itemAlerts: string[];
}

export interface FinancialHealthSummary {
  level: HealthLevel;
  score: number;
  savingsRate: number;
  fixedCostRatio: number;
  debtRatio: number;
  obligationsCoverageRatio: number;
  overspentCount: number;
  message: string;
}

export interface BudgetAnalysisSummary {
  monthlyTrend: Array<{
    label: string;
    income: number;
    spending: number;
    savings: number;
  }>;
  categoryBreakdown: Array<{
    categoryName: string;
    spentAmount: number;
    budgetedAmount: number;
  }>;
  retirementTrend: Array<{
    label: string;
    confirmed: number;
    pending: number;
  }>;
  fixedExpensePercentage: number;
  debtPercentage: number;
  savingsPercentage: number;
}

export interface DashboardSummary {
  monthLabel: string;
  totalIncome: number;
  totalSpending: number;
  totalSavings: number;
  freeCash: number;
  savingsRate: number;
  fixedObligations: number;
  installmentObligations: number;
  variableSpending: number;
  obligationsCovered: number;
  obligationsTotal: number;
  health: FinancialHealthSummary;
  categories: CategorySummary[];
  obligations: ObligationSummary[];
  debts: DebtSummary[];
  goals: GoalSummary[];
  retirement: RetirementSummary;
  globalFunds: GlobalFund[];
  alerts: string[];
}
