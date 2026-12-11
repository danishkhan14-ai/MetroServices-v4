-- =====================================================================================
-- METRO v3.1 fixes. Run ONCE in Supabase -> SQL Editor, AFTER v3_upgrade.sql (safe to run again).
-- =====================================================================================

-- 1. TASKS NEVER GET STUCK WITHOUT A WORKER (or with a worker who never accepted).
--    Before: deleting a worker, or an admin reassigning a task that was already "On the way",
--    left the request showing "On the way" with nobody (or the wrong person) responsible.
--    Now the database itself fixes the status, whatever screen or SQL made the change.
create or replace function public.bookings_before_update() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if new.worker_id is distinct from old.worker_id then
    new.assigned_at := case when new.worker_id is null then null else now() end;
    if new.worker_id is null then
      -- worker removed / deleted / declined: an in-progress task goes back to HQ as a fresh request
      if new.status in ('ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED') then new.status := 'INQUIRY'; end if;
    elsif new.status in ('INQUIRY', 'CONTACTED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED') then
      -- a (new) worker has to accept the task themselves
      new.status := 'ASSIGNED';
    end if;
  end if;
  return new;
end $$;

-- 2. PEOPLE CANNOT CHANGE THEIR OWN PROFILE EMAIL.
--    HQ links worker accounts by profile email, so a user typing someone else's email into their
--    own profile row could confuse that. Role changes stay protected as before.
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and coalesce(current_setting('app.bypass_role', true), '') <> '1'
     and not public.is_admin() then
    new.role  := old.role;
    new.email := old.email;
  end if;
  return new;
end $$;

-- 3. FASTER ROW-LEVEL SECURITY (evaluate auth.uid() / is_admin() once per query, not once per row).
drop policy if exists "bookings read" on public.bookings;
create policy "bookings read" on public.bookings for select
  using (user_id = (select auth.uid()) or worker_id = (select public.my_worker_id()) or (select public.is_admin()));

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles update" on public.profiles for update using (id = (select auth.uid()) or (select public.is_admin()));
