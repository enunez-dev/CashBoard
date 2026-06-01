import { AlertTriangle, BadgeDollarSign, ShieldCheck, WalletCards } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ProgressBar } from "@/components/progress-bar";
import { StatusPill } from "@/components/status-pill";
import { SummaryCard } from "@/components/summary-card";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useDashboardSummary } from "@/hooks/use-budget-summary";
import { formatCurrency, formatDate } from "@/utils/format";

function healthTone(level: string) {
  if (level === "excellent") return "healthy" as const;
  if (level === "good") return "healthy" as const;
  if (level === "risk") return "warning" as const;
  return "over" as const;
}

function healthLabel(level: string) {
  if (level === "excellent") return "Excelente";
  if (level === "good") return "Buena";
  if (level === "risk") return "Riesgo";
  return "Critica";
}

export function DashboardPage() {
  const { selectedBudgetMonthId } = useBudgetMonthContext();
  const { data: summary, isLoading } = useDashboardSummary(selectedBudgetMonthId);

  if (!selectedBudgetMonthId) {
    return (
      <EmptyState
        title="Crea o selecciona un presupuesto mensual"
        description="El dashboard premium se activa cuando eliges un mes y entonces consolida obligaciones, deuda, ahorro y dinero libre."
        actionLabel="Ir a presupuestos"
        actionTo="/presupuestos"
      />
    );
  }

  if (isLoading || !summary) {
    return <section className="card p-8 text-sm text-slate-500">Cargando dashboard financiero...</section>;
  }

  const obligationCoverage = summary.obligationsTotal
    ? (summary.obligationsCovered / summary.obligationsTotal) * 100
    : 100;
  const globalFundsTotal = summary.globalFunds.reduce((acc, fund) => acc + Number(fund.current_amount), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dashboard premium · ${summary.monthLabel}`}
        description="Vista ejecutiva del mes con flujo de caja, salud financiera, deudas activas, ahorro y alertas inteligentes."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Ingresos" value={summary.totalIncome} kind="income" tone="#ccfbf1" />
        <SummaryCard title="Gasto total" value={summary.totalSpending} kind="spent" tone="#fed7aa" />
        <SummaryCard title="Ahorro del mes" value={summary.totalSavings} kind="budget" tone="#bfdbfe" />
        <SummaryCard title="Dinero libre" value={summary.freeCash} kind="available" tone="#ede9fe" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="card overflow-hidden p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Salud financiera</p>
              <div className="mt-3 flex items-center gap-3">
                <StatusPill status={healthTone(summary.health.level)}>
                  {healthLabel(summary.health.level)}
                </StatusPill>
                <span className="text-sm text-slate-500">Score {summary.health.score.toFixed(0)}/100</span>
              </div>
              <h3 className="mt-4 max-w-xl text-2xl font-semibold text-slate-900">
                {summary.health.message}
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-3xl bg-slate-950 p-4 text-white">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Ahorro</p>
                <p className="mt-2 text-3xl font-semibold">{summary.savingsRate.toFixed(1)}%</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Obligaciones cubiertas</p>
                <p className="mt-2 text-3xl font-semibold text-slate-900">{obligationCoverage.toFixed(0)}%</p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <div className="rounded-3xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-slate-600">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-sm">Fijos</span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-slate-900">{summary.health.fixedCostRatio.toFixed(0)}%</p>
              <p className="mt-1 text-sm text-slate-500">del ingreso</p>
            </div>
            <div className="rounded-3xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-slate-600">
                <BadgeDollarSign className="h-4 w-4" />
                <span className="text-sm">Deuda</span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-slate-900">{summary.health.debtRatio.toFixed(0)}%</p>
              <p className="mt-1 text-sm text-slate-500">presion mensual</p>
            </div>
            <div className="rounded-3xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-slate-600">
                <WalletCards className="h-4 w-4" />
                <span className="text-sm">Variables</span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-slate-900">{formatCurrency(summary.variableSpending)}</p>
              <p className="mt-1 text-sm text-slate-500">gasto flexible</p>
            </div>
            <div className="rounded-3xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-slate-600">
                <WalletCards className="h-4 w-4" />
                <span className="text-sm">Bolsas globales</span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-slate-900">{formatCurrency(globalFundsTotal)}</p>
              <p className="mt-1 text-sm text-slate-500">saldo acumulado</p>
            </div>
          </div>
        </article>

        <article className="card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Alertas inteligentes</h3>
              <p className="text-sm text-slate-500">Recomendaciones y fricciones del mes.</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {summary.alerts.length ? (
              summary.alerts.slice(0, 6).map((alert) => (
                <div key={alert} className="rounded-3xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  {alert}
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                Sin alertas criticas por ahora.
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Bolsas globales</h3>
            <p className="text-sm text-slate-500">Fondos acumulativos que se alimentan con sobrantes al cierre de cada mes.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {summary.globalFunds.length ? (
            summary.globalFunds.map((fund) => (
              <div key={fund.id} className="rounded-3xl border border-slate-100 p-4">
                <p className="text-sm text-slate-500">{fund.name}</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(Number(fund.current_amount))}</p>
              </div>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500 md:col-span-4">
              Todavia no hay bolsas globales disponibles.
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <article className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Distribucion del ingreso</h3>
              <p className="text-sm text-slate-500">Presupuesto base 50 / 15 / 15 / 15 / 5.</p>
            </div>
          </div>
          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={summary.categories} dataKey="budgetedAmount" nameKey="categoryName" innerRadius={64} outerRadius={102} paddingAngle={3}>
                    {summary.categories.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.categoryColor} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4">
              {summary.categories.map((category) => (
                <div key={category.categoryId} className="rounded-3xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.categoryColor }} />
                        <p className="font-semibold text-slate-900">{category.categoryName}</p>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {category.percentage}% · {formatCurrency(category.budgetedAmount)}
                      </p>
                    </div>
                    <StatusPill status={category.status}>{category.consumedPercentage.toFixed(0)}%</StatusPill>
                  </div>
                  <div className="mt-4">
                    <ProgressBar value={category.consumedPercentage} tone={category.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Obligaciones mensuales</h3>
              <p className="text-sm text-slate-500">Fijos, cuotas y pagos proximos del periodo.</p>
            </div>
            <StatusPill status={obligationCoverage >= 90 ? "healthy" : obligationCoverage >= 70 ? "warning" : "over"}>
              {obligationCoverage.toFixed(0)}% cubierto
            </StatusPill>
          </div>
          <div className="space-y-3">
            {summary.obligations.slice(0, 8).map((obligation) => (
              <div key={obligation.id} className="rounded-3xl border border-slate-100 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{obligation.name}</p>
                    <p className="text-sm text-slate-500">
                      {obligation.categoryName} · vence {formatDate(obligation.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusPill status={obligation.isCovered ? "healthy" : obligation.priority === "HIGH" ? "over" : "warning"}>
                      {obligation.isCovered ? "Cubierta" : "Pendiente"}
                    </StatusPill>
                    <strong className="text-slate-900">{formatCurrency(obligation.amount)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
