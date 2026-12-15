@AGENTS.md

# Habita237 — notes for AI-assisted development

Housing marketplace for Cameroon: seekers find rooms, studios, apartments, houses, villas, hotels and
guesthouses for short (nights), mid (1–6 months) and long stays, and contact owners, agencies,
authorised managers and hotels directly. French first, English second.

## Stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript (strict), Expo Router (typed routes, React Compiler on).
- Supabase: Postgres + PostGIS, Auth (phone OTP), Storage, Realtime, Edge Functions (Deno).
- TanStack Query for server state (browsing data persisted to AsyncStorage), Zustand for UI state.
- i18next + react-i18next + expo-localization. Styling: `StyleSheet` + tokens in `src/theme` (no NativeWind).

## Layout

```
src/app/                 routes only (Expo Router). Guards live in src/app/_layout.tsx (Stack.Protected)
src/features/<feature>/  api.ts (Supabase calls) · hooks.ts (TanStack Query) · components
src/components/ui/       shared UI kit (Text, Button, Chip, Input, Screen, Badge, Skeleton, …)
src/lib/                 supabase client, query client, i18n, phone (+237), format (FCFA, distance), contact links
src/locales/{fr,en}.json translations — always add a key to BOTH files (a test checks parity)
src/types/database.ts    generated: `npm run db:types` after any migration change
supabase/migrations/     schema, RLS, storage, RPCs, reference data (cities, quartiers)
supabase/functions/      Edge Functions (Deno): notify-new-message, delete-account
supabase/tests/database/ pgTAP security tests: `npm run db:test`
scripts/                 import-hotels.ts (service-role CSV import, run on your computer only)
```

## Rules that keep the app safe

- Only the **publishable/anon key** ships in the app (`EXPO_PUBLIC_SUPABASE_*`). The service-role/secret key is
  for Edge Functions and local scripts only.
- Every table has Row Level Security. Any new table needs RLS policies **and** a pgTAP test.
- Privileged actions go through `security definer` functions with `set search_path = ''` that check
  `auth.uid()` / `public.is_admin()` themselves; revoke `execute` from `anon`/`public` when sign-in is required.
- Phone numbers are never selected from `profiles` by other users: use `get_listing_contact` (signed-in only).
- Users cannot change `is_admin`, `verification_status` or `phone` (trigger `protect_profile_columns`).
- Verification and claim documents live in the private `verification-docs` bucket under `<uid>/…`.
- Curated hotels (`is_curated`) belong to an admin until claimed; never show their "verified" badge
  (`showsVerifiedBadge`).

## Conventions

- Prices are integers in XAF, displayed with `formatXAF` ("150 000 FCFA", narrow no-break space).
- Phone numbers are stored in E.164 (`+2376XXXXXXXX`); use `src/lib/phone.ts`.
- Location is `geography(Point, 4326)`; send it as `SRID=4326;POINT(lng lat)`.
- Search goes through the `search_listings` RPC (distance sort, map bounding box, filters). Build its
  arguments with `buildSearchArgs` so cache keys stay stable.
- Platform-specific files: `Component.tsx` (native) + `Component.web.tsx` (web fallback), e.g. maps.
- Keep components pure for the React Compiler: no refs or `Date.now()` read during render, no
  setState in effects for derived values (lint enforces this).

## Commands

```bash
npm start                 # Expo dev server (Expo Go or a development build)
npm run check             # lint + typecheck + unit tests (run before declaring a task done)
npm run db:start          # local Supabase in Docker (prints the local URL and keys)
npm run db:reset          # re-apply migrations + seed
npm run db:test           # pgTAP RLS tests
npm run db:types          # regenerate src/types/database.ts
```

Local demo sign-in: +237 690 000 001 (admin), 690 000 002 (verified agency), 690 000 003 (seeker); code `123456`.
