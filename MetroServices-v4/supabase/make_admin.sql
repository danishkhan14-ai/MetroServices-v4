-- Run AFTER you have signed up on the site once and run v3_upgrade.sql.
-- Replace the email below with the admin's email.
-- (The old version of this script was silently undone by a trigger; v3_upgrade.sql fixes that.)
update public.profiles set role = 'admin' where lower(email) = lower('danishkhan14.4.2004@gmail.com');
