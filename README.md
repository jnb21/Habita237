# Habita237

Trouvez un logement au Cameroun, directement auprès des propriétaires, agences, gestionnaires et hôtels.
Find a home in Cameroon, directly from owners, agencies, managers and hotels.

Courts séjours (à la nuit), moyens séjours (1 à 6 mois) et longs séjours (bail). Application Android/iOS en français et en anglais.

| Accueil | Recherche | Annonce | Messages |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/01-home-fr.png) | ![Search](docs/screenshots/03-search-fr.png) | ![Listing](docs/screenshots/05-listing-fr.png) | ![Chat](docs/screenshots/10-chat-fr.png) |

| Publier | Emplacement | Mes annonces | Account (EN) |
| --- | --- | --- | --- |
| ![Publish](docs/screenshots/07-publish-type-fr.png) | ![Location](docs/screenshots/08-publish-location-fr.png) | ![My listings](docs/screenshots/09-my-listings-fr.png) | ![Account](docs/screenshots/12-account-en.png) |

_Screenshots come from the web build with demo data; on phones the Map tab and the location step show a real map._

## Features

- **Near you, fast:** the home screen starts from where you are ("Akwa, Douala"), with categories, quick filters
  (per night / per month, price, furnished, verified), carousels and a feed sorted by distance.
- **Map** with price pins and a card carousel that follows the map as you move it.
- **Fast search** across neighbourhoods, cities and listings, accent-insensitive ("yaounde" finds Yaoundé).
- **Listings** with photos, prices per night and/or per month, months in advance and deposit, amenities
  (water, prepaid meter, generator, security…), and the publisher's profile.
- **Contact** by WhatsApp (pre-filled message), phone call, or in-app chat with push notifications.
- **Publish** in five steps: type, location pin, price and terms, details, photos (compressed to save data).
- **Trust:** Verified badge after document review, report button, admin queues, and existing hotels
  listed by the team that hotel owners can claim.
- Sign-in by SMS code (+237), account deletion, privacy policy and terms (drafts).

## Run it on your computer

You need Node.js 22, and Docker Desktop for the local database.

```bash
npm install
```

Start the local Supabase (database, auth, storage) with demo data:

```bash
npm run db:start
```

Copy `.env.example` to `.env` and paste the **API URL** and **Publishable key** that `db:start` printed:

```bash
cp .env.example .env
```

Start the app, then open it with Expo Go on your phone (scan the QR code) or press `w` for the web version:

```bash
npm start
```

Demo accounts (local only, code `123456`): **690 000 001** admin · **690 000 002** verified agency "Immo Wouri" · **690 000 003** home seeker.

> On a real phone, `127.0.0.1` is the phone itself. Use your computer's local IP address in `.env`
> (for example `http://192.168.1.20:54321`), or use a hosted Supabase project.

## Put it online

### 1. Supabase project

1. Create a project on supabase.com (the free plan is enough to start).
2. Link it and push the database: `npx supabase login`, then `npx supabase link`, then `npx supabase db push`.
   Do **not** run `seed.sql` in production: it only contains demo data.
3. Deploy the Edge Functions: `npx supabase functions deploy notify-new-message` and
   `npx supabase functions deploy delete-account`.
4. Put the project URL and **publishable key** (Project Settings → API keys) in your `.env` / EAS environment.
   Never put the secret / service-role key in the app.

### 2. SMS sign-in

In Supabase: Authentication → Sign In / Providers → Phone. Connect an SMS provider (for example Twilio Verify)
and check that it delivers to Cameroonian numbers (MTN, Orange). While you test, add **test phone numbers** with a
fixed code there, so no SMS is sent.

### 3. Make yourself admin

Sign in once in the app, then in Supabase → Table Editor → `profiles`, set `is_admin = true` on your row.
The **Admin** entry then appears in Account (verifications, reports, hotel claims, add a hotel).

### 4. Add existing hotels

One by one: Account → Admin → **Add an existing hotel**. Many at once: fill a CSV like
[`scripts/hotels.example.csv`](scripts/hotels.example.csv) with information you collected yourself (by hand or from
each hotel's own public information — not copied from booking sites), then run the import on your computer:

```bash
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=your-secret-key npm run import:hotels -- hotels.csv --dry-run
```

Remove `--dry-run` to insert. Hotels already present are skipped. Hotel owners can then claim their page.

### 5. Build the app (EAS)

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

Add your environment variables in expo.dev (project → Environment variables): `EXPO_PUBLIC_SUPABASE_URL`,
`EXPO_PUBLIC_SUPABASE_KEY`, `GOOGLE_MAPS_ANDROID_API_KEY` (Google Cloud → Maps SDK for Android, restricted to
`cm.habita237.app`), and `EAS_PROJECT_ID`.

An installable Android APK for testers:

```bash
npx eas-cli@latest build --profile preview --platform android
```

Store builds use `--profile production`; send updates without a new store release with
`npx eas-cli@latest update --channel production`. Push notifications need a development or store build
(not Expo Go) and an EAS project id.

## Before launch

- Have the privacy policy and terms (`src/features/legal/content.ts`) reviewed, and fill in the company details.
  Cameroon's 2024 personal data protection law applies.
- Replace the app icon and splash image in `assets/images/`.
- Decide how long verification documents are kept, and delete them after review.

## Development

```bash
npm run check     # lint, typecheck, unit tests
npm run db:test   # database security tests (RLS)
npm run db:types  # regenerate TypeScript types after changing a migration
```

Project conventions for people and AI assistants are in [CLAUDE.md](CLAUDE.md). CI runs all checks on every pull request.
