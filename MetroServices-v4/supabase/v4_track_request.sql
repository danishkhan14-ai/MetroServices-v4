-- v4: guest request tracking (run once in Supabase SQL Editor).
-- v3 gave guests a request ID but no way to check it without logging in.
-- This SECURITY DEFINER function returns a row ONLY when both the request
-- code AND the phone number match, so a code alone cannot leak another
-- customer's request. It returns no phone, address, email or notes.
create or replace function public.track_request(p_code text, p_phone text)
returns table (request_code text, service_name text, status text, created_at timestamptz, preferred_date date, worker_name text)
language sql security definer stable as $$
  select b.request_code, b.service_name, b.status::text, b.created_at, b.preferred_date, w.full_name
  from public.bookings b
  left join public.workers w on w.id = b.worker_id
  where b.request_code = upper(trim(p_code))
    and regexp_replace(coalesce(b.customer_phone, ''), '\D', '', 'g') = regexp_replace(p_phone, '\D', '', 'g')
    and b.source = 'service'
  limit 1;
$$;
revoke all on function public.track_request(text, text) from public;
grant execute on function public.track_request(text, text) to anon, authenticated;
