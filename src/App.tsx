import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";
import { AnalyticsPage } from "@/pages/analytics-page";
import { BudgetsPage } from "@/pages/budgets-page";
import { CategoriesPage } from "@/pages/categories-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { DebtsPage } from "@/pages/debts-page";
import { ExpensesPage } from "@/pages/expenses-page";
import { GoalsPage } from "@/pages/goals-page";
import { IncomesPage } from "@/pages/incomes-page";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/presupuestos" element={<BudgetsPage />} />
        <Route path="/ingresos" element={<IncomesPage />} />
        <Route path="/egresos" element={<ExpensesPage />} />
        <Route path="/deudas" element={<DebtsPage />} />
        <Route path="/metas" element={<GoalsPage />} />
        <Route path="/categorias" element={<CategoriesPage />} />
        <Route path="/analitica" element={<AnalyticsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
