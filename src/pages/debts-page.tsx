import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useBudgetMonth, useMonthlyObligations } from "@/hooks/use-budget-months";
import { PageHeader } from "@/components/page-header";
import { ProgressBar } from "@/components/progress-bar";
import { useCategories } from "@/hooks/use-categories";
import { useCreateDebt, useDebts } from "@/hooks/use-debts";
import { useCreateExpense } from "@/hooks/use-expenses";
import type { DebtFormValues } from "@/types/forms";
import { debtSchema } from "@/utils/schemas";
import { formatCurrency, formatDate } from "@/utils/format";

export function DebtsPage() {
  const { selectedBudgetMonthId } = useBudgetMonthContext();
  const { data: selectedBudgetMonth } = useBudgetMonth(selectedBudgetMonthId);
  const { data: obligations = [] } = useMonthlyObligations(selectedBudgetMonthId);
  const { data: debts = [] } = useDebts();
  const { data: categories = [] } = useCategories();
  const createDebt = useCreateDebt();
  const createExpense = useCreateExpense();

  const form = useForm<DebtFormValues>({
    resolver: zodResolver(debtSchema),
    defaultValues: {
      name: "",
      totalAmount: 0,
      monthlyPayment: 0,
      remainingBalance: 0,
      totalInstallments: 0,
      remainingInstallments: 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "",
      dueDay: 1,
      categoryId: "",
      budgetItemId: "",
    },
  });

  const categoryId = form.watch("categoryId");
  const itemOptions =
    categories.find((category) => String(category.id) === String(categoryId))?.budget_items.filter((item: any) => item.type === "INSTALLMENT") ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deudas y cuotas"
        description="Controla cuotas activas, saldo pendiente y progreso de pago. Cada deuda genera una obligacion mensual automatica y puedes pagarla desde aqui."
      />

      <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Nueva deuda</h3>
          <form
            className="mt-5 space-y-4"
            onSubmit={form.handleSubmit(async (values) => {
              await createDebt.mutateAsync({
                name: values.name,
                total_amount: Number(values.totalAmount),
                monthly_payment: Number(values.monthlyPayment),
                remaining_balance: Number(values.remainingBalance),
                total_installments: Number(values.totalInstallments),
                remaining_installments: Number(values.remainingInstallments),
                start_date: values.startDate,
                end_date: values.endDate || undefined,
                due_day: Number(values.dueDay),
                category_id: values.categoryId,
                budget_item_id: values.budgetItemId,
                budget_month_id: selectedBudgetMonthId ? String(selectedBudgetMonthId) : undefined,
                budget_month_year: selectedBudgetMonth?.year,
                budget_month_month: selectedBudgetMonth?.month,
              });
              form.reset();
            })}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Nombre</label>
              <input className="field" {...form.register("name")} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Monto total</label>
                <input className="field" type="number" step="0.01" {...form.register("totalAmount")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Cuota mensual</label>
                <input className="field" type="number" step="0.01" {...form.register("monthlyPayment")} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Saldo pendiente</label>
                <input className="field" type="number" step="0.01" {...form.register("remainingBalance")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Dia de pago</label>
                <input className="field" type="number" min={1} max={31} {...form.register("dueDay")} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Cuotas totales</label>
                <input className="field" type="number" {...form.register("totalInstallments")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Cuotas restantes</label>
                <input className="field" type="number" {...form.register("remainingInstallments")} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Categoria</label>
                <select className="field" {...form.register("categoryId")}>
                  <option value="">Selecciona una categoria</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Partida installment</label>
                <select className="field" {...form.register("budgetItemId")}>
                  <option value="">Selecciona una partida</option>
                  {itemOptions.map((item: any) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button className="button-primary w-full" type="submit" disabled={createDebt.isPending}>
              {createDebt.isPending ? "Guardando..." : "Crear deuda"}
            </button>
          </form>
        </article>

        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Panel de deudas</h3>
          <div className="mt-5 space-y-4">
            {debts.map((debt) => {
              const progress = debt.total_amount
                ? ((Number(debt.total_amount) - Number(debt.remaining_balance)) / Number(debt.total_amount)) * 100
                : 0;
              const monthObligation = obligations.find(
                (obligation) => obligation.debt_id === debt.id && obligation.status !== "paid",
              );

              return (
                <div key={debt.id} className="rounded-3xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{debt.name}</p>
                      <p className="text-sm text-slate-500">
                        {debt.budget_item.name} - {debt.remaining_installments} cuotas restantes
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">{formatCurrency(Number(debt.remaining_balance))}</p>
                      <p className="text-sm text-slate-500">saldo pendiente</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <ProgressBar value={progress} tone={progress >= 70 ? "healthy" : "warning"} />
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-3">
                    <p>
                      Cuota: <strong>{formatCurrency(Number(debt.monthly_payment))}</strong>
                    </p>
                    <p>
                      Vence dia: <strong>{debt.due_day}</strong>
                    </p>
                    <p>
                      Pagado: <strong>{progress.toFixed(0)}%</strong>
                    </p>
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    {monthObligation ? (
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className="font-medium text-slate-900">Obligacion asociada del mes</p>
                          <p>
                            {monthObligation.name} - vence {formatDate(monthObligation.due_date)} -{" "}
                            {formatCurrency(Number(monthObligation.amount))}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="button-primary"
                          disabled={createExpense.isPending || !selectedBudgetMonthId}
                          onClick={() =>
                            createExpense.mutate({
                              budget_month_id: monthObligation.budget_month_id,
                              category_id: monthObligation.category_id,
                              budget_item_id: monthObligation.budget_item_id,
                              obligation_id: monthObligation.id,
                              expense_date: new Date().toISOString().slice(0, 10),
                              amount: Number(monthObligation.amount),
                              description: `Pago cuota ${debt.name}`,
                            })
                          }
                        >
                          {createExpense.isPending ? "Pagando..." : "Pagar cuota"}
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-slate-900">Sin obligacion asociada visible</p>
                        <p>Rehidrata obligaciones del mes activo para generar la cuota pendiente de esta deuda.</p>
                      </div>
                    )}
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
