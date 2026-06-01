import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useMonthlyObligations } from "@/hooks/use-budget-months";
import { useDashboardSummary } from "@/hooks/use-budget-summary";
import { useCategories } from "@/hooks/use-categories";
import { useCreateExpense, useExpenses, useRemoveExpense } from "@/hooks/use-expenses";
import type { ExpenseFormValues } from "@/types/forms";
import { expenseSchema } from "@/utils/schemas";
import { formatCurrency, formatDate } from "@/utils/format";

const EMPTY_OBLIGATIONS: Array<any> = [];
const EMPTY_CATEGORIES: Array<any> = [];

export function ExpensesPage() {
  const { selectedBudgetMonthId } = useBudgetMonthContext();
  const { data: categories = EMPTY_CATEGORIES } = useCategories();
  const { data: obligations = EMPTY_OBLIGATIONS } = useMonthlyObligations(selectedBudgetMonthId);
  const { data: expenses = [] } = useExpenses(selectedBudgetMonthId);
  const { data: summary } = useDashboardSummary(selectedBudgetMonthId);
  const createExpense = useCreateExpense();
  const removeExpense = useRemoveExpense();

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      budgetMonthId: selectedBudgetMonthId ? String(selectedBudgetMonthId) : "",
      categoryId: "",
      budgetItemId: "",
      obligationId: "",
      expenseDate: new Date().toISOString().slice(0, 10),
      amount: 0,
      description: "",
    },
  });

  useEffect(() => {
    if (selectedBudgetMonthId) {
      form.setValue("budgetMonthId", String(selectedBudgetMonthId));
    }
  }, [form, selectedBudgetMonthId]);

  const categoryOptions = useMemo(
    () => categories.map((category) => ({ id: category.id, name: category.name })),
    [categories],
  );

  const selectedCategoryId = form.watch("categoryId");
  const selectedItemId = form.watch("budgetItemId");
  const selectedCategory = categories.find((category) => String(category.id) === String(selectedCategoryId));
  const itemOptions = (selectedCategory?.budget_items ?? []).filter((item: any) => item.is_active);
  const obligationOptions = obligations.filter(
    (obligation) => String(obligation.budget_item_id) === String(selectedItemId) && obligation.status !== "paid",
  );
  const itemSummaryMap = new Map(
    summary?.categories.flatMap((category) => category.items).map((item) => [item.itemId, item]) ?? [],
  );
  const allItems = categories.flatMap((category) => category.budget_items ?? []);

  if (!selectedBudgetMonthId) {
    return (
      <EmptyState
        title="Necesitas un mes activo"
        description="Primero crea o selecciona un presupuesto mensual para registrar movimientos."
        actionLabel="Ir a presupuestos"
        actionTo="/presupuestos"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Movimientos y obligaciones"
        description="Registra gastos, aportes a ahorro y pagos de cuotas. Si el movimiento cubre una obligacion, el sistema la marca como pagada y actualiza deuda o meta."
      />

      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Nuevo movimiento</h3>
          <form
            className="mt-5 space-y-4"
            onSubmit={form.handleSubmit(async (values) => {
              await createExpense.mutateAsync({
                budget_month_id: values.budgetMonthId,
                category_id: values.categoryId,
                budget_item_id: values.budgetItemId,
                obligation_id: values.obligationId || undefined,
                expense_date: values.expenseDate,
                amount: Number(values.amount),
                description: values.description,
              });

              form.reset({
                budgetMonthId: String(selectedBudgetMonthId),
                categoryId: "",
                budgetItemId: "",
                obligationId: "",
                expenseDate: new Date().toISOString().slice(0, 10),
                amount: 0,
                description: "",
              });
            })}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fecha</label>
              <input className="field" type="date" {...form.register("expenseDate")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Categoria</label>
              <select
                className="field"
                {...form.register("categoryId", {
                  onChange: () => {
                    form.setValue("budgetItemId", "");
                    form.setValue("obligationId", "");
                  },
                })}
              >
                <option value="">Selecciona una categoria</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Partida</label>
              <select
                className="field"
                {...form.register("budgetItemId", {
                  onChange: () => form.setValue("obligationId", ""),
                })}
              >
                <option value="">Selecciona una partida</option>
                {itemOptions.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.name} - {item.type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Obligacion asociada</label>
              <select className="field" {...form.register("obligationId")}>
                <option value="">Sin obligacion puntual</option>
                {obligationOptions.map((obligation) => (
                  <option key={obligation.id} value={obligation.id}>
                    {obligation.name} - {formatCurrency(Number(obligation.amount))}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Monto</label>
              <input className="field" type="number" step="0.01" {...form.register("amount")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Descripcion</label>
              <input className="field" type="text" {...form.register("description")} />
            </div>
            <button className="button-primary w-full" type="submit" disabled={createExpense.isPending}>
              {createExpense.isPending ? "Guardando..." : "Registrar movimiento"}
            </button>
          </form>
        </article>

        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Historial del mes</h3>
          <div className="mt-5 space-y-3">
            {expenses.map((expense) => {
              const category = categories.find((entry) => String(entry.id) === String(expense.category_id));
              const item = allItems.find((entry: any) => String(entry.id) === String(expense.budget_item_id));
              const itemSummary = itemSummaryMap.get(expense.budget_item_id);

              return (
                <div key={expense.id} className="rounded-3xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{expense.description}</p>
                      <p className="text-sm text-slate-500">
                        {category?.name} / {item?.name} - {formatDate(expense.expense_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {itemSummary ? (
                        <StatusPill status={itemSummary.status}>
                          {itemSummary.type === "SAVINGS" ? "Aporte" : itemSummary.status === "over" ? "Excedido" : "Ok"}
                        </StatusPill>
                      ) : null}
                      <strong className="text-slate-900">{formatCurrency(Number(expense.amount))}</strong>
                      <button
                        type="button"
                        className="text-sm font-medium text-rose-600"
                        onClick={() => removeExpense.mutate(expense.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
}
