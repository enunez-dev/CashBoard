begin;

-- Reset de datos para CashBoard.
-- Conserva la estructura y vuelve a cargar el modelo base:
-- 50% Gastos fijos, 15% Ahorro corto plazo, 15% Inversion, 15% Gustos, 5% Retiro.

truncate table public.financial_goal_movements restart identity cascade;
truncate table public.expenses restart identity cascade;
truncate table public.monthly_obligations restart identity cascade;
truncate table public.incomes restart identity cascade;
truncate table public.recurring_expenses restart identity cascade;
truncate table public.debts restart identity cascade;
truncate table public.financial_goals restart identity cascade;
truncate table public.monthly_surplus_transfers restart identity cascade;
truncate table public.global_funds restart identity cascade;
truncate table public.budget_months restart identity cascade;
truncate table public.budget_items restart identity cascade;
truncate table public.categories restart identity cascade;

insert into public.categories (name, slug, percentage, type, color, sort_order)
values
  ('Gastos fijos', 'gastos-fijos', 50, 'EXPENSE', '#2563eb', 1),
  ('Ahorro corto plazo', 'ahorro-corto-plazo', 15, 'SAVINGS', '#0f766e', 2),
  ('Inversion', 'inversion', 15, 'INVESTMENT', '#0891b2', 3),
  ('Gustos', 'gustos', 15, 'EXPENSE', '#ea580c', 4),
  ('Retiro', 'retiro', 5, 'RETIREMENT', '#7c3aed', 5);

insert into public.budget_items (
  category_id,
  name,
  slug,
  type,
  priority,
  fixed_amount,
  recurring,
  due_day,
  color,
  notes,
  sort_order
)
select
  c.id,
  seed.name,
  seed.slug,
  seed.item_type::public.item_type_enum,
  seed.priority::public.priority_enum,
  seed.fixed_amount,
  seed.recurring,
  seed.due_day,
  seed.color,
  seed.notes,
  seed.sort_order
from (
  values
    ('gastos-fijos', 'Jardin', 'jardin', 'FIXED', 'HIGH', 1000.00, true, 5, '#60a5fa', 'Pago mensual fijo', 1),
    ('gastos-fijos', 'Alquiler', 'alquiler', 'FIXED', 'HIGH', 1740.00, true, 1, '#60a5fa', 'Pago mensual fijo', 2),
    ('gastos-fijos', 'Agua', 'agua', 'FIXED', 'HIGH', 120.00, true, 12, '#60a5fa', null, 3),
    ('gastos-fijos', 'Dismac', 'dismac', 'INSTALLMENT', 'HIGH', 420.00, true, 18, '#60a5fa', 'Cuota mensual', 4),
    ('gastos-fijos', 'Luz', 'luz', 'FIXED', 'HIGH', 300.00, true, 20, '#60a5fa', null, 5),
    ('gastos-fijos', 'Comida', 'comida', 'VARIABLE', 'HIGH', null, false, 28, '#60a5fa', null, 6),
    ('ahorro-corto-plazo', 'Ahorro corto plazo', 'ahorro-corto-plazo', 'VARIABLE', 'HIGH', null, true, 2, '#2dd4bf', 'Reserva liquida', 1),
    ('inversion', 'Inversion', 'inversion', 'VARIABLE', 'HIGH', null, true, 3, '#22c55e', 'Construccion de patrimonio', 1),
    ('gustos', 'Gustos', 'gustos-base', 'VARIABLE', 'MEDIUM', null, false, 25, '#fb923c', 'Bolsa mensual de gustos', 1),
    ('retiro', 'Retiro de vejez', 'retiro-vejez', 'VARIABLE', 'HIGH', null, true, 4, '#a78bfa', 'Meta abierta de largo plazo', 1)
) as seed(category_slug, name, slug, item_type, priority, fixed_amount, recurring, due_day, color, notes, sort_order)
join public.categories c on c.slug = seed.category_slug;

insert into public.recurring_expenses (
  category_id,
  budget_item_id,
  name,
  amount,
  due_day,
  is_active,
  auto_create
)
select
  bi.category_id,
  bi.id,
  bi.name,
  coalesce(bi.fixed_amount, 0),
  coalesce(bi.due_day, 1),
  true,
  true
from public.budget_items bi
where bi.recurring = true
  and bi.type in ('FIXED', 'SAVINGS');

insert into public.global_funds (name, slug, current_amount, color, sort_order, is_system)
values
  ('Ahorro a corto plazo', 'fondo-ahorro-corto-plazo', 0, '#0f766e', 1, true),
  ('Inversion', 'fondo-inversion', 0, '#0891b2', 2, true),
  ('Ahorro', 'fondo-ahorro', 0, '#7c3aed', 3, true),
  ('Retiro', 'fondo-retiro', 0, '#a78bfa', 4, true);

commit;
