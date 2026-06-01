import { NavLink, Outlet } from "react-router-dom";
import { CalendarRange, LayoutDashboard } from "lucide-react";
import { DASHBOARD_ROUTES } from "@/utils/constants";
import { BudgetMonthSelector } from "@/components/budget-month-selector";
import { hasSupabaseEnv } from "@/lib/supabase";

export function AppShell() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 p-4 lg:flex-row lg:p-6">
        <aside className="card w-full shrink-0 p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-72">
          <div className="mb-8 flex items-center gap-3">
            <div className="rounded-2xl bg-teal-700 p-3 text-white">
              <LayoutDashboard className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                Finanzas personales
              </p>
              <h1 className="text-2xl font-semibold text-slate-900">CashBoard</h1>
            </div>
          </div>

          <nav className="space-y-2">
            {DASHBOARD_ROUTES.map((route) => (
              <NavLink
                key={route.to}
                to={route.to}
                className={({ isActive }) =>
                  [
                    "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition",
                    isActive
                      ? "bg-slate-900 text-white shadow-lg"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")
                }
              >
                <span>{route.label}</span>
                <CalendarRange className="h-4 w-4 opacity-60" />
              </NavLink>
            ))}
          </nav>

          <div className="mt-8 rounded-3xl bg-slate-900 p-5 text-white">
            <p className="text-sm text-slate-300">Motor financiero</p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Gastos fijos</span>
                <strong>50%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Ahorro corto plazo</span>
                <strong>15%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Inversión</span>
                <strong>15%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Gustos</span>
                <strong>15%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Retiro</span>
                <strong>5%</strong>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          <header className="card p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.18em] text-slate-500">
                  Dashboard sin autenticacion
                </p>
                <h2 className="mt-1 text-3xl font-semibold text-slate-900">
                  Control financiero personal
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">
                  La logica vive en React con Supabase como base de datos: sin login, sin backend propio y con una lectura mas cercana a una fintech moderna.
                </p>
              </div>
              <BudgetMonthSelector />
            </div>

            {!hasSupabaseEnv() ? (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Configura `VITE_SUPABASE_URL` y una key publica de Supabase para conectar la app.
              </div>
            ) : null}
          </header>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
