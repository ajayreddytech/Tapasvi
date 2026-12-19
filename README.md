# Tapasvi

**Track your vrats. Honour your practice.**

Tapasvi is a fasting tracker for Ekadashi, festival and custom fasts. It shows the exact day and
local timings for your city, lets you log each fast at the level you kept, and tracks your progress
over time.

Name: *Tapasvi* means one who practises *tapas*, disciplined spiritual austerity.

## The problem

Fasting observances in the Hindu and ISKCON traditions follow the lunar calendar. The exact day
depends on sunrise and the lunar day (tithi) in *your* city, and it differs between traditions.
Most people find dates in a general calendar that ignores their location, and nothing records
what they actually kept.

## The solution

- **Location-accurate timings.** Sunrise, tithi start and end, and the parana (breaking-fast)
  window are calculated for your city. Toronto is the default, and you can enter any latitude,
  longitude and time zone.
- **Runs entirely in the browser.** The astronomy engine is in `js/astro.js`. It needs no paid
  API and no server, so it is fast and works offline once loaded.
- **Named days, not just dates.** Each Ekadashi carries its name (Nirjala, Devshayani, Vaikuntha
  and so on). Extra (adhik) months are detected and labelled.
- **Levels of fasting.** Nirjala, Jala, Phalahar, Ekbhukta, Anna-tyag and Sankalp. Each level
  earns merit points, so progress is visible.
- **Your list, your rules.** Untick any fast type you do not observe. Add custom fasts of your own.
- **Private by design.** Google sign-in, and Firestore rules that let each user read and write only
  their own data.

## Features at a glance

| Area | What you get |
| --- | --- |
| Calendar | Ekadashi, Pradosh, Sankashti, Purnima, Amavasya, Maha Shivaratri, Janmashtami, Karva Chauth, Ram Navami, Navaratri, ISKCON days |
| Timings | Fast-from sunrise, tithi window, parana window ending at Dwadashi |
| Logging | Pick a fast and a level, then submit, or record "did not fast" |
| Progress | Total fasts, yearly count, Ekadashi streak, merit points |
| Tech | HTML, CSS, JavaScript; Firebase Auth and Firestore; deployed on Vercel |

## Run it yourself

1. **Firebase.** Create a project, enable Google sign-in, create a Firestore database, and publish
   `firestore.rules`. Paste your web config into `js/firebase-config.js`.
2. **Local.** Run `npx serve .` and open the printed URL. ES modules need an HTTP server, not `file://`.
3. **Deploy.** Import the repo into Vercel with preset *Other*, no build command, and no
   environment variables. Then add your Vercel domain under Firebase → Authentication →
   Authorized domains.

## A note on accuracy

Timings are accurate to a few minutes. Rules vary between traditions (Smarta, ISKCON / Vaishnava),
and in edge cases they can differ by a day. Check your temple's calendar or a Toronto panchang
(such as drikpanchang.com) for the exact observance.

## Project layout

```
index.html              page
styles.css              design
js/astro.js             sun, moon, tithi, sunrise, festival rules, levels
js/app.js               UI, Google login, Firestore reads and writes
js/firebase-config.js   Firebase web config
firestore.rules         per-user data security
```

## Data model

- `users/{uid}`: location, disabled fast types, custom fasts
- `fastLogs/{uid}__{fastId}`: one entry per fast, with status, level and points
