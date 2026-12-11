# METRO ALL IN SERVICES (v4)

Local services marketplace for Bidar: government documents, events & catering, construction.
React 19 + TypeScript + Vite + Tailwind · Supabase (auth, Postgres, realtime, storage) · Vercel · Gemini chatbot (server side).

See **SETUP.md** to run and deploy, and **AUDIT-v4.md** for the full v3 audit — every bug found, what was fixed, and what is still open.

## What changed in v4
- **Every service has its own photo — 131 unique images, verified.** v3 had 12 photos for 131 services; the other 119 all shared the same 3 category pictures. Each photo was HEAD-checked (200 OK) and a `ServiceImage` fallback chain (own photo → category photo → gradient tile) means a bad link can never show a broken image again.
- **Full redesign:** indigo/violet/amber brand, Plus Jakarta Sans display type, search-first hero with live suggestions, photo collage, category cards with real counts, new Testimonials + FAQ sections.
- **New features:** guest **Track your request** (`/track`, request ID + mobile — new `track_request()` SQL function), **Favourites** (`/favourites`, hearts on every card, saved locally), **sorting** (popular / rating / price / A–Z), **search from the URL** (`/services?q=passport`), **share / copy link** on every card, **indicative price + duration + rating** on every card (`*Confirmed on call`), **related services** on every service page, **recently viewed**, quick-reply chips in the AI assistant.
- **Bugs fixed:** missing `.env.example` and `.gitignore` (docs claimed they existed), `ServicesContext` ready-flag race that could show "not found" while loading, Cloudinary double-transform bug in `lib/img.ts`, empty `alt=""` on all photos (now real alt text), `window.confirm()` / `window.prompt()` on Dashboard and Worker pages replaced with proper modals, SPA tab links that caused full page reloads.
- **Still honest:** no invented counters, partners or statistics. Prices are labelled indicative and confirmed on call.

## Project map
`lib/` config, router, i18n, SEO · `context/` auth, services, notifications · `components/` pages · `components/admin/` admin tabs · `supabase/` SQL · `api/chat.ts` chatbot

## Deploying v4
1. Run `supabase/v4_track_request.sql` in the Supabase SQL Editor (adds guest tracking — safe to run again).
2. Deploy as before (`npm run build` must pass; `npm run typecheck` must pass).
3. No data migration needed — existing services, bookings and workers are untouched. Admin-uploaded images still win over bundled photos.
