-- ============================================================================
-- Bullscribe — Initial schema
-- Tables: profiles, subscriptions, stock_recommendations
-- Includes: triggers, helper functions, Row Level Security policies
--
-- How to run:
--   * Supabase Dashboard > SQL Editor > New query > paste > Run, OR
--   * supabase db push   (if you use the Supabase CLI with link)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

comment on table public.profiles is 'Public profile data for every auth user.';
comment on column public.profiles.role is 'Access level: user or admin.';

create table if not exists public.subscriptions (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users (id) on delete cascade,
  razorpay_subscription_id text unique,
  razorpay_plan_id         text not null,
  razorpay_order_id        text unique,
  razorpay_payment_id      text,
  plan_code                text not null,
  status                   text not null default 'created'
                           check (status in (
                             'created', 'pending', 'authenticated', 'active',
                             'paused', 'halted', 'cancelled', 'completed',
                             'expired', 'failed'
                           )),
  current_period_start     timestamptz,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

comment on table public.subscriptions is 'Mirror of Razorpay subscriptions / one-time purchases. Server writes only (webhook + API routes).';

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);
create index if not exists subscriptions_status_idx on public.subscriptions (status);

create table if not exists public.stock_recommendations (
  id            uuid primary key default gen_random_uuid(),
  symbol        text not null,
  company_name  text not null,
  buy_range     text not null,
  target_price  numeric(14, 2) not null check (target_price > 0),
  stop_loss     numeric(14, 2),
  rationale     text not null,
  is_published  boolean not null default false,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.stock_recommendations is 'Stock tips published to active subscribers.';

create index if not exists stock_recommendations_created_at_idx
  on public.stock_recommendations (created_at desc);
create index if not exists stock_recommendations_published_idx
  on public.stock_recommendations (is_published);

-- ---------------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER so RLS policies can use them)
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.role = 'admin'
  );
$$;

create or replace function public.has_active_subscription()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = auth.uid()
      and s.status in ('active', 'authenticated')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

-- Convenience RPC used by dashboards / admin stats
create or replace function public.subscription_summary(p_user_id uuid default null)
returns table (
  status text,
  plan_code text,
  current_period_end timestamptz,
  is_active boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.status,
    s.plan_code,
    s.current_period_end,
    (s.status in ('active', 'authenticated')
      and (s.current_period_end is null or s.current_period_end > now())) as is_active
  from public.subscriptions s
  where s.user_id = coalesce(p_user_id, auth.uid())
    and (p_user_id is null or p_user_id = auth.uid() or public.is_admin())
  order by s.created_at desc
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- 3. Triggers
-- ---------------------------------------------------------------------------

-- 3a. Auto-create a profile whenever an auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name',
             new.raw_user_meta_data ->> 'name'),
    'user'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3b. Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

drop trigger if exists stock_recommendations_set_updated_at on public.stock_recommendations;
create trigger stock_recommendations_set_updated_at
  before update on public.stock_recommendations
  for each row execute function public.set_updated_at();

-- 3c. Nobody may escalate their own role through a profile update
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.stock_recommendations enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using (user_id = auth.uid());

-- subscriptions --------------------------------------------------------------
-- Users can read their own subscription. Writes are performed exclusively by
-- server code using the service-role key (RLS is bypassed for that role).
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own"
  on public.subscriptions for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subscriptions_insert_own" on public.subscriptions;
create policy "subscriptions_insert_own"
  on public.subscriptions for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status in ('created', 'pending')
  );

-- stock_recommendations ------------------------------------------------------
-- Active subscribers (and admins) can read *published* recommendations.
drop policy if exists "recommendations_select" on public.stock_recommendations;
create policy "recommendations_select"
  on public.stock_recommendations for select
  to authenticated
  using (
    public.is_admin()
    or (is_published and public.has_active_subscription())
  );

drop policy if exists "recommendations_insert_admin" on public.stock_recommendations;
create policy "recommendations_insert_admin"
  on public.stock_recommendations for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "recommendations_update_admin" on public.stock_recommendations;
create policy "recommendations_update_admin"
  on public.stock_recommendations for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "recommendations_delete_admin" on public.stock_recommendations;
create policy "recommendations_delete_admin"
  on public.stock_recommendations for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Grants (Supabase usually sets these as default privileges)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Make yourself an admin (run after your first login!)
--    UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
-- ---------------------------------------------------------------------------
