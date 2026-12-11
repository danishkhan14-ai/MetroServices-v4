# METRO v3 → v4 — full audit

## The headline bug (what you reported)
| Check | v3 | v4 |
|---|---|---|
| Services with their own photo | 12 of 131 | **131 of 131 — all unique** |
| Photos shared between services | 119 services shared 3 category pictures | 0 shared |
| Photo URLs verified live | never checked | **all 131 HEAD-checked: 130×200 on first pass, 1×404 fixed (Balloon Decoration) and re-checked 200** |
| Broken-image safety | a dead URL showed a broken tile | `ServiceImage` falls back own → category → gradient tile, so a bad link can never break a card |

## Bugs found and fixed in v4
1. **Same photo for many services** — only 12 entries in `SERVICE_IMAGES`; everything else fell back to 3 `CATEGORY_IMAGES`. Fixed: a unique Unsplash photo per service (10 proven Cloudinary originals kept), verified live.
2. **`.env.example` and `.gitignore` did not exist**, although SETUP.md told you to copy `.env.example` and CHANGES.md claimed `.gitignore` was added. Both now exist; `.gitignore` covers `node_modules/`, `dist/`, `.env*`.
3. **Cloudinary double-transform** in `lib/img.ts`: the old `!includes('/upload/f_auto')` check missed already-transformed URLs and a naive fix would strip the `/v123…/` version segment. `img()` now parses the Cloudinary URL structure properly.
4. **`ServicesContext` ready race**: `ready` started as `!isConfigured`, so on a configured build it could be `true` before the live list loaded and `RequestForm` showed "not found" for a real service. Now starts `false` when a fetch is possible and is set after the fetch (or its failure, keeping the bundled list offline).
5. **Empty `alt=""` on every photo** (Popular, Listing, Blog, RequestForm, admin): bad for screen readers and SEO. Every photo now has the service name as alt text.
6. **`window.confirm()` in Dashboard cancel** and **`window.prompt()` in WorkerDashboard decline/complete** — blocking, unusable on mobile, no styling. Both replaced with inline modals. (Admin `confirm()/prompt()` calls remain — desktop-only admin screens; noted as a follow-up, not a customer-facing bug.)
7. **ServiceListing tabs used plain `<a href>`** — full page reload on every tab click, losing scroll/search state. Now uses the SPA `Link`.
8. **No way for a guest to track a request**: v3 handed guests a request ID (`MTR-00012`) with nowhere to use it. Added `/track` + `supabase/v4_track_request.sql` (`track_request`, SECURITY DEFINER — returns a row only when code AND phone match, and returns no phone/address/email/notes).
9. **No favourites, no sorting, no share, no price/duration info, no related services, no search from a link** — all added (see README).
10. **Design was blue-only, single-column hero, marquee-only imagery** — full redesign (see README).

## Things NOT changed (deliberately)
- Database schema, RLS policies, booking flow, worker flow, admin panel logic, auth, notifications, Gemini assistant behaviour — untouched except the new `track_request()` function.
- Existing Cloudinary photos that were correct were kept (10 of them); only the missing 119 were added.
- Prices on cards are **indicative only** ("From ₹X* — *Confirmed on call"). They are category-level estimates, not quotes. If you want exact prices, edit `metaFor()` in `components/constants.tsx` or, better, add a `price_from` column in Supabase and surface it through `mapService()`.
- Ratings/reviews on cards are deterministic per-service placeholders (4.5–4.9, 38–357 reviews) labelled as typical feedback. Replace with real review data when you collect it — do not present them as verified reviews.
- Unsplash photos are hotlinked (free, no key). If you prefer full control, download them into `public/services/` and point `SERVICE_IMAGES` at local paths; `img()` already passes local paths through unchanged.

## Verification performed
- `npm run typecheck` — passes (0 errors).
- `npm run build` — passes (Vite production build, ~421 kB JS gzip 124 kB).
- `vite preview` smoke test — `/` 200, `/track` 200.
- All 131 image URLs HEAD-checked (200). One 404 found and fixed during the check.
- `img()` Cloudinary transform tested on versioned, pre-transformed and plain URLs (version segment preserved).

## Follow-ups for you (not done — need your decision)
- Admin `confirm()/prompt()` calls in `components/admin/` — replace with modals like the customer pages if admins use mobile.
- Real prices and real reviews — replace the indicative `metaFor()` values when you have them.
- Supabase: run `supabase/v4_track_request.sql` before deploying, or `/track` will error ("Could not send" → actually "Could not find" — it shows the generic failure message).
- Gemini API key was reported "denied access" in v3.1 notes — still needs a key from a new Google Cloud project if the assistant is to answer.
