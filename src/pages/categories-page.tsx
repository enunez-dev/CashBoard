import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { useCategories, useRemoveBudgetItem, useSaveCategories, useUpsertBudgetItem } from "@/hooks/use-categories";
import type { CategoryFormValues } from "@/types/forms";
import { CATEGORY_TYPE_OPTIONS, ITEM_TYPE_OPTIONS, PRIORITY_OPTIONS } from "@/utils/constants";
import { slugify } from "@/utils/format";
import { budgetItemSchema, categoriesSchema } from "@/utils/schemas";

const EMPTY_CATEGORIES: Array<any> = [];

export function CategoriesPage() {
  const { data: categories = EMPTY_CATEGORIES } = useCategories();
  const saveCategories = useSaveCategories();
  const upsertBudgetItem = useUpsertBudgetItem();
  const removeBudgetItem = useRemoveBudgetItem();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [editingItemId, setEditingItemId] = useState<string>("");

  const categoriesForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoriesSchema),
    defaultValues: { categories: [] },
  });
  const { fields, append, replace } = useFieldArray({
    control: categoriesForm.control,
    name: "categories",
  });

  useEffect(() => {
    replace(
      categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        percentage: Number(category.percentage),
        type: category.type,
        color: category.color,
        sortOrder: category.sort_order,
      })),
    );

    if (!selectedCategoryId && categories[0]?.id) {
      setSelectedCategoryId(String(categories[0].id));
    }
  }, [categories, replace, selectedCategoryId]);

  const itemForm = useForm({
    resolver: zodResolver(budgetItemSchema),
    defaultValues: {
      categoryId: "",
      name: "",
      slug: "",
      type: "VARIABLE",
      priority: "MEDIUM",
      fixedAmount: null,
      recurring: false,
      dueDay: null,
      color: "#94a3b8",
      notes: "",
      sortOrder: 1,
    },
  });

  const selectedCategory = useMemo(
    () => categories.find((category) => String(category.id) === selectedCategoryId),
    [categories, selectedCategoryId],
  );

  useEffect(() => {
    if (selectedCategoryId) {
      itemForm.setValue("categoryId", selectedCategoryId);
    }
  }, [itemForm, selectedCategoryId]);

  const categoryTotal = categoriesForm
    .watch("categories")
    .reduce((acc, category) => acc + Number(category?.percentage || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Motor financiero"
        description="Configura categorias y partidas con tipo financiero, prioridad, recurrencia, monto fijo y dia de vencimiento."
      />

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="card p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Distribucion global</h3>
              <p className="text-sm text-slate-500">La suma de categorias debe permanecer en 100%.</p>
            </div>
            <StatusPill status={Math.round(categoryTotal * 100) === 10000 ? "healthy" : "warning"}>
              {categoryTotal.toFixed(2)}%
            </StatusPill>
          </div>

          <form
            className="mt-5 space-y-4"
            onSubmit={categoriesForm.handleSubmit(async (values) => {
              await saveCategories.mutateAsync(
                values.categories.map((category) => ({
                  id: category.id,
                  name: category.name,
                  slug: category.slug,
                  percentage: category.percentage,
                  type: category.type,
                  color: category.color,
                  sort_order: category.sortOrder,
                })),
              );
            })}
          >
            {fields.map((field, index) => (
              <div key={field.id} className="rounded-3xl border border-slate-100 p-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Nombre</label>
                    <input
                      className="field"
                      {...categoriesForm.register(`categories.${index}.name`, {
                        onChange: (event) =>
                          categoriesForm.setValue(`categories.${index}.slug`, slugify(event.target.value)),
                      })}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Slug</label>
                    <input className="field" {...categoriesForm.register(`categories.${index}.slug`)} />
                  </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Porcentaje</label>
                    <input className="field" type="number" step="0.01" {...categoriesForm.register(`categories.${index}.percentage`)} />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Tipo</label>
                    <select className="field" {...categoriesForm.register(`categories.${index}.type`)}>
                      {CATEGORY_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Color</label>
                    <input className="field" {...categoriesForm.register(`categories.${index}.color`)} />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Orden</label>
                    <input className="field" type="number" {...categoriesForm.register(`categories.${index}.sortOrder`)} />
                  </div>
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="button-secondary"
                onClick={() =>
                  append({
                    name: "Nueva categoria",
                    slug: `categoria-${fields.length + 1}`,
                    percentage: 0,
                    type: "EXPENSE",
                    color: "#64748b",
                    sortOrder: fields.length + 1,
                  })
                }
              >
                Agregar categoria
              </button>
              <button className="button-primary" type="submit" disabled={saveCategories.isPending}>
                {saveCategories.isPending ? "Guardando..." : "Guardar categorias"}
              </button>
            </div>
          </form>
        </article>

        <article className="card p-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={[
                  "rounded-full px-4 py-2 text-sm font-semibold transition",
                  String(category.id) === selectedCategoryId ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                ].join(" ")}
                onClick={() => setSelectedCategoryId(String(category.id))}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <h3 className="text-lg font-semibold text-slate-900">Partidas por categoria</h3>
            <p className="text-sm text-slate-500">
              {selectedCategory ? `Configura ${selectedCategory.name} como un flujo financiero real.` : "Selecciona una categoria."}
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {selectedCategory?.budget_items.filter((item: any) => item.is_active).map((item: any) => (
              <div key={item.id} className="rounded-3xl border border-slate-100 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-sm text-slate-500">
                      {item.type} · {item.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.recurring ? <StatusPill status="healthy">Recurrente</StatusPill> : null}
                    <button
                      type="button"
                      className="text-sm font-medium text-slate-700"
                      onClick={() => {
                        setEditingItemId(item.id);
                        itemForm.reset({
                          categoryId: item.category_id,
                          name: item.name,
                          slug: item.slug,
                          type: item.type,
                          priority: item.priority,
                          fixedAmount: item.fixed_amount ? Number(item.fixed_amount) : null,
                          recurring: item.recurring,
                          dueDay: item.due_day ? Number(item.due_day) : null,
                          color: item.color,
                          notes: item.notes ?? "",
                          sortOrder: Number(item.sort_order),
                        });
                      }}
                    >
                      Editar
                    </button>
                    <button type="button" className="text-sm font-medium text-rose-600" onClick={() => removeBudgetItem.mutate(item.id)}>
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form
            className="mt-5 space-y-4 rounded-3xl border border-slate-100 p-4"
            onSubmit={itemForm.handleSubmit(async (values) => {
              await upsertBudgetItem.mutateAsync({
                id: editingItemId || undefined,
                category_id: values.categoryId,
                name: values.name,
                slug: values.slug || slugify(values.name),
                type: values.type,
                priority: values.priority,
                fixed_amount: values.fixedAmount ? Number(values.fixedAmount) : null,
                recurring: values.recurring,
                due_day: values.dueDay ? Number(values.dueDay) : null,
                color: values.color,
                notes: values.notes,
                sort_order: Number(values.sortOrder),
              });

              setEditingItemId("");
              itemForm.reset({
                categoryId: selectedCategoryId,
                name: "",
                slug: "",
                type: "VARIABLE",
                priority: "MEDIUM",
                fixedAmount: null,
                recurring: false,
                dueDay: null,
                color: "#94a3b8",
                notes: "",
                sortOrder: (selectedCategory?.budget_items.length ?? 0) + 1,
              });
            })}
          >
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-semibold text-slate-900">
                {editingItemId ? "Editar partida financiera" : "Nueva partida financiera"}
              </h4>
              {editingItemId ? (
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => {
                    setEditingItemId("");
                    itemForm.reset({
                      categoryId: selectedCategoryId,
                      name: "",
                      slug: "",
                      type: "VARIABLE",
                      priority: "MEDIUM",
                      fixedAmount: null,
                      recurring: false,
                      dueDay: null,
                      color: "#94a3b8",
                      notes: "",
                      sortOrder: (selectedCategory?.budget_items.length ?? 0) + 1,
                    });
                  }}
                >
                  Cancelar edicion
                </button>
              ) : null}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Nombre</label>
              <input className="field" {...itemForm.register("name", {
                onChange: (event) => itemForm.setValue("slug", slugify(event.target.value)),
              })} />
            </div>
            <div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Slug</label>
                <input className="field" {...itemForm.register("slug")} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Tipo</label>
                <select className="field" {...itemForm.register("type")}>
                  {ITEM_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Prioridad</label>
                <select className="field" {...itemForm.register("priority")}>
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Monto fijo</label>
                <input className="field" type="number" step="0.01" {...itemForm.register("fixedAmount")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Dia de vencimiento</label>
                <input className="field" type="number" min={1} max={31} {...itemForm.register("dueDay")} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Orden</label>
                <input className="field" type="number" {...itemForm.register("sortOrder")} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Color</label>
                <input className="field" {...itemForm.register("color")} />
              </div>
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
                <input type="checkbox" {...itemForm.register("recurring")} />
                Recurrente y automatizable
              </label>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Notas</label>
              <textarea className="field min-h-24" {...itemForm.register("notes")} />
            </div>
            <button className="button-primary w-full" type="submit" disabled={upsertBudgetItem.isPending}>
              {upsertBudgetItem.isPending ? "Guardando..." : editingItemId ? "Guardar cambios" : "Agregar partida"}
            </button>
          </form>
        </article>
      </section>
    </div>
  );
}
