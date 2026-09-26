-- ============================================================================
-- Bullscribe — Admin access
-- 1. (role rule lives in 0003_single_admin.sql)
-- 2. Admins can read/update other users' profiles
-- 3. Closes a privilege-escalation hole in profiles insert
--
-- How to run:
--   Supabase Dashboard > SQL Editor > New query > paste this file > Run
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Role changes are reserved for the Supabase SQL editor — see
--    0003_single_admin.sql, which replaces public.prevent_role_change().
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 2. Admins may update other profiles (their own row is covered by
--    profiles_update_own). Without this, role changes silently affect 0 rows.
-- ---------------------------------------------------------------------------

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Profiles insert: a user may only create their own row as role 'user'.
--    (Previously delete-own + insert-own allowed self-promotion.)
-- ---------------------------------------------------------------------------

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (user_id = auth.uid() and role = 'user');

-- ---------------------------------------------------------------------------
-- 4. Cleanup: helper that only existed for the removed /admin-claim page.
-- ---------------------------------------------------------------------------

drop function if exists public.admin_bootstrap_state();
