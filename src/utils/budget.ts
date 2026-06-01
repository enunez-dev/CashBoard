import { differenceInCalendarMonths, format } from "date-fns";
import { es } from "date-fns/locale";
import type {
  BudgetAnalysisSummary,
  BudgetItem,
  BudgetSummary,
  Category,
  CategoryWithItems,
  CategorySummary,
  DashboardSummary,
  DebtWithRelations,
  Expense,
  FinancialGoal,
  FinancialHealthSummary,
  GoalMovementStatus,
  GoalMovementWithRelations,
  GoalSummary,
  GlobalFund,
  Income,
  MonthlyObligation,
  MonthlySurplusTransfer,
  ObligationSummary,
  Priority,
  RetirementSummary,
  UUID,
} from "@/types/database";
import { RETIREMENT_GOAL_NAME } from "@/utils/constants";

export function sumAmounts<T>(records: T[], selector: (record: T) => number) {
  return records.reduce((acc, record) => acc + selector(record), 0);
}

export function getCurrentMonthParts(today = new Date()) {
  return {
    year: today.getFullYear(),
    month: today.getMonth() + 1,
  };
}

function getStatus(consumedPercentage: number) {
  if (consumedPercentage > 100) return "over" as const;
  if (consumedPercentage >= 85) return "warning" as const;
  return "healthy" as const;
}

export function calculateIncomeDistribution(totalIncome: number, categories: Category[]) {
  return categories.map((category) => ({
    categoryId: category.id,
    slug: category.slug,
    name: category.name,
    percentage: Number(category.percentage),
    amount: Number(((totalIncome * Number(category.percentage)) / 100).toFixed(2)),
  }));
}

function buildCategorySummaries(params: {
  categories: CategoryWithItems[];
  incomes: Income[];
  expenses: Expense[];
  obligations: MonthlyObligation[];
}) {
  const { categories, incomes, expenses, obligations } = params;
  const totalIncome = sumAmounts(incomes, (entry) => Number(entry.amount));

  return categories
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((category) => {
      const categoryBudgeted = totalIncome * (Number(category.percentage) / 100);
      const categoryItems = category.budget_items
        .filter((item) => item.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
      const explicitBudgets = new Map<UUID, number>();

      categoryItems.forEach((item) => {
        const obligationAmount = sumAmounts(
          obligations.filter((obligation) => obligation.budget_item_id === item.id),
          (obligation) => Number(obligation.amount),
        );

        if (item.type === "FIXED" || item.type === "INSTALLMENT") {
          explicitBudgets.set(item.id, obligationAmount || Number(item.fixed_amount || 0));
          return;
        }

        if (item.type === "SAVINGS" && Number(item.fixed_amount || 0) > 0) {
          explicitBudgets.set(item.id, Number(item.fixed_amount || 0));
        }
      });

      const committedBudget = sumAmounts(Array.from(explicitBudgets.values()), (value) => value);
      const flexibleItems = categoryItems.filter((item) => !explicitBudgets.has(item.id));
      const flexibleBudget = Math.max(0, categoryBudgeted - committedBudget);
      const flexibleShare = flexibleItems.length ? flexibleBudget / flexibleItems.length : 0;

      const items = categoryItems.map((item) => {
        const itemExpenses = expenses.filter((expense) => expense.budget_item_id === item.id);
        const spentAmount = sumAmounts(itemExpenses, (expense) => Number(expense.amount));
        const savingsAmount = item.type === "SAVINGS" ? spentAmount : 0;
        const consumptionBase = item.type === "SAVINGS" ? savingsAmount : spentAmount;
        const budgetedAmount = explicitBudgets.get(item.id) ?? flexibleShare;
        const availableAmount = budgetedAmount - consumptionBase;
        const consumedPercentage = budgetedAmount
          ? (consumptionBase / budgetedAmount) * 100
          : consumptionBase > 0
            ? 100
            : 0;

        return {
          itemId: item.id,
          categoryId: category.id,
          itemName: item.name,
          itemColor: item.color || category.color,
          categoryName: category.name,
          categoryType: category.type,
          type: item.type,
          priority: item.priority,
          budgetedAmount,
          spentAmount: item.type === "SAVINGS" ? 0 : spentAmount,
          savingsAmount,
          availableAmount,
          consumedPercentage,
          fixedAmount: Number(item.fixed_amount || 0),
          dueDay: item.due_day,
          recurring: item.recurring,
          status: getStatus(consumedPercentage),
        };
      });

      const spentAmount = sumAmounts(items, (item) => item.spentAmount);
      const savingsAmount = sumAmounts(items, (item) => item.savingsAmount);
      const totalConsumption = spentAmount + savingsAmount;
      const availableAmount = categoryBudgeted - totalConsumption;
      const consumedPercentage = categoryBudgeted
        ? (totalConsumption / categoryBudgeted) * 100
        : totalConsumption > 0
          ? 100
          : 0;

      const summary: CategorySummary = {
        categoryId: category.id,
        categoryName: category.name,
        categoryColor: category.color,
        categoryType: category.type,
        percentage: Number(category.percentage),
        budgetedAmount: categoryBudgeted,
        spentAmount,
        savingsAmount,
        availableAmount,
        consumedPercentage,
        status: getStatus(consumedPercentage),
        items,
      };

      return summary;
    });
}

export function buildBudgetSummary(params: {
  categories: CategoryWithItems[];
  incomes: Income[];
  expenses: Expense[];
  obligations: MonthlyObligation[];
  surplusTransfers?: MonthlySurplusTransfer[];
}): BudgetSummary {
  const categories = buildCategorySummaries(params);
  const totalIncome = sumAmounts(params.incomes, (entry) => Number(entry.amount));
  const totalSpent = sumAmounts(categories, (category) => category.spentAmount);
  const totalSavings = sumAmounts(params.surplusTransfers ?? [], (transfer) => Number(transfer.amount));
  const alerts = categories
    .flatMap((category) => category.items)
    .filter((item) => item.status !== "healthy")
    .map((item) => `${item.itemName} esta al ${item.consumedPercentage.toFixed(0)}% del presupuesto.`);

  return {
    totalIncome,
    totalBudgeted: totalIncome,
    totalSpent,
    totalSavings,
    totalAvailable: totalIncome - totalSpent - totalSavings,
    categories,
    itemAlerts: alerts,
  };
}

export function buildFinancialHealthSummary(params: {
  totalIncome: number;
  totalSpending: number;
  totalSavings: number;
  fixedObligations: number;
  installmentObligations: number;
  obligationsCovered: number;
  obligationsTotal: number;
  overspentCount: number;
}): FinancialHealthSummary {
  const {
    totalIncome,
    totalSpending,
    totalSavings,
    fixedObligations,
    installmentObligations,
    obligationsCovered,
    obligationsTotal,
    overspentCount,
  } = params;

  const savingsRate = totalIncome ? (totalSavings / totalIncome) * 100 : 0;
  const fixedCostRatio = totalIncome ? (fixedObligations / totalIncome) * 100 : 0;
  const debtRatio = totalIncome ? (installmentObligations / totalIncome) * 100 : 0;
  const obligationsCoverageRatio = obligationsTotal
    ? (obligationsCovered / obligationsTotal) * 100
    : 100;

  let score = 100;
  score -= Math.max(0, fixedCostRatio - 50) * 0.7;
  score -= Math.max(0, debtRatio - 20) * 1.1;
  score += Math.min(20, savingsRate) * 0.9;
  score -= overspentCount * 8;
  score -= Math.max(0, 100 - obligationsCoverageRatio) * 0.4;
  score -= totalIncome ? Math.max(0, ((totalSpending + totalSavings) / totalIncome) * 100 - 95) : 0;
  score = Math.max(0, Math.min(100, score));

  if (score >= 80) {
    return {
      level: "excellent",
      score,
      savingsRate,
      fixedCostRatio,
      debtRatio,
      obligationsCoverageRatio,
      overspentCount,
      message: "Tus obligaciones estan cubiertas y el ahorro avanza con buen ritmo.",
    };
  }

  if (score >= 65) {
    return {
      level: "good",
      score,
      savingsRate,
      fixedCostRatio,
      debtRatio,
      obligationsCoverageRatio,
      overspentCount,
      message: "Tu estructura es estable, pero aun hay espacio para mejorar ahorro y margen libre.",
    };
  }

  if (score >= 45) {
    return {
      level: "risk",
      score,
      savingsRate,
      fixedCostRatio,
      debtRatio,
      obligationsCoverageRatio,
      overspentCount,
      message: "Tus gastos fijos o deudas ya estan presionando el flujo del mes.",
    };
  }

  return {
    level: "critical",
    score,
    savingsRate,
    fixedCostRatio,
    debtRatio,
    obligationsCoverageRatio,
    overspentCount,
    message: "Tu presupuesto esta muy ajustado y necesita correcciones en gastos, deuda o ahorro.",
  };
}

export function buildObligationSummaries(params: {
  obligations: MonthlyObligation[];
  itemsMap: Map<UUID, BudgetItem>;
  categoriesMap: Map<UUID, Category>;
  expenses: Expense[];
}): ObligationSummary[] {
  const { obligations, itemsMap, categoriesMap, expenses } = params;

  return obligations
    .slice()
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .map((obligation) => {
      const item = itemsMap.get(obligation.budget_item_id);
      const category = categoriesMap.get(obligation.category_id);
      const paidAmount = sumAmounts(
        expenses.filter((expense) => expense.obligation_id === obligation.id),
        (expense) => Number(expense.amount),
      );

      return {
        id: obligation.id,
        name: obligation.name,
        amount: Number(obligation.amount),
        dueDate: obligation.due_date,
        status: obligation.status,
        type: item?.type ?? "VARIABLE",
        priority: item?.priority ?? "MEDIUM",
        itemName: item?.name ?? obligation.name,
        categoryName: category?.name ?? "Sin categoria",
        isCovered: obligation.status === "paid" || paidAmount >= Number(obligation.amount),
      };
    });
}

export function buildDebtSummaries(debts: DebtWithRelations[]) {
  return debts.map((debt) => ({
    id: debt.id,
    name: debt.name,
    monthlyPayment: Number(debt.monthly_payment),
    remainingBalance: Number(debt.remaining_balance),
    remainingInstallments: debt.remaining_installments,
    totalInstallments: debt.total_installments,
    progressPercentage: debt.total_amount
      ? ((Number(debt.total_amount) - Number(debt.remaining_balance)) / Number(debt.total_amount)) * 100
      : 0,
    nextDueDay: debt.due_day,
    itemName: debt.budget_item.name,
  }));
}

export function buildGoalSummaries(params: {
  goals: FinancialGoal[];
  itemsMap: Map<UUID, BudgetItem>;
  monthlySavingsByItem: Map<UUID, number>;
}) {
  const { goals, itemsMap, monthlySavingsByItem } = params;

  return goals
    .filter((goal) => goal.name !== RETIREMENT_GOAL_NAME)
    .map((goal): GoalSummary => {
      const projectedMonthlyContribution = goal.budget_item_id
        ? monthlySavingsByItem.get(goal.budget_item_id) ?? 0
        : 0;
      const remainingAmount =
        goal.target_amount === null ? 0 : Math.max(0, Number(goal.target_amount) - Number(goal.current_amount));
      const estimatedMonthsLeft =
        goal.target_amount === null
          ? null
          : projectedMonthlyContribution > 0
            ? Math.ceil(remainingAmount / projectedMonthlyContribution)
            : null;

      return {
        id: goal.id,
        name: goal.name,
        goalType: goal.goal_type,
        targetAmount: goal.target_amount === null ? null : Number(goal.target_amount),
        currentAmount: Number(goal.current_amount),
        progressPercentage:
          goal.target_amount === null
            ? null
            : goal.target_amount
              ? (Number(goal.current_amount) / Number(goal.target_amount)) * 100
              : 0,
        projectedMonthlyContribution,
        estimatedMonthsLeft,
        targetDate: goal.target_date,
        itemName: goal.budget_item_id ? itemsMap.get(goal.budget_item_id)?.name ?? "Meta" : "Meta",
        isOpenEnded: goal.is_open_ended,
      };
    });
}

export function buildRetirementSummary(params: {
  retirementGoal: FinancialGoal | null;
  movements: GoalMovementWithRelations[];
  budgetMonthId?: string | number | null;
}): RetirementSummary {
  const retirementMovements = params.retirementGoal
    ? params.movements.filter((movement) => movement.financial_goal_id === params.retirementGoal?.id)
    : [];

  const totalByStatus = (status: GoalMovementStatus) =>
    sumAmounts(
      retirementMovements.filter((movement) => movement.status === status),
      (movement) => Number(movement.amount),
    );

  const totalPending = totalByStatus("PENDING");
  const totalConfirmed = totalByStatus("CONFIRMED");
  const totalCancelled = totalByStatus("CANCELLED");
  const currentMonthMovements = retirementMovements.filter(
    (movement) => movement.budget_month_id === params.budgetMonthId,
  );
  const monthlyPending = sumAmounts(
    currentMonthMovements.filter((movement) => movement.status === "PENDING"),
    (movement) => Number(movement.amount),
  );
  const monthlyConfirmed = sumAmounts(
    currentMonthMovements.filter((movement) => movement.status === "CONFIRMED"),
    (movement) => Number(movement.amount),
  );
  const monthlyMap = new Map<string, { label: string; confirmed: number; pending: number }>();

  retirementMovements.forEach((movement) => {
    const date = new Date(movement.movement_date);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, {
        label: format(date, "MMM yy", { locale: es }),
        confirmed: 0,
        pending: 0,
      });
    }
    const entry = monthlyMap.get(key)!;
    if (movement.status === "CONFIRMED") entry.confirmed += Number(movement.amount);
    if (movement.status === "PENDING") entry.pending += Number(movement.amount);
  });

  const monthlyTrend = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, value]) => value);

  const averageMonthlyContribution = monthlyTrend.length
    ? sumAmounts(monthlyTrend, (entry) => entry.confirmed) / monthlyTrend.length
    : 0;

  return {
    goal: params.retirementGoal,
    totalPending,
    totalConfirmed,
    totalCancelled,
    totalAccumulatedVisual: totalPending + totalConfirmed,
    totalAccumulatedReal: totalConfirmed,
    monthlyPending,
    monthlyConfirmed,
    pendingCount: retirementMovements.filter((movement) => movement.status === "PENDING").length,
    totalMovements: retirementMovements.length,
    averageMonthlyContribution,
    monthlyTrend,
    movements: retirementMovements
      .slice()
      .sort((a, b) => b.movement_date.localeCompare(a.movement_date))
      .map((movement) => ({
        id: movement.id,
        amount: Number(movement.amount),
        status: movement.status,
        movementType: movement.movement_type,
        movementDate: movement.movement_date,
        description: movement.description,
        incomeDescription: movement.income?.description ?? null,
        budgetMonthId: movement.budget_month_id,
      })),
  };
}

export function buildDashboardSummary(params: {
  budgetMonth: { name: string } | null;
  categories: CategoryWithItems[];
  incomes: Income[];
  expenses: Expense[];
  obligations: MonthlyObligation[];
  surplusTransfers: MonthlySurplusTransfer[];
  debts: DebtWithRelations[];
  goals: FinancialGoal[];
  goalMovements: GoalMovementWithRelations[];
  globalFunds: GlobalFund[];
  budgetMonthId?: string | number | null;
}): DashboardSummary {
  const budget = buildBudgetSummary(params);
  const itemsMap = new Map(
    params.categories.flatMap((category) => category.budget_items).map((item) => [item.id, item]),
  );
  const categoriesMap = new Map(params.categories.map((category) => [category.id, category]));
  const obligations = buildObligationSummaries({
    obligations: params.obligations,
    itemsMap,
    categoriesMap,
    expenses: params.expenses,
  });
  const debts = buildDebtSummaries(params.debts);
  const overspentCount = budget.categories
    .flatMap((category) => category.items)
    .filter((item) => item.status === "over").length;

  const totalObligations = sumAmounts(obligations, (obligation) => obligation.amount);
  const fixedObligations = sumAmounts(
    obligations.filter((obligation) => obligation.type === "FIXED"),
    (obligation) => obligation.amount,
  );
  const installmentObligations = sumAmounts(
    obligations.filter((obligation) => obligation.type === "INSTALLMENT"),
    (obligation) => obligation.amount,
  );
  const obligationsCovered = sumAmounts(
    obligations.filter((obligation) => obligation.isCovered),
    (obligation) => obligation.amount,
  );
  const freeCash = budget.totalIncome - budget.totalSpent - budget.totalSavings;
  const health = buildFinancialHealthSummary({
    totalIncome: budget.totalIncome,
    totalSpending: budget.totalSpent,
    totalSavings: budget.totalSavings,
    fixedObligations,
    installmentObligations,
    obligationsCovered,
    obligationsTotal: totalObligations,
    overspentCount,
  });

  const monthlySavingsByItem = new Map<UUID, number>();
  budget.categories
    .flatMap((category) => category.items)
    .filter((item) => item.type === "SAVINGS")
    .forEach((item) => {
      monthlySavingsByItem.set(item.itemId, item.savingsAmount);
    });

  const goals = buildGoalSummaries({
    goals: params.goals,
    itemsMap,
    monthlySavingsByItem,
  });

  const retirementGoal =
    params.goals.find((goal) => goal.name === RETIREMENT_GOAL_NAME || goal.goal_type === "RETIREMENT") ?? null;
  const retirement = buildRetirementSummary({
    retirementGoal,
    movements: params.goalMovements,
    budgetMonthId: params.budgetMonthId,
  });

  const alerts = [
    ...budget.itemAlerts,
    ...obligations
      .filter((obligation) => !obligation.isCovered && obligation.priority === "HIGH")
      .map((obligation) => `${obligation.name} sigue pendiente y tiene prioridad alta.`),
    ...debts
      .filter((debt) => debt.remainingInstallments <= 2)
      .map((debt) => `Te faltan ${debt.remainingInstallments} cuotas para terminar ${debt.name}.`),
  ];

  if (health.fixedCostRatio > 70) {
    alerts.push(`Tus gastos fijos consumen el ${health.fixedCostRatio.toFixed(0)}% de tus ingresos.`);
  }

  if (health.savingsRate < 15) {
    alerts.push("Tu ahorro mensual esta por debajo del objetivo recomendado.");
  }

  if (retirement.totalPending > 0) {
    alerts.push(`Tienes ${retirement.pendingCount} aportes de retiro pendientes por confirmar.`);
  }

  return {
    monthLabel: params.budgetMonth?.name ?? "Mes activo",
    totalIncome: budget.totalIncome,
    totalSpending: budget.totalSpent,
    totalSavings: budget.totalSavings,
    freeCash,
    savingsRate: health.savingsRate,
    fixedObligations,
    installmentObligations,
    variableSpending: sumAmounts(
      budget.categories.flatMap((category) => category.items).filter((item) => item.type === "VARIABLE"),
      (item) => item.spentAmount,
    ),
    obligationsCovered,
    obligationsTotal: totalObligations,
    health,
    categories: budget.categories,
    obligations,
    debts,
    goals,
    retirement,
    globalFunds: params.globalFunds,
    alerts,
  };
}

export function buildBudgetAnalysis(params: {
  months: Array<{ year: number; month: number; id: string | number; name: string }>;
  incomesByMonth: Map<UUID, Income[]>;
  expensesByMonth: Map<UUID, Expense[]>;
  obligationsByMonth: Map<UUID, MonthlyObligation[]>;
  surplusTransfersByMonth: Map<UUID, MonthlySurplusTransfer[]>;
  retirementByMonth?: Map<UUID, RetirementSummary>;
  categories: CategoryWithItems[];
}): BudgetAnalysisSummary {
  const monthlyTrend = params.months
    .slice()
    .sort((a, b) => (a.year === b.year ? a.month - b.month : a.year - b.year))
    .map((month) => {
      const incomes = params.incomesByMonth.get(month.id) ?? [];
      const expenses = params.expensesByMonth.get(month.id) ?? [];
      const obligations = params.obligationsByMonth.get(month.id) ?? [];
      const summary = buildBudgetSummary({
        categories: params.categories,
        incomes,
        expenses,
        obligations,
        surplusTransfers: params.surplusTransfersByMonth.get(month.id) ?? [],
      });

      return {
        label: format(new Date(month.year, month.month - 1, 1), "MMM yy", { locale: es }),
        income: summary.totalIncome,
        spending: summary.totalSpent,
        savings: summary.totalSavings,
      };
    });

  const latestMonth = params.months[0];
  const latestExpenses = params.expensesByMonth.get(latestMonth?.id ?? "") ?? [];
  const latestIncomes = params.incomesByMonth.get(latestMonth?.id ?? "") ?? [];
  const latestObligations = params.obligationsByMonth.get(latestMonth?.id ?? "") ?? [];
  const latestSummary = buildBudgetSummary({
    categories: params.categories,
    incomes: latestIncomes,
    expenses: latestExpenses,
    obligations: latestObligations,
    surplusTransfers: params.surplusTransfersByMonth.get(latestMonth?.id ?? "") ?? [],
  });

  const categoryBreakdown = latestSummary.categories.map((category) => ({
    categoryName: category.categoryName,
    spentAmount: category.spentAmount + category.savingsAmount,
    budgetedAmount: category.budgetedAmount,
  }));

  const retirementTrend = params.months
    .slice()
    .sort((a, b) => (a.year === b.year ? a.month - b.month : a.year - b.year))
    .map((month) => ({
      label: format(new Date(month.year, month.month - 1, 1), "MMM yy", { locale: es }),
      confirmed: params.retirementByMonth?.get(month.id)?.monthlyConfirmed ?? 0,
      pending: params.retirementByMonth?.get(month.id)?.monthlyPending ?? 0,
    }));

  const totalIncome = latestSummary.totalIncome || 1;
  const fixedExpensePercentage =
    (sumAmounts(
      latestSummary.categories.flatMap((category) => category.items).filter((item) => item.type === "FIXED"),
      (item) => item.spentAmount || item.fixedAmount,
    ) /
      totalIncome) *
    100;
  const debtPercentage =
    (sumAmounts(
      latestSummary.categories.flatMap((category) => category.items).filter((item) => item.type === "INSTALLMENT"),
      (item) => item.spentAmount,
    ) /
      totalIncome) *
    100;
  const savingsPercentage = (latestSummary.totalSavings / totalIncome) * 100;

  return {
    monthlyTrend,
    categoryBreakdown,
    retirementTrend,
    fixedExpensePercentage,
    debtPercentage,
    savingsPercentage,
  };
}

export function createRetirementPendingMovement(params: {
  financialGoalId: string | number;
  incomeId: string | number;
  budgetMonthId: string | number;
  amount: number;
  movementDate: string;
  incomeDescription: string;
}) {
  return {
    financial_goal_id: params.financialGoalId,
    income_id: params.incomeId,
    budget_month_id: params.budgetMonthId,
    movement_type: "CONTRIBUTION" as const,
    status: "PENDING" as const,
    amount: Number(params.amount.toFixed(2)),
    description: `Aporte automatico de retiro generado desde ingreso: ${params.incomeDescription}`,
    movement_date: params.movementDate,
  };
}

export function getMonthsUntilTarget(targetDate: string | null) {
  if (!targetDate) return null;
  return differenceInCalendarMonths(new Date(targetDate), new Date());
}

export function getPriorityLabel(priority: Priority) {
  if (priority === "HIGH") return "Alta";
  if (priority === "MEDIUM") return "Media";
  return "Baja";
}
