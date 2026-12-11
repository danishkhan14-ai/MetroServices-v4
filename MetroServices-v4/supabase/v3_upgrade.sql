-- =====================================================================================
-- METRO v3 upgrade. Run ONCE in Supabase -> SQL Editor (safe to run again).
-- Works on top of schema.sql (fresh install: run schema.sql first, then this file).
-- Adds: guest requests, worker accounts, assignment, notifications (realtime),
--       admin private notes, service images, and fixes the first-admin bootstrap bug.
-- =====================================================================================

-- A. FIX: make_admin.sql was silently reverted by the protect_role trigger.
--    Role changes are now allowed from the SQL editor / service role (auth.uid() is null),
--    from admins, and from our own server-side functions (app.bypass_role flag).
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and coalesce(current_setting('app.bypass_role', true), '') <> '1'
     and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;

-- B. BOOKINGS: richer request data + readable request codes + new statuses
create sequence if not exists public.booking_seq start 1;

alter table public.bookings
  add column if not exists request_code   text,
  add column if not exists customer_email text,
  add column if not exists location       text,
  add column if not exists preferred_date date,
  add column if not exists details        text,
  add column if not exists lat            double precision,
  add column if not exists lng            double precision,
  add column if not exists source         text not null default 'service',
  add column if not exists worker_note    text,
  add column if not exists assigned_at    timestamptz,
  add column if not exists updated_at     timestamptz default now();

update public.bookings set request_code = 'MTR-' || lpad(nextval('public.booking_seq')::text, 5, '0') where request_code is null;
alter table public.bookings alter column request_code set default ('MTR-' || lpad(nextval('public.booking_seq')::text, 5, '0'));
create unique index if not exists bookings_request_code_key on public.bookings(request_code);
create index if not exists bookings_status_created_idx on public.bookings(status, created_at desc);
create index if not exists bookings_worker_idx on public.bookings(worker_id);
create index if not exists bookings_user_idx on public.bookings(user_id);

alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('INQUIRY','CONTACTED','ASSIGNED','ACCEPTED','ON_THE_WAY','REACHED','COMPLETED','CANCELLED'));
alter table public.bookings drop constraint if exists bookings_source_check;
alter table public.bookings add constraint bookings_source_check check (source in ('service','contact'));

-- `notes` on a booking = instructions for the worker. The customer can also read it (row-level security),
-- so keep private remarks in this admin-only table instead:
create table if not exists public.booking_notes (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  note text not null default '',
  updated_at timestamptz default now()
);
alter table public.booking_notes enable row level security;
drop policy if exists "booking_notes admin" on public.booking_notes;
create policy "booking_notes admin" on public.booking_notes for all using (public.is_admin()) with check (public.is_admin());

-- C. WORKERS can have a login account
alter table public.workers add column if not exists user_id uuid references auth.users(id) on delete set null;
create unique index if not exists workers_user_id_key on public.workers(user_id) where user_id is not null;

create or replace function public.my_worker_id() returns uuid
language sql security definer set search_path = public stable as $$
  select id from public.workers where user_id = auth.uid() limit 1;
$$;

create or replace function public.current_actor() returns text
language sql security definer set search_path = public stable as $$
  select case
    when auth.uid() is null then 'system'
    when public.is_admin() then 'admin'
    when public.my_worker_id() is not null then 'worker'
    else 'user' end;
$$;

-- D. SERVICES: images
alter table public.services add column if not exists image_url text;

insert into storage.buckets (id, name, public) values ('service-images', 'service-images', true) on conflict (id) do nothing;
drop policy if exists "service images read"   on storage.objects;
drop policy if exists "service images insert" on storage.objects;
drop policy if exists "service images update" on storage.objects;
drop policy if exists "service images delete" on storage.objects;
create policy "service images read"   on storage.objects for select using (bucket_id = 'service-images');
create policy "service images insert" on storage.objects for insert with check (bucket_id = 'service-images' and public.is_admin());
create policy "service images update" on storage.objects for update using (bucket_id = 'service-images' and public.is_admin());
create policy "service images delete" on storage.objects for delete using (bucket_id = 'service-images' and public.is_admin());

-- E. NOTIFICATIONS (one row per recipient; admins each get their own copy)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_role text not null default 'system' check (actor_role in ('user','worker','admin','system')),
  type text not null,
  title text not null,
  body text,
  booking_id uuid references public.bookings(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on public.notifications(recipient_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notifications read"   on public.notifications;
drop policy if exists "notifications update" on public.notifications;
drop policy if exists "notifications delete" on public.notifications;
create policy "notifications read"   on public.notifications for select using (recipient_id = auth.uid());
create policy "notifications update" on public.notifications for update using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy "notifications delete" on public.notifications for delete using (recipient_id = auth.uid());
-- (no insert policy on purpose: only the trigger functions below can create notifications)

create or replace function public.notify_user(p_recipient uuid, p_actor text, p_type text, p_title text, p_body text, p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_recipient is null then return; end if;
  insert into public.notifications (recipient_id, actor_role, type, title, body, booking_id)
  values (p_recipient, p_actor, p_type, p_title, p_body, p_booking);
end $$;

create or replace function public.notify_admins(p_actor text, p_type text, p_title text, p_body text, p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (recipient_id, actor_role, type, title, body, booking_id)
  select id, p_actor, p_type, p_title, p_body, p_booking from public.profiles where role = 'admin';
end $$;

-- nobody can call these from the browser (would allow spamming admins)
revoke execute on function public.notify_user(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.notify_admins(text, text, text, text, uuid) from public, anon, authenticated;

-- F. TRIGGERS: generate notifications automatically
create or replace function public.bookings_before_update() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if new.worker_id is distinct from old.worker_id then
    new.assigned_at := case when new.worker_id is null then null else now() end;
  end if;
  return new;
end $$;
drop trigger if exists bookings_before_update_trg on public.bookings;
create trigger bookings_before_update_trg before update on public.bookings
  for each row execute function public.bookings_before_update();

create or replace function public.bookings_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_admins(
    'user', 'new_request',
    case when new.source = 'contact' then 'New message from ' || coalesce(new.customer_name, 'visitor')
         else 'New request: ' || new.service_name end,
    coalesce(new.customer_name, 'Customer') || ' · ' || coalesce(new.customer_phone, '')
      || case when coalesce(new.location, '') <> '' then ' · ' || new.location else '' end,
    new.id);
  if new.user_id is not null and new.source = 'service' then
    perform public.notify_user(new.user_id, 'system', 'request_received',
      'Request received (' || new.request_code || ')', new.service_name || ' - our team will call you shortly.', new.id);
  end if;
  return new;
end $$;
drop trigger if exists bookings_after_insert_trg on public.bookings;
create trigger bookings_after_insert_trg after insert on public.bookings
  for each row execute function public.bookings_after_insert();

create or replace function public.bookings_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor text := public.current_actor();
  wk record; oldwk record; wkname text; lbl text;
begin
  -- 1. worker assignment changed
  if new.worker_id is distinct from old.worker_id then
    if new.worker_id is not null then
      select * into wk from public.workers where id = new.worker_id;
      if found then
        perform public.notify_user(wk.user_id, 'admin', 'task_assigned', 'New task: ' || new.service_name,
          coalesce(new.customer_name, 'Customer') || ' · ' || coalesce(new.customer_phone, '')
          || coalesce(' · ' || nullif(new.location, ''), '') || coalesce(' · ' || new.preferred_date::text, ''), new.id);
        perform public.notify_user(new.user_id, 'admin', 'worker_assigned', 'Worker assigned (' || new.request_code || ')',
          wk.full_name || ' will handle your request.', new.id);
      end if;
    end if;
    if old.worker_id is not null then
      select * into oldwk from public.workers where id = old.worker_id;
      -- (not found = the worker row was just deleted, so there is nobody to tell)
      if found then
        if actor = 'worker' and new.worker_id is null then
          perform public.notify_admins('worker', 'worker_declined', 'Task declined: ' || new.service_name,
            oldwk.full_name || ' (' || oldwk.worker_code || ') declined' || coalesce(': ' || nullif(new.worker_note, ''), '.'), new.id);
        elsif actor <> 'worker' then
          perform public.notify_user(oldwk.user_id, 'admin', 'task_unassigned', 'Task removed: ' || new.service_name,
            'This task was reassigned or withdrawn by HQ.', new.id);
        end if;
      end if;
    end if;
  end if;

  -- 2. status changed
  if new.status is distinct from old.status and not (actor = 'worker' and new.worker_id is null) then
    lbl := case new.status
      when 'CONTACTED'  then 'We have called you'
      when 'ASSIGNED'   then 'Worker assigned'
      when 'ACCEPTED'   then 'Worker accepted your request'
      when 'ON_THE_WAY' then 'Worker is on the way'
      when 'REACHED'    then 'Worker reached your location'
      when 'COMPLETED'  then 'Work completed'
      when 'CANCELLED'  then 'Request cancelled'
      else new.status end;

    -- customer (skip the duplicate "assigned" and the reset back to INQUIRY)
    if new.status <> 'INQUIRY' and actor <> 'user'
       and not (new.status = 'ASSIGNED' and new.worker_id is distinct from old.worker_id) then
      perform public.notify_user(new.user_id, actor,
        'status_' || lower(new.status), new.request_code || ': ' || lbl, new.service_name, new.id);
    end if;

    -- admins hear about anything a worker or the customer does
    if actor in ('worker', 'user') then
      select full_name into wkname from public.workers where user_id = auth.uid();
      perform public.notify_admins(actor, 'status_' || lower(new.status),
        case when actor = 'worker' then coalesce(wkname, 'Worker') else coalesce(new.customer_name, 'Customer') end
          || ': ' || lbl || ' (' || new.request_code || ')',
        new.service_name || coalesce(' · ' || nullif(new.worker_note, ''), ''), new.id);
    end if;

    -- worker hears when HQ cancels their task
    if new.status = 'CANCELLED' and new.worker_id is not null and actor <> 'worker' then
      select * into wk from public.workers where id = new.worker_id;
      if found then
        perform public.notify_user(wk.user_id, actor, 'task_cancelled', 'Task cancelled: ' || new.service_name,
          new.request_code || ' was cancelled.', new.id);
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists bookings_after_update_trg on public.bookings;
create trigger bookings_after_update_trg after update on public.bookings
  for each row execute function public.bookings_after_update();

-- G. ROW LEVEL SECURITY changes
-- Guests and customers now create requests only through create_inquiry() (validated, rate-limited).
-- Customers can no longer write to bookings directly (so they can't set their own status or worker).
drop policy if exists "bookings insert" on public.bookings;
drop policy if exists "bookings read" on public.bookings;
create policy "bookings read" on public.bookings for select
  using (user_id = auth.uid() or worker_id = public.my_worker_id() or public.is_admin());

drop policy if exists "workers self read" on public.workers;
create policy "workers self read" on public.workers for select using (user_id = auth.uid());

-- H. FUNCTIONS the website calls
create or replace function public.create_inquiry(
  p_service_id text, p_service_name text, p_name text, p_phone text,
  p_email text default null, p_location text default null, p_date date default null,
  p_details text default null, p_lat double precision default null, p_lng double precision default null,
  p_source text default 'service')
returns jsonb language plpgsql security definer set search_path = public as $$
declare digits text; ex record; r record;
begin
  p_name := btrim(coalesce(p_name, ''));
  p_phone := btrim(coalesce(p_phone, ''));
  digits := regexp_replace(p_phone, '\D', '', 'g');
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please enter your name'; end if;
  if length(digits) < 10 or length(digits) > 13 then raise exception 'Please enter a valid mobile number'; end if;
  if coalesce(btrim(p_service_name), '') = '' or length(p_service_name) > 120 then raise exception 'Invalid service'; end if;
  if length(coalesce(p_details, '')) > 1500 or length(coalesce(p_location, '')) > 300 or length(coalesce(p_email, '')) > 120 then
    raise exception 'Text is too long';
  end if;
  if p_source not in ('service', 'contact') then p_source := 'service'; end if;

  -- spam guard: max 10 per phone per hour
  if (select count(*) from public.bookings
        where regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g') = digits
          and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many requests from this number. Please call us.';
  end if;

  -- double-tap guard: same phone + same service within 10 minutes returns the existing request
  if p_source = 'service' then
    select id, request_code into ex from public.bookings
      where regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g') = digits
        and service_name = p_service_name and status = 'INQUIRY' and source = 'service'
        and created_at > now() - interval '10 minutes'
      order by created_at desc limit 1;
    if found then
      return jsonb_build_object('id', ex.id, 'request_code', ex.request_code, 'duplicate', true);
    end if;
  end if;

  insert into public.bookings (user_id, customer_name, customer_phone, customer_email, service_id, service_name,
                               location, preferred_date, details, lat, lng, source)
  values (auth.uid(), p_name, p_phone, nullif(btrim(coalesce(p_email, '')), ''), p_service_id, btrim(p_service_name),
          nullif(btrim(coalesce(p_location, '')), ''), p_date, nullif(btrim(coalesce(p_details, '')), ''), p_lat, p_lng, p_source)
  returning id, request_code into r;

  return jsonb_build_object('id', r.id, 'request_code', r.request_code);
end $$;
grant execute on function public.create_inquiry(text, text, text, text, text, text, date, text, double precision, double precision, text) to anon, authenticated;

create or replace function public.worker_update_status(p_booking uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare wid uuid; b record; note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  wid := public.my_worker_id();
  if wid is null then raise exception 'You are not registered as a worker'; end if;
  select * into b from public.bookings where id = p_booking and worker_id = wid for update;
  if not found then raise exception 'This task is not assigned to you'; end if;
  if b.status in ('COMPLETED', 'CANCELLED') then raise exception 'This task is already closed'; end if;

  if p_status = 'DECLINED' then
    update public.bookings set worker_id = null, status = 'INQUIRY', worker_note = note where id = p_booking;
  elsif p_status in ('ACCEPTED', 'ON_THE_WAY', 'REACHED', 'COMPLETED') then
    update public.bookings set status = p_status, worker_note = coalesce(note, worker_note) where id = p_booking;
  else
    raise exception 'Invalid status';
  end if;
end $$;
grant execute on function public.worker_update_status(uuid, text, text) to authenticated;

create or replace function public.cancel_my_request(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'CANCELLED'
   where id = p_booking and user_id = auth.uid() and status in ('INQUIRY', 'CONTACTED');
  if not found then raise exception 'This request can no longer be cancelled'; end if;
end $$;
grant execute on function public.cancel_my_request(uuid) to authenticated;

create or replace function public.link_worker(p_worker uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare old_user uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select user_id into old_user from public.workers where id = p_worker;
  perform set_config('app.bypass_role', '1', true);
  if old_user is not null and old_user is distinct from p_user then
    update public.profiles set role = 'user' where id = old_user and role = 'worker';
  end if;
  update public.workers set user_id = p_user where id = p_worker;
  if p_user is not null then
    update public.profiles set role = 'worker' where id = p_user and role = 'user';
  end if;
end $$;
grant execute on function public.link_worker(uuid, uuid) to authenticated;

-- A worker who signs up (and confirms) with the same email the admin registered is linked automatically.
create or replace function public.claim_worker_profile()
returns uuid language plpgsql security definer set search_path = public as $$
declare w record; em text; existing uuid;
begin
  if auth.uid() is null then return null; end if;
  existing := public.my_worker_id();
  if existing is not null then return existing; end if;
  em := lower(coalesce(auth.jwt() ->> 'email', ''));
  if em = '' then return null; end if;
  select * into w from public.workers where lower(email) = em and user_id is null and status = 'ACTIVE' limit 1;
  if not found then return null; end if;
  perform set_config('app.bypass_role', '1', true);
  update public.workers set user_id = auth.uid() where id = w.id;
  update public.profiles set role = 'worker' where id = auth.uid() and role = 'user';
  return w.id;
end $$;
grant execute on function public.claim_worker_profile() to authenticated;

create or replace function public.worker_info_for_booking(p_booking uuid)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('name', w.full_name, 'code', w.worker_code, 'phone', w.phone)
    from public.bookings b join public.workers w on w.id = b.worker_id
   where b.id = p_booking and b.user_id = auth.uid()
     and b.status in ('ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED', 'COMPLETED');
$$;
grant execute on function public.worker_info_for_booking(uuid) to authenticated;

-- I. REALTIME: push new notifications and booking changes to open browsers
do $do$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bookings') then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $do$;
