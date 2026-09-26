-- ============================================================================
-- AlphaPicks — Single-admin enforcement
-- Exactly one admin may ever exist, and roles change only from here:
--   * the SQL editor / service role is the only writer that may change roles
--   * a partial unique index guarantees at most one `role = 'admin'` row
--   * every app-level attempt is rejected
--
-- Promote yourself (set your own email):
--   update public.profiles set role = 'admin' where email = 'you@example.com';
--
-- How to run:
--   Supabase Dashboard > SQL Editor > New query > paste this file > Run
-- ============================================================================

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  -- No JWT = the SQL editor / psql (direct Postgres connection).
  v_actor_role text := coalesce(auth.jwt() ->> 'role', '');
begin
  if new.role is distinct from old.role then
    if v_actor_role not in ('', 'service_role') then
      raise exception 'Roles can only be changed from the Supabase SQL editor';
    end if;
  end if;

  return new;
end;
$$;

-- Defence in depth: at most one row may ever hold role = 'admin'.
-- Indexes are checked for every writer, including the service role.
create unique index if not exists profiles_single_admin_idx
  on public.profiles ((role))
  where role = 'admin';
