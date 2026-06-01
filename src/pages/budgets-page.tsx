import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useDashboardSummary } from "@/hooks/use-budget-summary";
import {
  useBudgetMonths,
  useCreateBudgetMonth,
  useHydrateBudgetMonthAutomation,
  useMonthlyObligations,
  useUpdateMonthlyObligation,
} from "@/hooks/use-budget-months";
import { useCreateExpense } from "@/hooks/use-expenses";
import { useCloseBudgetMonth, useGlobalFunds, useMonthlySurplusTransfers } from "@/hooks/use-funds";
import type { BudgetMonthFormValues } from "@/types/forms";
import { getCurrentMonthParts } from "@/utils/budget";
import { formatCurrency, formatDate, formatMonthLabel } from "@/utils/format";
import { budgetMonthSchema } from "@/utils/schemas";

type ObligationDraft = Array<{
  id: string | number;
  categoryId: string | number;
  budgetItemId: string | number;
  name: string;
  amount: number;
  dueDate: string;
  status: string;
  categoryName: string;
  itemName: string;
  itemType: string;
  priority: string;
}>;

const EMPTY_MONTHS: Array<{ id: number | string; year: number; month: number; status: string }> = [];
const EMPTY_OBLIGATIONS: Array<{
  id: string;
  category_id: string;
  budget_item_id: string;
  amount: number;
  status: string;
  due_date: string;
  name: string;
  category: { name: string };
  budget_item: { name: string; type: string; priority: string };
}> = [];

export function BudgetsPage() {
  const { selectedBudgetMonthId, setSelectedBudgetMonthId } = useBudgetMonthContext();
  const { data: months = EMPTY_MONTHS } = useBudgetMonths();
  const { data: obligations = EMPTY_OBLIGATIONS } = useMonthlyObligations(selectedBudgetMonthId);
  const { data: summary } = useDashboardSummary(selectedBudgetMonthId);
  const { data: globalFunds = [] } = useGlobalFunds();
  const { data: monthTransfers = [] } = useMonthlySurplusTransfers(selectedBudgetMonthId);
  const createBudgetMonth = useCreateBudgetMonth();
  const hydrateMonth = useHydrateBudgetMonthAutomation();
  const closeBudgetMonth = useCloseBudgetMonth();
  const updateObligation = useUpdateMonthlyObligation();
  const createExpense = useCreateExpense();
  const [draftObligations, setDraftObligations] = useState<ObligationDraft>([]);
  const [surplusSelections, setSurplusSelections] = useState<Record<string, string>>({});
  const today = getCurrentMonthParts();

  const form = useForm<BudgetMonthFormValues>({
    resolver: zodResolver(budgetMonthSchema),
    defaultValues: {
      year: today.year,
      month: today.month,
      copyFromBudgetMonthId: selectedBudgetMonthId ? String(selectedBudgetMonthId) : undefined,
    },
  });

  useEffect(() => {
    setDraftObligations(
      obligations.map((obligation) => ({
        id: obligation.id,
        categoryId: obligation.category_id,
        budgetItemId: obligation.budget_item_id,
        name: obligation.name,
        amount: Number(obligation.amount),
        dueDate: obligation.due_date,
        status: obligation.status,
        categoryName: obligation.category.name,
        itemName: obligation.budget_item.name,
        itemType: obligation.budget_item.type,
        priority: obligation.budget_item.priority,
      })),
    );
  }, [obligations]);

  const fixedObligations = useMemo(
    () => draftObligations.filter((entry) => entry.itemType === "FIXED" || entry.itemType === "INSTALLMENT"),
    [draftObligations],
  );
  const allObligations = useMemo(
    () => draftObligations.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [draftObligations],
  );

  const totalPending = fixedObligations
    .filter((entry) => entry.status !== "paid")
    .reduce((acc, entry) => acc + Number(entry.amount || 0), 0);

  const totalFixed = fixedObligations.reduce((acc, entry) => acc + Number(entry.amount || 0), 0);
  const selectedMonth = months.find((month) => String(month.id) === String(selectedBudgetMonthId)) ?? null;
  const surplusItems =
    summary?.categories
      .flatMap((category) =>
        category.items
          .filter((item) => item.availableAmount !== 0)
          .map((item) => ({
            itemId: item.itemId,
            itemName: item.itemName,
            categoryId: item.categoryId,
            categoryName: item.categoryName,
            availableAmount: Number(item.availableAmount.toFixed(2)),
          })),
      ) ?? [];

  const saveObligation = async (obligationId: string | number) => {
    const obligation = draftObligations.find((entry) => entry.id === obligationId);
    if (!obligation || !selectedBudgetMonthId) {
      return;
    }

    await updateObligation.mutateAsync({
      id: obligation.id,
      budgetMonthId: selectedBudgetMonthId,
      amount: Number(obligation.amount),
      dueDate: obligation.dueDate,
    });
  };

  const handleCloseMonth = async () => {
    if (!selectedBudgetMonthId) return;

    await closeBudgetMonth.mutateAsync({
      budgetMonthId: selectedBudgetMonthId,
      transfers: surplusItems
        .filter((item) => surplusSelections[item.itemId])
        .map((item) => ({
          sourceCategoryId: item.categoryId,
          sourceBudgetItemId: item.itemId,
          targetGlobalFundId: surplusSelections[item.itemId],
          amount: item.availableAmount,
          notes: `Transferencia de cierre desde ${item.categoryName} / ${item.itemName}`,
        })),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Presupuestos y automatizaciones"
        description="Cada nuevo mes hereda la estructura del presupuesto, copia partidas recurrentes y materializa obligaciones fijas y cuotas activas."
      />

      <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Crear mes presupuestario</h3>
          <p className="mt-2 text-sm text-slate-500">
            Al crearlo se generan partidas del mes, gastos fijos y cuotas pendientes.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={form.handleSubmit((values) =>
              createBudgetMonth.mutate(
                {
                  year: Number(values.year),
                  month: Number(values.month),
                  copyFromBudgetMonthId: values.copyFromBudgetMonthId || undefined,
                },
                {
                  onSuccess: (created) => {
                    setSelectedBudgetMonthId(created.id);
                  },
                },
              ),
            )}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Ano</label>
                <input className="field" type="number" {...form.register("year")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Mes</label>
                <input className="field" type="number" min={1} max={12} {...form.register("month")} />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Copiar estructura desde</label>
              <select className="field" {...form.register("copyFromBudgetMonthId")}>
                <option value="">Usar estructura activa base</option>
                {months.map((month) => (
                  <option key={month.id} value={month.id}>
                    {formatMonthLabel(month.year, month.month)}
                  </option>
                ))}
              </select>
            </div>

            <button className="button-primary w-full" type="submit" disabled={createBudgetMonth.isPending}>
              {createBudgetMonth.isPending ? "Creando..." : "Crear presupuesto mensual"}
            </button>
          </form>
        </article>

        <article className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Meses existentes</h3>
              <p className="text-sm text-slate-500">Selecciona el periodo activo y rehidrata obligaciones si hace falta.</p>
            </div>
            {selectedBudgetMonthId ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  const current = months.find((entry) => String(entry.id) === String(selectedBudgetMonthId));
                  if (!current) return;
                  hydrateMonth.mutate({
                    budgetMonthId: current.id,
                    year: current.year,
                    month: current.month,
                  });
                }}
              >
                Rehidratar obligaciones
              </button>
            ) : null}
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {months.map((month) => {
              const active = String(month.id) === String(selectedBudgetMonthId);
              return (
                <button
                  key={month.id}
                  type="button"
                  onClick={() => setSelectedBudgetMonthId(month.id)}
                  className={[
                    "rounded-3xl border px-4 py-4 text-left transition",
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-800 hover:border-slate-300",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{formatMonthLabel(month.year, month.month)}</p>
                      <p className={active ? "text-slate-300" : "text-slate-500"}>{month.status}</p>
                    </div>
                    <StatusPill status={active ? "healthy" : "warning"}>{month.year}</StatusPill>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedBudgetMonthId ? (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Fijos y cuotas del mes</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{fixedObligations.length}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Pendiente por cubrir</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(totalPending)}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Montos fijos y cuotas</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(totalFixed)}</p>
              </div>
            </div>
          ) : null}
        </article>
      </section>

      {selectedBudgetMonthId ? (
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Obligaciones del mes</h3>
              <p className="mt-2 text-sm text-slate-500">
                Aqui puedes ver todas las obligaciones materializadas del periodo: fijas, cuotas y obligaciones asociadas.
              </p>
            </div>
            <StatusPill status="healthy">{allObligations.length} obligaciones</StatusPill>
          </div>

          <div className="mt-6 grid gap-4 xl:grid-cols-2">
            {allObligations.map((obligation) => (
              <article key={obligation.id} className="rounded-3xl border border-slate-100 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{obligation.name}</p>
                      <StatusPill
                        status={
                          obligation.status === "paid"
                            ? "healthy"
                            : obligation.priority === "HIGH"
                              ? "warning"
                              : "healthy"
                        }
                      >
                        {obligation.itemType}
                      </StatusPill>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {obligation.categoryName} - {obligation.itemName}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Estado: {obligation.status} - vence {formatDate(obligation.dueDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">Prioridad {obligation.priority}</p>
                    <p className="mt-1 font-semibold text-slate-900">{formatCurrency(obligation.amount)}</p>
                    {obligation.status !== "paid" ? (
                      <button
                        type="button"
                        className="button-secondary mt-3"
                        disabled={createExpense.isPending}
                        onClick={() =>
                          createExpense.mutate({
                            budget_month_id: selectedBudgetMonthId,
                            category_id: obligation.categoryId,
                            budget_item_id: obligation.budgetItemId,
                            obligation_id: obligation.id,
                            expense_date: new Date().toISOString().slice(0, 10),
                            amount: Number(obligation.amount),
                            description: `Pago directo ${obligation.name}`,
                          })
                        }
                      >
                        {createExpense.isPending ? "Pagando..." : "Pagar ahora"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {!allObligations.length ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              No hay obligaciones materializadas para este mes todavia. Puedes usar "Rehidratar obligaciones" si ya configuraste partidas recurrentes o cuotas.
            </div>
          ) : null}
        </section>
      ) : null}

      {selectedBudgetMonthId ? (
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Partidas fijas del mes</h3>
              <p className="mt-2 text-sm text-slate-500">
                Aqui puedes ajustar el monto mensual y la fecha de vencimiento de las partidas tipo FIXED e INSTALLMENT ya creadas para este mes.
              </p>
            </div>
            <StatusPill status="healthy">{fixedObligations.length} partidas</StatusPill>
          </div>

          <div className="mt-6 grid gap-4 xl:grid-cols-2">
            {fixedObligations.map((obligation) => (
              <article key={obligation.id} className="rounded-3xl border border-slate-100 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{obligation.name}</p>
                      <StatusPill
                        status={
                          obligation.status === "paid"
                            ? "healthy"
                            : obligation.priority === "HIGH"
                              ? "warning"
                              : "healthy"
                        }
                      >
                        {obligation.itemType}
                      </StatusPill>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {obligation.categoryName} - {obligation.itemName}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Estado: {obligation.status} - vence {formatDate(obligation.dueDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">Prioridad {obligation.priority}</p>
                    <p className="mt-1 font-semibold text-slate-900">{formatCurrency(obligation.amount)}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-[1fr_0.9fr_auto]">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Monto mensual</label>
                    <input
                      className="field"
                      type="number"
                      step="0.01"
                      value={obligation.amount}
                      onChange={(event) =>
                        setDraftObligations((current) =>
                          current.map((entry) =>
                            entry.id === obligation.id
                              ? { ...entry, amount: Number(event.target.value) }
                              : entry,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Fecha de vencimiento</label>
                    <input
                      className="field"
                      type="date"
                      value={obligation.dueDate}
                      onChange={(event) =>
                        setDraftObligations((current) =>
                          current.map((entry) =>
                            entry.id === obligation.id
                              ? { ...entry, dueDate: event.target.value }
                              : entry,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      className="button-secondary w-full"
                      onClick={() => void saveObligation(obligation.id)}
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {!fixedObligations.length ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              No hay partidas fijas materializadas para este mes todavia.
            </div>
          ) : null}
        </section>
      ) : null}

      {selectedBudgetMonthId ? (
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Cierre del mes</h3>
              <p className="mt-2 text-sm text-slate-500">
                Aqui ves el saldo final por partida. Si termino con sobrante, incluido Retiro, puedes depositarlo en cualquiera de las bolsas globales antes de cerrar el mes.
              </p>
            </div>
            <StatusPill status={selectedMonth?.status === "closed" ? "healthy" : "warning"}>
              {selectedMonth?.status === "closed" ? "Mes cerrado" : "Mes abierto"}
            </StatusPill>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {globalFunds.length ? (
              globalFunds.map((fund) => (
                <div key={fund.id} className="rounded-3xl border border-slate-100 p-4">
                  <p className="text-sm text-slate-500">{fund.name}</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(Number(fund.current_amount))}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500 lg:col-span-3">
                Todavia no hay bolsas globales disponibles.
              </div>
            )}
          </div>

          {monthTransfers.length ? (
            <div className="mt-6 rounded-3xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
              Este mes ya tiene transferencias de cierre registradas.
            </div>
          ) : null}

          <div className="mt-6 space-y-4">
            {surplusItems.length ? (
              surplusItems.map((item) => (
                <div key={item.itemId} className="rounded-3xl border border-slate-100 p-4">
                  <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr_0.8fr] lg:items-end">
                    <div>
                      <p className="font-semibold text-slate-900">{item.itemName}</p>
                      <p className="text-sm text-slate-500">{item.categoryName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Saldo final</p>
                      <p
                        className={[
                          "mt-1 text-xl font-semibold",
                          item.availableAmount < 0 ? "text-rose-600" : "text-slate-900",
                        ].join(" ")}
                      >
                        {formatCurrency(item.availableAmount)}
                      </p>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Depositar en bolsa</label>
                      <select
                        className="field"
                        disabled={
                          selectedMonth?.status === "closed" ||
                          monthTransfers.length > 0 ||
                          item.availableAmount <= 0
                        }
                        value={surplusSelections[item.itemId] ?? ""}
                        onChange={(event) =>
                          setSurplusSelections((current) => ({
                            ...current,
                            [item.itemId]: event.target.value,
                          }))
                        }
                      >
                        <option value="">No transferir</option>
                        {globalFunds.map((fund) => (
                          <option key={fund.id} value={fund.id}>
                            {fund.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
                No hay sobrantes disponibles para transferir en este mes.
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              className="button-primary"
              disabled={selectedMonth?.status === "closed" || closeBudgetMonth.isPending}
              onClick={() => void handleCloseMonth()}
            >
              {closeBudgetMonth.isPending ? "Cerrando..." : "Cerrar mes"}
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
