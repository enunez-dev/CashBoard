import { format } from "date-fns";
import { es } from "date-fns/locale";

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatMonthLabel(year: number, month: number) {
  return format(new Date(year, month - 1, 1), "MMMM yyyy", { locale: es });
}

export function formatDate(value: string) {
  return format(new Date(value), "dd/MM/yyyy");
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
