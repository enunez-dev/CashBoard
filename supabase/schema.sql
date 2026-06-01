do $$
begin
  if not exists (select 1 from pg_type where typname = 'budget_month_status_enum') then
    create type public.budget_month_status_enum as enum ('draft', 'active', 'closed');
  end if;
  if not exists (select 1 from pg_type where typname = 'item_type_enum') then
    create type public.item_type_enum as enum ('FIXED', 'VARIABLE', 'INSTALLMENT', 'SAVINGS');
  end if;
  if not exists (select 1 from pg_type where typname = 'priority_enum') then
    create type public.priority_enum as enum ('HIGH', 'MEDIUM', 'LOW');
  end if;
  if not exists (select 1 from pg_type where typname = 'obligation_status_enum') then
    create type public.obligation_status_enum as enum ('pending', 'paid', 'skipped');
  end if;
  if not exists (select 1 from pg_type where typname = 'category_type_enum') then
    create type public.category_type_enum as enum ('EXPENSE', 'SAVINGS', 'INVESTMENT', 'RETIREMENT');
  end if;
  if not exists (select 1 from pg_type where typname = 'goal_type_enum') then
    create type public.goal_type_enum as enum ('SAVINGS', 'INVESTMENT', 'RETIREMENT');
  end if;
  if not exists (select 1 from pg_type where typname = 'goal_movement_type_enum') then
    create type public.goal_movement_type_enum as enum ('CONTRIBUTION', 'WITHDRAWAL', 'ADJUSTMENT');
  end if;
  if not exists (select 1 from pg_type where typname = 'goal_movement_status_enum') then
    create type public.goal_movement_status_enum as enum ('PENDING', 'CONFIRMED', 'CANCELLED');
  end if;
end
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop table if exists public.expenses cascade;
drop table if exists public.monthly_obligations cascade;
drop table if exists public.monthly_surplus_transfers cascade;
drop table if exists public.financial_goal_movements cascade;
drop table if exists public.financial_goals cascade;
drop table if exists public.debts cascade;
drop table if exists public.recurring_expenses cascade;
drop table if exists public.incomes cascade;
drop table if exists public.global_funds cascade;
drop table if exists public.budget_items cascade;
drop table if exists public.categories cascade;
drop table if exists public.budget_months cascade;
drop table if exists public.monthly_budget_allocations cascade;

create table public.budget_months (
  id integer generated always as identity primary key,
  year integer not null check (year between 2020 and 2100),
  month integer not null check (month between 1 and 12),
  name text not null,
  status public.budget_month_status_enum not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (year, month)
);

create table public.categories (
  id integer generated always as identity primary key,
  name text not null,
  slug text not null unique,
  percentage numeric(8,4) not null check (percentage >= 0 and percentage <= 100),
  type public.category_type_enum not null default 'EXPENSE',
  color text not null default '#64748b',
  sort_order integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.budget_items (
  id integer generated always as identity primary key,
  category_id integer not null references public.categories(id) on delete cascade,
  name text not null,
  slug text not null,
  type public.item_type_enum not null default 'VARIABLE',
  priority public.priority_enum not null default 'MEDIUM',
  fixed_amount numeric(14,2),
  recurring boolean not null default false,
  due_day integer check (due_day between 1 and 31),
  color text not null default '#94a3b8',
  notes text,
  sort_order integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (category_id, slug)
);

create table public.incomes (
  id integer generated always as identity primary key,
  budget_month_id integer not null references public.budget_months(id) on delete cascade,
  income_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  description text not null,
  source text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.recurring_expenses (
  id integer generated always as identity primary key,
  category_id integer not null references public.categories(id) on delete cascade,
  budget_item_id integer not null references public.budget_items(id) on delete cascade,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  due_day integer not null check (due_day between 1 and 31),
  is_active boolean not null default true,
  auto_create boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.debts (
  id integer generated always as identity primary key,
  name text not null,
  total_amount numeric(14,2) not null check (total_amount > 0),
  monthly_payment numeric(14,2) not null check (monthly_payment > 0),
  remaining_balance numeric(14,2) not null check (remaining_balance >= 0),
  total_installments integer not null check (total_installments > 0),
  remaining_installments integer not null check (remaining_installments >= 0),
  start_date date not null,
  end_date date,
  due_day integer not null check (due_day between 1 and 31),
  category_id integer not null references public.categories(id) on delete restrict,
  budget_item_id integer not null references public.budget_items(id) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.financial_goals (
  id integer generated always as identity primary key,
  name text not null,
  goal_type public.goal_type_enum not null default 'SAVINGS',
  target_amount numeric(14,2),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  target_date date,
  category_id integer references public.categories(id) on delete set null,
  budget_item_id integer references public.budget_items(id) on delete set null,
  is_open_ended boolean not null default false,
  is_system_goal boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint financial_goals_target_amount_check check (target_amount is null or target_amount > 0)
);

create table public.financial_goal_movements (
  id integer generated always as identity primary key,
  financial_goal_id integer not null references public.financial_goals(id) on delete cascade,
  income_id integer references public.incomes(id) on delete set null,
  budget_month_id integer references public.budget_months(id) on delete set null,
  movement_type public.goal_movement_type_enum not null,
  status public.goal_movement_status_enum not null default 'PENDING',
  amount numeric(14,2) not null check (amount >= 0),
  description text not null,
  movement_date date not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.global_funds (
  id integer generated always as identity primary key,
  name text not null unique,
  slug text not null unique,
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  color text not null default '#64748b',
  sort_order integer not null default 1,
  is_system boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.monthly_surplus_transfers (
  id integer generated always as identity primary key,
  budget_month_id integer not null references public.budget_months(id) on delete cascade,
  source_category_id integer not null references public.categories(id) on delete restrict,
  source_budget_item_id integer not null references public.budget_items(id) on delete restrict,
  target_global_fund_id integer not null references public.global_funds(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (budget_month_id, source_budget_item_id)
);

create table public.monthly_obligations (
  id integer generated always as identity primary key,
  budget_month_id integer not null references public.budget_months(id) on delete cascade,
  category_id integer not null references public.categories(id) on delete restrict,
  budget_item_id integer not null references public.budget_items(id) on delete restrict,
  recurring_expense_id integer references public.recurring_expenses(id) on delete set null,
  debt_id integer references public.debts(id) on delete set null,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  due_date date not null,
  status public.obligation_status_enum not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (budget_month_id, budget_item_id, due_date, name)
);

create table public.expenses (
  id integer generated always as identity primary key,
  budget_month_id integer not null references public.budget_months(id) on delete cascade,
  category_id integer not null references public.categories(id) on delete restrict,
  budget_item_id integer not null references public.budget_items(id) on delete restrict,
  obligation_id integer references public.monthly_obligations(id) on delete set null,
  expense_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  description text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_budget_months_year_month on public.budget_months(year desc, month desc);
create index idx_budget_items_category on public.budget_items(category_id, sort_order);
create index idx_budget_items_type_priority on public.budget_items(type, priority);
create index idx_incomes_month_date on public.incomes(budget_month_id, income_date desc);
create index idx_expenses_month_date on public.expenses(budget_month_id, expense_date desc);
create index idx_expenses_item on public.expenses(budget_item_id);
create index idx_recurring_item on public.recurring_expenses(budget_item_id, is_active);
create index idx_debts_item on public.debts(budget_item_id, is_active);
create index idx_goals_item on public.financial_goals(budget_item_id);
create index idx_goals_type on public.financial_goals(goal_type);
create index idx_goal_movements_goal on public.financial_goal_movements(financial_goal_id);
create index idx_goal_movements_income on public.financial_goal_movements(income_id);
create index idx_goal_movements_budget_month on public.financial_goal_movements(budget_month_id);
create index idx_goal_movements_status on public.financial_goal_movements(status);
create unique index idx_goal_movement_unique_income
  on public.financial_goal_movements(financial_goal_id, income_id, movement_type)
  where income_id is not null;
create index idx_global_funds_sort on public.global_funds(sort_order);
create index idx_surplus_transfers_month on public.monthly_surplus_transfers(budget_month_id);
create index idx_obligations_month on public.monthly_obligations(budget_month_id, due_date, status);

create trigger set_budget_months_updated_at before update on public.budget_months for each row execute function public.set_updated_at();
create trigger set_categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger set_budget_items_updated_at before update on public.budget_items for each row execute function public.set_updated_at();
create trigger set_incomes_updated_at before update on public.incomes for each row execute function public.set_updated_at();
create trigger set_recurring_expenses_updated_at before update on public.recurring_expenses for each row execute function public.set_updated_at();
create trigger set_debts_updated_at before update on public.debts for each row execute function public.set_updated_at();
create trigger set_goals_updated_at before update on public.financial_goals for each row execute function public.set_updated_at();
create trigger set_goal_movements_updated_at before update on public.financial_goal_movements for each row execute function public.set_updated_at();
create trigger set_global_funds_updated_at before update on public.global_funds for each row execute function public.set_updated_at();
create trigger set_surplus_transfers_updated_at before update on public.monthly_surplus_transfers for each row execute function public.set_updated_at();
create trigger set_obligations_updated_at before update on public.monthly_obligations for each row execute function public.set_updated_at();
create trigger set_expenses_updated_at before update on public.expenses for each row execute function public.set_updated_at();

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
