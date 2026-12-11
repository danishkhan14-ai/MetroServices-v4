# v3 -> v3.1: bugs found and fixed

## Would have hurt real users
1. **Forgot password was a dead end.** The email link logged people in but there was no screen to choose a new password. Added `components/ResetPassword.tsx`; the site now opens it automatically from the reset email (`AuthContext`, `lib/supabase.ts`, `App.tsx`).
2. **A bad link blanked the whole site.** `/service/%E0` made `decodeURIComponent` throw. Now decoded safely, and an `ErrorBoundary` shows a friendly screen if any page ever crashes.
3. **Site crashed where browser storage is blocked.** `localStorage` was read without protection (language, alert sound). New `lib/storage.ts`.
4. **Endless "Loading…" on /account, /worker, /admin** if the profile could not be loaded. Now shows an error with a Try again button.
5. **Notification menu was cut off on phones** (opened 37px off the left edge). Now a full-width panel on small screens; closes on Esc and outside tap.
6. **Customers saw website contact messages in "My Requests"** as if they were service requests, with a Cancel button. Now filtered (`source = 'service'`), and the page only asks for the columns it shows.
7. **Admin opening "My Tasks" saw every request in the system.** It now lists only tasks assigned to that login.
8. **Worker kept showing as "none" in Requests once switched to INACTIVE**, so the admin thought nobody was assigned. All workers are loaded; inactive ones are labelled.

## Workflow bugs (database)
9. **Task stuck "On the way" with no worker** after deleting a worker, and **reassigned tasks kept the old worker's progress** (new worker never asked to accept). Fixed inside the database (`supabase/v3_1_fixes.sql`), so it holds from any screen. Tested on PostgreSQL 16.
10. **Profile email could be edited by the user**, which could confuse worker linking. Locked (admins excepted).
11. Faster row-level-security policies for bookings and profiles.

## Smaller fixes
- "Link account" used `ilike`, where `_` in an email acted as a wildcard and could fail to find the account. Now exact match.
- Delivery date showed the previous day in some time zones, and the date picker allowed yesterday in India after midnight (`fmtDate`, `todayLocal`).
- Direct link to a service the admin just added showed "not found" for a moment (`ready` flag).
- Trending rank box showed stale numbers and could send NaN.
- Admin toast messages hid each other early.
- Canonical URL / SEO tags could keep the previous page's path.
- Logging out from /admin could bounce through the login page first.
- Home page showed an empty "Popular" heading if nothing was trending.
- Contact form: prefilled for logged-in users, and can send a second message.
- Role changes made by HQ are picked up when the person returns to the tab.
- Chat: default model now `gemini-flash-latest` (preview models get retired), conversation history is normalised so Gemini never rejects it, replies are plain text, 30 s function timeout, memory-bounded rate limiter. Tested with a stubbed Gemini.
- Added `.gitignore` (there was none, so `git add .` could publish `.env.local` and `node_modules`).

## Things to know (not changed)
- **The Instructions box in Requests is visible to the customer too** (database rules cannot hide one column). Label now says so. Use the private admin note for anything internal.
- Anyone can send requests as a guest. The 10-per-hour limit is per phone number, so a spammer can vary numbers. If it happens, add Cloudflare Turnstile to the request form.
- Your Gemini API key was reported "denied access" by Google. Create the key in a new Google Cloud project.
