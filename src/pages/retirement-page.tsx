import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useCancelGoalMovement, useConfirmGoalMovement, useRetirementGoal } from "@/hooks/use-goals";
import { formatCurrency, formatDate } from "@/utils/format";

export function RetirementPage() {
  const { selectedBudgetMonthId } = useBudgetMonthContext();
  const { data: retirement, isLoading } = useRetirementGoal(selectedBudgetMonthId);
  const confirmMovement = useConfirmGoalMovement();
  const cancelMovement = useCancelGoalMovement();

  if (isLoading || !retirement) {
    return <section className="card p-8 text-sm text-slate-500">Cargando retiro de vejez...</section>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retiro de vejez"
        description="Meta abierta de largo plazo. Aqui ves aportes acumulados para retiro, pendientes por confirmar y su tendencia mensual."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="card p-5">
          <p className="text-sm text-slate-500">Total confirmado</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{formatCurrency(retirement.totalConfirmed)}</h3>
        </article>
        <article className="card p-5">
          <p className="text-sm text-slate-500">Total pendiente</p>
          <h3 className="mt-3 text-3xl font-semibold text-amber-700">{formatCurrency(retirement.totalPending)}</h3>
        </article>
        <article className="card p-5">
          <p className="text-sm text-slate-500">Acumulado visual</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{formatCurrency(retirement.totalAccumulatedVisual)}</h3>
        </article>
        <article className="card p-5">
          <p className="text-sm text-slate-500">Promedio mensual</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{formatCurrency(retirement.averageMonthlyContribution)}</h3>
        </article>
      </section>

      <section className="card p-6">
        <div className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Meta abierta de largo plazo</p>
          <h3 className="text-2xl font-semibold text-slate-900">Aportes acumulados para retiro</h3>
          <p className="text-sm text-slate-600">
            El total real acumulado cuenta solo movimientos confirmados. Los pendientes se muestran aparte hasta que los valides manualmente.
          </p>
        </div>

        <div className="mt-6 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={retirement.monthlyTrend}>
              <XAxis dataKey="label" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip formatter={(value: number) => formatCurrency(Number(value))} />
              <Bar dataKey="confirmed" fill="#0f766e" radius={[10, 10, 0, 0]} />
              <Bar dataKey="pending" fill="#f59e0b" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Historial de aportes</h3>
            <p className="text-sm text-slate-500">Pendientes, confirmados y cancelados.</p>
          </div>
          <StatusPill status={retirement.pendingCount > 0 ? "warning" : "healthy"}>
            {retirement.pendingCount} pendientes
          </StatusPill>
        </div>

        <div className="mt-5 space-y-3">
          {retirement.movements.map((movement) => (
            <div key={movement.id} className="rounded-3xl border border-slate-100 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{movement.incomeDescription ?? "Aporte de retiro"}</p>
                  <p className="text-sm text-slate-500">{movement.description}</p>
                  <p className="mt-1 text-sm text-slate-500">{formatDate(movement.movementDate)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill
                    status={
                      movement.status === "CONFIRMED"
                        ? "healthy"
                        : movement.status === "PENDING"
                          ? "warning"
                          : "over"
                    }
                  >
                    {movement.status}
                  </StatusPill>
                  <strong className="text-slate-900">{formatCurrency(movement.amount)}</strong>
                </div>
              </div>

              {movement.status === "PENDING" ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="button-primary"
                    onClick={() => confirmMovement.mutate(movement.id)}
                  >
                    Confirmar aporte
                  </button>
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => cancelMovement.mutate(movement.id)}
                  >
                    Cancelar aporte
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
