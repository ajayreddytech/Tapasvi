# Tapasvi: Fasting Tracker

Track Ekadashi, festival and custom fasts, with exact sunrise and tithi timings for your location.
Sign in with Google, log each fast with its level, and watch your merit points grow.

Plain HTML, CSS and JavaScript (no build step). Data is stored in Firebase Firestore.
Deploys straight to Vercel.

## Features

- Google sign-in (Firebase Auth)
- Location picker (Toronto is the default) with a custom latitude / longitude / time zone option
- Calendar of upcoming fasts: Ekadashis (named by month), Pradosh, Sankashti, Purnima, Amavasya,
  Maha Shivaratri, Janmashtami, Karva Chauth, Ram Navami, Navaratri, and ISKCON days
  (Narasimha Chaturdashi, Guru Purnima, Gaura Purnima, Radhashtami, Nityananda Trayodashi)
- Exact times: fast starts at local sunrise, tithi start and end, and the parana (breaking fast) window
- "My fasts list": untick a fast type to remove it from your list, and add custom fasts
- Log a fast: choose the fast and a level from the dropdown and submit. Or choose "I did not fast"
- Levels of fasting with merit points, streak, and yearly totals
- Adhik (extra) months are detected and labelled

## How the dates are computed

The app calculates the Moon and Sun positions in the browser (`js/astro.js`). It then works out the
tithi (lunar day) at each sunrise for your location. Timings are accurate to roughly a few minutes.

Vrat rules differ between traditions. The app uses the common rule (the tithi at sunrise decides
the day). ISKCON / Vaishnava calendars sometimes differ by a day in edge cases. For your exact
observance, check your temple's calendar or a panchang for Toronto, such as drikpanchang.com.

## Setup (one time)

### 1. Firebase

1. Go to <https://console.firebase.google.com> and create a project (for example `tapasvi`).
2. **Authentication**: Build > Authentication > Get started > Sign-in method > enable **Google**.
3. **Firestore**: Build > Firestore Database > Create database (production mode).
4. Open the Firestore **Rules** tab and paste the contents of `firestore.rules`. Publish.
5. **Web app config**: Project settings > Your apps > add a Web app (`</>`). Copy the `firebaseConfig`
   values into `js/firebase-config.js`.
6. **Authorized domains**: Authentication > Settings > Authorized domains. Add your Vercel domain
   (for example `tapasvi.vercel.app`). `localhost` is already allowed.

### 2. Run locally

Any static server works, for example:

```bash
npx serve .
```

Open the printed URL (for example `http://localhost:3000`). ES modules do not load from `file://`.

### 3. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Framework preset: **Other**. Build command: empty. Output directory: `.` (the default).
4. Deploy. Then add the Vercel domain to Firebase Authorized domains (step 1.6).

## Project layout

```
index.html           page structure
styles.css           design
js/astro.js          sun/moon, tithi, sunrise, festival rules, levels
js/app.js            UI, Google login, Firestore reads and writes
js/firebase-config.js  your Firebase config (paste here)
firestore.rules      per-user data security
```

## Data model

- `users/{uid}`: `locationId`, `custom` (lat, lon, tz), `disabledTypes[]`, `customFasts[]`
- `fastLogs/{uid}__{fastId}`: `uid`, `fastId`, `typeId`, `name`, `date`, `status`
  (`fasted` or `not_fasted`), `levelId`, `levelName`, `points`, `loggedAt`
