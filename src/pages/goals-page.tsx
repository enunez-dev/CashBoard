import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/page-header";
import { ProgressBar } from "@/components/progress-bar";
import { useCategories } from "@/hooks/use-categories";
import { useCreateGoal, useFinancialGoals } from "@/hooks/use-goals";
import { GOAL_TYPE_OPTIONS } from "@/utils/constants";
import { formatCurrency } from "@/utils/format";
import { goalSchema } from "@/utils/schemas";

export function GoalsPage() {
  const { data: goals = [] } = useFinancialGoals();
  const { data: categories = [] } = useCategories();
  const createGoal = useCreateGoal();

  const savingsItems = categories.flatMap((category) =>
    category.budget_items.filter((item: any) => item.type === "SAVINGS"),
  );

  const form = useForm({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: "",
      goalType: "SAVINGS",
      targetAmount: null,
      currentAmount: 0,
      targetDate: "",
      budgetItemId: "",
      categoryId: "",
      isOpenEnded: false,
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Metas financieras"
        description="Define objetivos de ahorro e inversion para tus bolsas y metas personales."
      />

      <section className="grid gap-6 xl:grid-cols-[0.72fr_1.28fr]">
        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Nueva meta</h3>
          <form
            className="mt-5 space-y-4"
            onSubmit={form.handleSubmit(async (values) => {
              await createGoal.mutateAsync({
                name: values.name,
                goal_type: values.goalType,
                target_amount: values.targetAmount ?? null,
                current_amount: Number(values.currentAmount),
                target_date: values.targetDate || undefined,
                budget_item_id: values.budgetItemId || null,
                category_id: values.categoryId || null,
                is_open_ended: Boolean(values.isOpenEnded),
                is_system_goal: false,
              });
              form.reset();
            })}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Nombre</label>
              <input className="field" {...form.register("name")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Tipo de meta</label>
              <select className="field" {...form.register("goalType")}>
                {GOAL_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Objetivo</label>
                <input className="field" type="number" step="0.01" {...form.register("targetAmount")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Monto actual</label>
                <input className="field" type="number" step="0.01" {...form.register("currentAmount")} />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fecha objetivo</label>
              <input className="field" type="date" {...form.register("targetDate")} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Partida asociada</label>
              <select className="field" {...form.register("budgetItemId")}>
                <option value="">Selecciona una partida de ahorro</option>
                {savingsItems.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <button className="button-primary w-full" type="submit" disabled={createGoal.isPending}>
              {createGoal.isPending ? "Guardando..." : "Crear meta"}
            </button>
          </form>
        </article>

        <article className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900">Objetivos activos</h3>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {goals.filter((goal) => !goal.is_system_goal).map((goal) => {
              const progress = goal.target_amount
                ? (Number(goal.current_amount) / Number(goal.target_amount)) * 100
                : 0;

              return (
                <div key={goal.id} className="rounded-3xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{goal.name}</p>
                      <p className="text-sm text-slate-500">
                        {goal.budget_item?.name ?? goal.category?.name ?? "Meta"}
                      </p>
                    </div>
                    <strong className="text-slate-900">
                      {goal.target_amount ? `${progress.toFixed(0)}%` : "Abierta"}
                    </strong>
                  </div>
                  {goal.target_amount ? (
                    <div className="mt-4">
                      <ProgressBar value={progress} tone={progress >= 70 ? "healthy" : "warning"} />
                    </div>
                  ) : null}
                  <div className="mt-3 grid gap-2 text-sm text-slate-600">
                    <p>
                      Actual: <strong>{formatCurrency(Number(goal.current_amount))}</strong>
                    </p>
                    <p>
                      Meta:{" "}
                      <strong>
                        {goal.target_amount ? formatCurrency(Number(goal.target_amount)) : "Sin monto final"}
                      </strong>
                    </p>
                    <p>
                      Fecha: <strong>{goal.target_date || "Sin fecha"}</strong>
                    </p>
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
