import type { CategoryType, GoalType, ItemType, Priority } from "@/types/database";

export const APP_NAME = "CashBoard";

export const DASHBOARD_ROUTES = [
  { to: "/", label: "Dashboard" },
  { to: "/presupuestos", label: "Presupuestos" },
  { to: "/ingresos", label: "Ingresos" },
  { to: "/egresos", label: "Movimientos" },
  { to: "/deudas", label: "Deudas" },
  { to: "/metas", label: "Metas" },
  { to: "/categorias", label: "Categorias" },
  { to: "/analitica", label: "Analitica" },
];

export const BASE_CATEGORY_DISTRIBUTION = [
  { slug: "gastos-fijos", name: "Gastos fijos", percentage: 50, type: "EXPENSE" as CategoryType, color: "#2563eb", sortOrder: 1 },
  { slug: "ahorro-corto-plazo", name: "Ahorro corto plazo", percentage: 15, type: "SAVINGS" as CategoryType, color: "#0f766e", sortOrder: 2 },
  { slug: "inversion", name: "Inversion", percentage: 15, type: "INVESTMENT" as CategoryType, color: "#0f766e", sortOrder: 3 },
  { slug: "gustos", name: "Gustos", percentage: 15, type: "EXPENSE" as CategoryType, color: "#ea580c", sortOrder: 4 },
  { slug: "retiro", name: "Retiro", percentage: 5, type: "RETIREMENT" as CategoryType, color: "#7c3aed", sortOrder: 5 },
] as const;

export const BASE_CATEGORY_SLUGS = BASE_CATEGORY_DISTRIBUTION.map((category) => category.slug);

export const ITEM_TYPE_OPTIONS: Array<{ value: ItemType; label: string }> = [
  { value: "FIXED", label: "Fijo" },
  { value: "VARIABLE", label: "Variable" },
  { value: "INSTALLMENT", label: "Cuotas" },
  { value: "SAVINGS", label: "Ahorro" },
];

export const PRIORITY_OPTIONS: Array<{ value: Priority; label: string }> = [
  { value: "HIGH", label: "Alta" },
  { value: "MEDIUM", label: "Media" },
  { value: "LOW", label: "Baja" },
];

export const CATEGORY_TYPE_OPTIONS: Array<{ value: CategoryType; label: string }> = [
  { value: "EXPENSE", label: "Gasto" },
  { value: "SAVINGS", label: "Ahorro" },
  { value: "INVESTMENT", label: "Inversion" },
  { value: "RETIREMENT", label: "Retiro" },
];

export const GOAL_TYPE_OPTIONS: Array<{ value: GoalType; label: string }> = [
  { value: "SAVINGS", label: "Ahorro" },
  { value: "INVESTMENT", label: "Inversion" },
];

export const RETIREMENT_GOAL_NAME = "Retiro de vejez";
