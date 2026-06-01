import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { useBudgetAnalysis } from "@/hooks/use-budget-summary";
import { formatCurrency } from "@/utils/format";

export function AnalyticsPage() {
  const { data: analysis, isLoading } = useBudgetAnalysis();

  if (isLoading || !analysis) {
    return <section className="card p-8 text-sm text-slate-500">Cargando analitica financiera...</section>;
  }

  if (!analysis.monthlyTrend.length) {
    return (
      <EmptyState
        title="Sin datos suficientes"
        description="Registra algunos meses con ingresos y movimientos para activar reportes y tendencias."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analítica y reportes"
        description="Evolucion mensual, peso de gastos fijos, ahorro real y tendencia del flujo para tomar decisiones mas rapidas."
      />

      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5">
          <p className="text-sm text-slate-500">Gastos fijos</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{analysis.fixedExpensePercentage.toFixed(1)}%</h3>
          <p className="mt-2 text-sm text-slate-500">del ingreso del ultimo mes</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-slate-500">Deuda</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{analysis.debtPercentage.toFixed(1)}%</h3>
          <p className="mt-2 text-sm text-slate-500">del ingreso del ultimo mes</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-slate-500">Ahorro</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{analysis.savingsPercentage.toFixed(1)}%</h3>
          <p className="mt-2 text-sm text-slate-500">del ingreso del ultimo mes</p>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Evolucion mensual</h3>
          <div className="mt-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysis.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip formatter={(value: number) => formatCurrency(Number(value))} />
                <Line type="monotone" dataKey="income" stroke="#0f766e" strokeWidth={3} />
                <Line type="monotone" dataKey="spending" stroke="#1d4ed8" strokeWidth={3} />
                <Line type="monotone" dataKey="savings" stroke="#ea580c" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Gasto por categoria</h3>
          <div className="mt-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="categoryName" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip formatter={(value: number) => formatCurrency(Number(value))} />
                <Bar dataKey="spentAmount" fill="#0f766e" radius={[10, 10, 0, 0]} />
                <Bar dataKey="budgetedAmount" fill="#cbd5e1" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>
    </div>
  );
}
