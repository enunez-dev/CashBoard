import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useCreateIncome, useIncomes, useRemoveIncome } from "@/hooks/use-incomes";
import type { IncomeFormValues } from "@/types/forms";
import { formatCurrency, formatDate } from "@/utils/format";
import { incomeSchema } from "@/utils/schemas";

export function IncomesPage() {
  const { selectedBudgetMonthId } = useBudgetMonthContext();
  const { data: incomes = [] } = useIncomes(selectedBudgetMonthId);
  const createIncome = useCreateIncome();
  const removeIncome = useRemoveIncome();

  const form = useForm<IncomeFormValues>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      budgetMonthId: selectedBudgetMonthId ? String(selectedBudgetMonthId) : "",
      incomeDate: new Date().toISOString().slice(0, 10),
      amount: 0,
      description: "",
      source: "",
    },
  });

  useEffect(() => {
    if (selectedBudgetMonthId) {
      form.setValue("budgetMonthId", String(selectedBudgetMonthId));
    }
  }, [form, selectedBudgetMonthId]);

  const watchedAmount = Number(form.watch("amount") || 0);

  if (!selectedBudgetMonthId) {
    return (
      <EmptyState
        title="Necesitas un mes activo"
        description="Primero crea o selecciona un presupuesto mensual para asociar los ingresos."
        actionLabel="Ir a presupuestos"
        actionTo="/presupuestos"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ingresos del mes"
        description="Cada ingreso se distribuye automáticamente en 50% gastos fijos, 15% ahorro corto plazo, 15% inversión, 15% gustos y 5% retiro."
      />

      <section className="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Registrar ingreso</h3>
          <form
            className="mt-5 space-y-4"
            onSubmit={form.handleSubmit(async (values) => {
              await createIncome.mutateAsync({
                budget_month_id: values.budgetMonthId,
                income_date: values.incomeDate,
                amount: Number(values.amount),
                description: values.description,
                source: values.source,
              });
              form.reset({
                budgetMonthId: String(selectedBudgetMonthId),
                incomeDate: new Date().toISOString().slice(0, 10),
                amount: 0,
                description: "",
                source: "",
              });
            })}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fecha</label>
              <input className="field" type="date" {...form.register("incomeDate")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Monto</label>
              <input className="field" type="number" step="0.01" {...form.register("amount")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Descripcion</label>
              <input className="field" type="text" {...form.register("description")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fuente</label>
              <input className="field" type="text" {...form.register("source")} />
            </div>
            <button className="button-primary w-full" type="submit" disabled={createIncome.isPending}>
              {createIncome.isPending ? "Guardando..." : "Registrar ingreso"}
            </button>
          </form>
        </article>

        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Distribucion automatica del nuevo ingreso</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-3xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Gastos fijos</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(watchedAmount * 0.5)}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Ahorro corto plazo</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(watchedAmount * 0.15)}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Inversión</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(watchedAmount * 0.15)}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Gustos</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(watchedAmount * 0.15)}</p>
            </div>
            <div className="rounded-3xl bg-amber-50 p-4">
              <p className="text-sm text-amber-700">Retiro</p>
              <p className="mt-2 text-2xl font-semibold text-amber-900">{formatCurrency(watchedAmount * 0.05)}</p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-3">Fecha</th>
                  <th className="pb-3">Fuente</th>
                  <th className="pb-3">Descripcion</th>
                  <th className="pb-3">Monto</th>
                  <th className="pb-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incomes.map((income) => (
                  <tr key={income.id}>
                    <td className="py-3">{formatDate(income.income_date)}</td>
                    <td className="py-3">{income.source}</td>
                    <td className="py-3 text-slate-600">{income.description}</td>
                    <td className="py-3 font-semibold">{formatCurrency(Number(income.amount))}</td>
                    <td className="py-3 text-right">
                      <button type="button" className="text-sm font-medium text-rose-600" onClick={() => removeIncome.mutate(income.id)}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  );
}
