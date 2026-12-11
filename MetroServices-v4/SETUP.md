# METRO v3 setup

## 1. Database (Supabase) – once
1. Supabase → **SQL Editor** → run `supabase/schema.sql` (fresh project only; skip if v2 is already set up).
2. Then run **`supabase/v3_upgrade.sql`**, after it **`supabase/v3_1_fixes.sql`**, and for v4 also **`supabase/v4_track_request.sql`** (guest tracking — safe to run again) (both safe to run again). It adds guest requests, worker logins,
   assignment, notifications, private admin notes, service images and fixes the first-admin bug.
3. Supabase → **Database → Replication** (or Publications): make sure `notifications` and `bookings`
   are in the `supabase_realtime` publication (the script does this; just confirm). Without it alerts
   still arrive, but only within ~1 minute instead of instantly.

## 2. Environment variables
Copy `.env.example` to `.env.local` (local) and add the same names in **Vercel → Settings → Environment Variables**:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `VITE_CONTACT_PHONE`, `VITE_CONTACT_EMAIL`, `VITE_SITE_URL`).
`GEMINI_API_KEY` must NOT start with `VITE_` (that would publish it). `GEMINI_MODEL` defaults to `gemini-flash-latest`.
Then redeploy.

## 3. Run locally
```
npm install
npm run dev      # http://localhost:3000
npm run build    # production build check
```

## 4. Create the first admin
1. Sign up on the site with the admin's email and confirm it.
2. Edit `supabase/make_admin.sql` (put that email in), run it in the SQL Editor.
3. Log out and in again. "Admin" appears in the menu.

## 5. Supabase Auth settings
Authentication → URL Configuration: Site URL = your domain; add `http://localhost:3000` to Redirect URLs.
Keep **Confirm email** turned ON: workers are linked to their login by email, which is only safe when the email is confirmed.
Forgot password: the reset email opens the site on a "Set a new password" screen.

## How a request flows
1. Customer (guest or logged in) opens a service → fills the form → **admin gets a bell alert + sound + pop-up** instantly.
2. Admin → Requests → opens it → picks a worker (optionally adds instructions) → **worker gets an alert**; the customer is told a worker was assigned.
3. Worker opens **My Tasks** → Accept → On the way → Reached → Completed (a Navigate button opens Google Maps).
   **Every step alerts the admin and the customer.** Declining sends it back to the admin as a new request.
4. Admin → **Alerts** tab shows everything from customers and workers, filterable.

## Adding a worker (important)
Admin → Workers → Register. Put the email the worker will use. When they sign up and confirm with **that same email**
their account is linked automatically and they see **My Tasks**. If they signed up earlier or used another email,
click **Link account** and type the email. A worker with no linked login cannot receive alerts: the Requests tab warns you, so call them.

## Phone alerts
Browsers can show alerts while the site is open (or the tab is in the background) after "Turn on alerts" is tapped.
Alerts to a fully closed browser/phone need push notifications; that is planned for the Android/iOS app (see README).
