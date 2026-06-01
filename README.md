# CashBoard

App financiera personal construida con React, TypeScript, Vite, Tailwind CSS y Supabase.

## Modelo actual

- Distribucion base: 50% gastos fijos, 15% ahorro corto plazo, 15% inversion, 15% gustos, 5% retiro.
- `financial_goals` ahora soporta metas abiertas con `target_amount = null`.
- `financial_goal_movements` guarda aportes pendientes, confirmados o cancelados.
- `Retiro de vejez` funciona como meta abierta de largo plazo y recibe automaticamente el 5% de cada ingreso como movimiento `PENDING`.

## Flujo de retiro

- Registras un ingreso desde React.
- Se guarda en `incomes`.
- La app calcula la distribucion 50/15/15/15/5.
- Se asegura que exista la categoria `Retiro`.
- Se asegura que exista la meta `Retiro de vejez`.
- Se crea un movimiento `CONTRIBUTION` con estado `PENDING` por el 5% exacto del ingreso.
- Desde la vista de retiro puedes confirmar o cancelar ese aporte.
- Solo los movimientos `CONFIRMED` actualizan `financial_goals.current_amount`.

## Hooks principales

- `useBudgetSummary`
- `useDashboardSummary`
- `useFinancialHealth`
- `useFinancialGoals`
- `useRetirementGoal`
- `useGoalMovements`
- `useDebts`
- `useBudgetAnalysis`

## Migracion

1. Ejecuta el SQL de [supabase/schema.sql](/d:/PROJECTS/CashBoard/supabase/schema.sql).
2. Si vienes del esquema anterior, el script:
   - agrega enums nuevos,
   - crea `financial_goal_movements`,
   - separa la antigua categoria `Ahorro + Inversion`,
   - crea o corrige la meta `Retiro de vejez`.
3. Reinicia `npm run dev`.

## Variables de entorno

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Tambien puedes usar:

```bash
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

## Ejecutar

```bash
npm install
npm run dev
```

## Prueba recomendada

Prueba con este ingreso:

- monto: `10000`
- descripcion: `Sueldo mayo`
- fecha: `2026-05-17`

Resultado esperado:

- gastos fijos: `5000`
- ahorro corto plazo: `1500`
- inversion: `1500`
- gustos: `1500`
- retiro: `500`

Ademas:

- se crea un movimiento `PENDING` de retiro por `500`
- el dashboard lo muestra como pendiente
- al confirmar el movimiento en `/retiro`, el confirmado sube en `500`
- el pendiente baja a `0`

## Verificacion

- Build validado con `npm run build`
- El bundle compila; queda una advertencia normal de tamano por ahora
