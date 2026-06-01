import { z } from "zod";

const optionalNumber = () =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().nullable().optional(),
  );

const optionalDay = () =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int().min(1).max(31).nullable().optional(),
  );

export const budgetMonthSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  copyFromBudgetMonthId: z.string().optional(),
});

export const incomeSchema = z.object({
  budgetMonthId: z.string().min(1, "Selecciona un presupuesto mensual."),
  incomeDate: z.string().min(1, "La fecha es obligatoria."),
  amount: z.coerce.number().positive("Ingresa un monto mayor a 0."),
  description: z.string().min(2, "Describe el ingreso."),
  source: z.string().min(2, "Indica la fuente del ingreso."),
});

export const expenseSchema = z.object({
  budgetMonthId: z.string().min(1, "Selecciona un presupuesto mensual."),
  categoryId: z.string().min(1, "Selecciona una categoria."),
  budgetItemId: z.string().min(1, "Selecciona una partida."),
  obligationId: z.string().optional(),
  expenseDate: z.string().min(1, "La fecha es obligatoria."),
  amount: z.coerce.number().positive("Ingresa un monto mayor a 0."),
  description: z.string().min(2, "Describe el movimiento."),
});

export const categoriesSchema = z
  .object({
    categories: z.array(
      z.object({
        id: z.string().optional(),
        name: z.string().min(2),
        slug: z.string().min(2),
        percentage: z.coerce.number().min(0).max(100),
        type: z.enum(["EXPENSE", "SAVINGS", "INVESTMENT", "RETIREMENT"]),
        color: z.string().min(4),
        sortOrder: z.coerce.number().int().min(1),
      }),
    ),
  })
  .refine(
    (value) =>
      Math.round(
        value.categories.reduce((acc, category) => acc + Number(category.percentage), 0) * 100,
      ) === 10000,
    {
      message: "La distribucion total de categorias debe sumar 100%.",
      path: ["categories"],
    },
  );

export const budgetItemSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  name: z.string().min(2),
  slug: z.string().min(2),
  type: z.enum(["FIXED", "VARIABLE", "INSTALLMENT", "SAVINGS"]),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  fixedAmount: optionalNumber(),
  recurring: z.boolean(),
  dueDay: optionalDay(),
  color: z.string().min(4),
  notes: z.string().optional(),
  sortOrder: z.coerce.number().int().min(1),
});

export const debtSchema = z.object({
  name: z.string().min(2),
  totalAmount: z.coerce.number().positive(),
  monthlyPayment: z.coerce.number().positive(),
  remainingBalance: z.coerce.number().min(0),
  totalInstallments: z.coerce.number().int().positive(),
  remainingInstallments: z.coerce.number().int().min(0),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  dueDay: z.coerce.number().int().min(1).max(31),
  categoryId: z.string().min(1),
  budgetItemId: z.string().min(1),
});

export const goalSchema = z
  .object({
    name: z.string().min(2),
    goalType: z.enum(["SAVINGS", "INVESTMENT", "RETIREMENT"]),
    targetAmount: optionalNumber(),
    currentAmount: z.coerce.number().min(0),
    targetDate: z.string().optional(),
    budgetItemId: z.string().optional(),
    categoryId: z.string().optional(),
    isOpenEnded: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.goalType !== "RETIREMENT" && !value.targetAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetAmount"],
        message: "Las metas no abiertas necesitan un monto objetivo.",
      });
    }
  });
