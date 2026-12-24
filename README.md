# Tapasvi

**Track your vrats. Honour your practice.**

Tapasvi shows your next Ekadashi or major festival, with exact timings for where you are. It is a
dark, installable Progressive Web App: add it to your phone's home screen and it opens full screen,
like a native app.

*Tapasvi* means one who practises *tapas*, disciplined spiritual austerity.

## What you see

- **One fast at a time.** The home screen shows only the next Ekadashi or festival, with its date,
  a live countdown, the time to start the fast at sunrise, and the parana (breaking-fast) window.
- **A short story and phala** for every Ekadashi and festival: two lines on the story and the spiritual
  merit (phala) of observing it.
- **Levels of fasting.** Nirjala, Jala, Phalahar, Ekbhukta, Anna-tyag and Sankalp. Pick one and log
  whether you fasted. Each level earns merit points.
- **Location.** Uses your phone's GPS by default, so timings follow you when you travel. In Settings you
  can pick a city, or enter coordinates and a time zone.
- **Settings.** Open the menu to see who is signed in, change your location, see your progress
  (Ekadashi streak, merit points, fasts kept), install the app, or sign out.

**Festivals covered:** Maha Shivaratri, Holi, Ram Navami, Hanuman Jayanti, Chaitra and Sharad
Navaratri, Raksha Bandhan, Krishna Janmashtami, Ganesh Chaturthi, Dussehra, Karva Chauth and Diwali.
Plus all 24 Ekadashis, with the names given by Purnimanta (North Indian / ISKCON) months.

## How the dates are calculated

The Moon and Sun positions are computed in the browser (`src/lib/astro.js`). All fasts follow ISKCON
(Gaudiya Vaishnava) observance, worked out for your location:

- **Ekadashi:** kept on a day when Ekadashi prevails at sunrise and is already present at arunodaya
  (72 minutes before sunrise). If that holds on two sunrises in a row, the second day is kept. If
  Ekadashi is not pure, or ends before a sunrise, the fast falls on the Dwadashi day (Mahadwadashi).
- **Fast start:** sunrise on the observed day.
- **Parana:** after sunrise on the next day and after Hari-vasara (the first quarter of Dwadashi).
  It must be within Dwadashi; the end time is the end of Dwadashi.
- **Festivals:** Maha Shivaratri and Krishna Janmashtami follow the tithi at midnight, Ram Navami the
  tithi at noon, and the rest the tithi at sunrise. Parana for festivals is the next day after sunrise.

Sunrise and tithi boundaries are accurate to a few minutes. ISKCON's Gaurabda (GCAL) calendar is the
reference, so confirm exact dates with your temple's calendar. Festival rules are not yet verified
against a source, and the Vyanjuli and Paksha-vardhini Mahadwadashi cases are not applied.

## Tech

- **Next.js 15** (App Router) and **React 19**, with **TypeScript**
- **Tailwind CSS** for styling, **Framer Motion** for animation
- **Firebase** Google sign-in (Auth) and Firestore for your saved location and logs
- **PWA**: web app manifest, maskable icons, and a service worker (`public/sw.js`) that caches the app
  shell so it opens quickly, even with a weak signal

## Run it locally

Requires Node.js 18.18 or later.

```bash
npm install
npm run dev
```

Open the printed URL (usually `http://localhost:3000`). Sign-in needs that origin listed under Firebase
Authentication → Authorized domains (`localhost` is allowed by default).

## Firebase setup (one time)

1. Create a project at <https://console.firebase.google.com> (the app uses `tapasvi-91c28`).
2. **Authentication:** Build → Authentication → Sign-in method → enable **Google**.
3. **Firestore:** Build → Firestore Database → Create database.
4. **Rules:** open the Firestore **Rules** tab, paste the contents of `firestore.rules`, and publish.
5. **Web config:** the config lives in `src/lib/firebase-config.ts`. These values are public identifiers.
   Security comes from `firestore.rules`.
6. **Authorized domains:** Authentication → Settings → Authorized domains. Add your Vercel domain.
7. **Sign-in handler:** `next.config.mjs` serves Firebase's sign-in handler from your own domain, so
   installed apps keep the sign-in. In Google Cloud Console → APIs & Services → Credentials, open the
   **Web client (auto created by Firebase)** and add `https://<your-domain>/__/auth/handler` under
   **Authorized redirect URIs**. Google shows `redirect_uri_mismatch` if this is missing.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Next.js**. Leave the build command and output directory at their defaults.
4. No environment variables are needed.
5. Deploy, then add the Vercel domain under Firebase Authentication → Authorized domains.

## Install it on your phone

- **Android (Chrome):** open the site, tap **Install** in the top bar (or the browser menu →
  **Install app**). It appears on your home screen and opens full screen.
- **iPhone (Safari):** open the site, tap **Share → Add to Home Screen**. Open it from the home screen.
- **Desktop (Chrome, Edge):** click the install icon in the address bar.

## Project layout

```
src/
  app/
    layout.tsx            metadata, viewport, dark theme colour
    page.tsx              client-only entry point
    globals.css           Tailwind base and component classes
  components/
    Home.tsx              app shell: loading, sign-in or the fast card
    FastCard.tsx          the next fast: timings, lore, level and logging
    SettingsSheet.tsx     account, location, progress, install, sign out
    Topbar.tsx            brand, install button, menu button
    LoginView.tsx         sign-in screen
    Background.tsx        glow orbs and starfield
    Starfield.tsx         animated star canvas
    Moon.tsx, Toast.tsx, ServiceWorker.tsx
  lib/
    store.tsx             auth, location, logs and the next-fast calculation
    astro.js              sun, moon, tithi, sunrise and festival rules
    lore.js               two-line story and phala for each fast
    location.ts           GPS detection and location resolution
    cities.ts             city presets
    firebase.ts           Firebase app, auth and Firestore
    firebase-config.ts    Firebase web config
    types.ts              shared types
public/
  manifest.json           installable app manifest
  sw.js                   offline service worker
  icons/                  app icons (192, 512, maskable, Apple touch)
firestore.rules           per-user data security
```

## Data model

- `users/{uid}`: `locationId` (`auto`, a city id, or `custom`) and `custom` (`lat`, `lon`, `tz`)
- `fastLogs/{uid}__{fastId}`: `uid`, `fastId`, `typeId`, `name`, `date`, `status`
  (`fasted` or `not_fasted`), `levelId`, `levelName`, `points`, `loggedAt`

Each user can read and write only their own documents, as enforced by `firestore.rules`.
