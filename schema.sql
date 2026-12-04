-- Run this entire file once in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete restrict,
  entry_date date not null default current_date,
  entry_type text not null check (entry_type in ('beedi_received','tobacco_issued','leaf_issued')),
  quantity numeric(14,3) not null check (quantity > 0),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists employees_user_id_idx on public.employees(user_id);
create index if not exists entries_user_date_idx on public.entries(user_id, entry_date desc);
create index if not exists entries_employee_idx on public.entries(employee_id);

alter table public.employees enable row level security;
alter table public.entries enable row level security;

drop policy if exists "Users manage own employees" on public.employees;
create policy "Users manage own employees" on public.employees
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own entries" on public.entries;
create policy "Users manage own entries" on public.entries
for all to authenticated using (
  auth.uid() = user_id and exists (
    select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid()
  )
) with check (
  auth.uid() = user_id and exists (
    select 1 from public.employees e where e.id = employee_id and e.user_id = auth.uid()
  )
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.employees to authenticated;
grant select, insert, update, delete on public.entries to authenticated;
