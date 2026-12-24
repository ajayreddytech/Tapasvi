// Tapasya calendar engine.
// Computes lunar tithis (Ekadashi, Purnima, etc.), sunrise, and the Hindu
// month names (Purnimanta, as used in North India / ISKCON) from first principles.
// Accuracy: moon/sun positions ~0.02 deg, so tithi boundaries are typically within
// a few minutes. Still, always cross-check with your temple / a panchang for the
// exact vrat day, since sect rules (Smarta vs Vaishnava) can differ by a day.

const DAY = 86400000;
const DEG = Math.PI / 180;
const norm360 = (x) => ((x % 360) + 360) % 360;
const jdFromMs = (ms) => ms / DAY + 2440587.5;

function sunLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * DEG;
  return norm360(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));
}

function moonLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const Lp = norm360(218.3164477 + 481267.88123421 * T);
  const D = norm360(297.8501921 + 445267.1114034 * T) * DEG;
  const M = norm360(357.5291092 + 35999.0502909 * T) * DEG;
  const Mp = norm360(134.9633964 + 477198.8675055 * T) * DEG;
  const F = norm360(93.272095 + 483202.0175233 * T) * DEG;
  const lon =
    Lp +
    6.288774 * Math.sin(Mp) +
    1.274027 * Math.sin(2 * D - Mp) +
    0.658314 * Math.sin(2 * D) +
    0.213618 * Math.sin(2 * Mp) -
    0.185116 * Math.sin(M) -
    0.114332 * Math.sin(2 * F) +
    0.058793 * Math.sin(2 * D - 2 * Mp) +
    0.057066 * Math.sin(2 * D - M - Mp) +
    0.053322 * Math.sin(2 * D + Mp) +
    0.045758 * Math.sin(2 * D - M) -
    0.040923 * Math.sin(M - Mp) -
    0.03472 * Math.sin(D) -
    0.030383 * Math.sin(M + Mp) +
    0.015327 * Math.sin(2 * D - 2 * F);
  return norm360(lon);
}

// Lahiri ayanamsa: converts tropical longitude to the sidereal (Vedic) zodiac.
function ayanamsa(jd) {
  const years = (jd - 2451545.0) / 365.25;
  return 23.853056 + 0.0139694 * years;
}

// Elongation of moon from sun, 0..360. Tithi = floor(elong / 12) + 1.
function elongation(ms) {
  const jd = jdFromMs(ms);
  return norm360(moonLongitude(jd) - sunLongitude(jd));
}
const tithiAt = (ms) => Math.floor(elongation(ms) / 12) + 1;

// Sidereal zodiac sign index 0..11 (0 = Mesha/Aries).
function siderealSignAt(ms) {
  const jd = jdFromMs(ms);
  return Math.floor(norm360(sunLongitude(jd) - ayanamsa(jd)) / 30);
}

// Build consecutive tithi intervals in [fromMs, toMs].
function buildTithiIntervals(fromMs, toMs) {
  const step = 3600000; // 1 hour; tithis last ~20-26 hours so none are skipped
  const out = [];
  let t = fromMs;
  let cur = tithiAt(t);
  let curStart = t;
  while (t < toMs) {
    const nt = Math.min(t + step, toMs);
    const n = tithiAt(nt);
    if (n !== cur) {
      // bisect for the instant the tithi changes between t and nt
      let lo = t, hi = nt;
      for (let i = 0; i < 26 && hi - lo > 1000; i++) {
        const mid = (lo + hi) / 2;
        if (tithiAt(mid) === cur) lo = mid;
        else hi = mid;
      }
      const boundary = (lo + hi) / 2;
      out.push({ tithi: cur, start: curStart, end: boundary });
      cur = n;
      curStart = boundary;
    }
    t = nt;
  }
  out.push({ tithi: cur, start: curStart, end: toMs });
  return out;
}

// Sunrise (NOAA algorithm) for the UTC day that starts at utcMidnightMs.
function sunriseUTC(utcMidnightMs, lat, lon) {
  const jd = jdFromMs(utcMidnightMs);
  const T = (jd - 2451545.0) / 36525;
  const L0 = norm360(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * DEG;
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    Math.sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * M) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * M) * 0.000289;
  const trueLong = L0 + C;
  const omega = (125.04 - 1934.136 * T) * DEG;
  const appLong = (trueLong - 0.00569 - 0.00478 * Math.sin(omega)) * DEG;
  const meanObliq =
    (23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60) * DEG;
  const obliq = meanObliq + 0.00256 * Math.cos(omega) * DEG;
  const decl = Math.asin(Math.sin(obliq) * Math.sin(appLong));
  const y = Math.tan(obliq / 2) ** 2;
  const L0r = L0 * DEG;
  const eqTime =
    4 /
    DEG *
    (y * Math.sin(2 * L0r) -
      2 * e * Math.sin(M) +
      4 * e * y * Math.sin(M) * Math.cos(2 * L0r) -
      0.5 * y * y * Math.sin(4 * L0r) -
      1.25 * e * e * Math.sin(2 * M));
  const latR = lat * DEG;
  const cosHA =
    Math.cos(90.833 * DEG) / (Math.cos(latR) * Math.cos(decl)) -
    Math.tan(latR) * Math.tan(decl);
  if (cosHA > 1 || cosHA < -1) return NaN; // polar day / night
  const ha = Math.acos(cosHA) / DEG;
  const solarNoonMin = 720 - 4 * lon - eqTime;
  const sunriseMin = solarNoonMin - 4 * ha;
  return utcMidnightMs + sunriseMin * 60000;
}

const localDateFmtCache = {};
function localDateStr(ms, tz) {
  if (!localDateFmtCache[tz]) {
    localDateFmtCache[tz] = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    });
  }
  return localDateFmtCache[tz].format(new Date(ms)); // YYYY-MM-DD
}

function addDaysStr(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
export const addDays = addDaysStr;

// Sunrise instant whose local date (in loc.tz) equals dateStr.
function sunriseForLocalDate(dateStr, loc) {
  const [y, m, d] = dateStr.split('-').map(Number);
  for (const off of [0, -1, 1]) {
    const sr = sunriseUTC(Date.UTC(y, m - 1, d + off), loc.lat, loc.lon);
    if (!Number.isNaN(sr) && localDateStr(sr, loc.tz) === dateStr) return sr;
  }
  return null;
}

// Offset of a time zone from UTC at instant ms, in milliseconds.
function tzOffsetMs(ms, tz) {
  const p = {};
  for (const part of new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ms))) p[part.type] = part.value;
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUTC - Math.floor(ms / 1000) * 1000;
}

// The instant at local hour hh (0-23) on calendar date dateStr in tz.
function localTimeMs(dateStr, hh, tz) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh);
  const off1 = tzOffsetMs(guess, tz);
  return guess - tzOffsetMs(guess - off1, tz);
}

// ISKCON (Gaudiya Vaishnava) observance rules.
// Arunodaya, the pre-dawn moment that tests whether Ekadashi is pure (suddha),
// is taken as 72 minutes before sunrise.
const ARUNODAYA_MS = 72 * 60000;

// Ekadashi is kept on a day when Ekadashi prevails at sunrise and is already present
// at arunodaya (a "pure" Ekadashi). If Ekadashi is pure on two sunrises in a row, the
// second day is kept. If no day is pure (Ekadashi begins after arunodaya, or it lies
// wholly between two sunrises), the fast falls on the first day whose sunrise comes
// after Ekadashi has ended: Unmilani Mahadwadashi, fasted on the Dwadashi day.
function iskconEkadashiDay(iv, loc) {
  const d0 = localDateStr(iv.start, loc.tz);
  const last = addDaysStr(localDateStr(iv.end, loc.tz), 1);
  const days = [];
  for (let ds = d0; ds <= last; ds = addDaysStr(ds, 1)) {
    const sr = sunriseForLocalDate(ds, loc);
    days.push(sr == null
      ? null
      : {
          date: ds,
          sunrise: sr,
          pure: tithiAt(sr) === iv.tithi && tithiAt(sr - ARUNODAYA_MS) === iv.tithi,
        });
  }
  for (let k = 0; k < days.length; k++) {
    const a = days[k];
    if (!a || !a.pure) continue;
    const b = days[k + 1];
    if (b && b.pure) continue; // run of pure days: keep the last one
    return { date: a.date, sunrise: a.sunrise };
  }
  const after = days.find((d) => d && d.sunrise >= iv.end);
  if (after) return { date: after.date, sunrise: after.sunrise };
  return { date: d0, sunrise: sunriseForLocalDate(d0, loc) };
}

// Parana (breaking the fast) for Ekadashi and Mahadwadashi: after sunrise on the day
// after the fast, and not during Hari-vasara (the first quarter of the Dwadashi
// tithi). It must fall within that Dwadashi; if Dwadashi ends first, there is no end time.
const HARI_VASARA_FRACTION = 0.25;
function ekadashiParana(observed, t, intervals, loc) {
  const pSr = sunriseForLocalDate(addDaysStr(observed.date, 1), loc);
  const dw = intervals.find((x) => x.tithi === t + 1 && x.end > observed.sunrise);
  if (!dw) return { from: pSr, by: null };
  const hariVasaraEnd = dw.start + (dw.end - dw.start) * HARI_VASARA_FRACTION;
  const from = Math.max(pSr, hariVasaraEnd);
  return { from, by: dw.end > from ? dw.end : null };
}

// Festival observance day: the day whose anchor time falls inside the tithi.
// Anchor = def.anchor (local hour: 0 = midnight, 12 = noon) or, if unset, sunrise.
function observeFestival(iv, def, loc) {
  if (def.anchor === undefined) {
    const d0 = localDateStr(iv.start, loc.tz);
    const d1 = localDateStr(iv.end, loc.tz);
    for (let ds = d0; ds <= d1; ds = addDaysStr(ds, 1)) {
      const sr = sunriseForLocalDate(ds, loc);
      if (sr != null && sr >= iv.start && sr <= iv.end) return { date: ds, sunrise: sr };
    }
    return { date: d0, sunrise: sunriseForLocalDate(d0, loc) };
  }
  const d0 = addDaysStr(localDateStr(iv.start, loc.tz), -1);
  const d1 = localDateStr(iv.end, loc.tz);
  for (let ds = d0; ds <= d1; ds = addDaysStr(ds, 1)) {
    const at = localTimeMs(ds, def.anchor, loc.tz);
    if (at >= iv.start && at < iv.end) return { date: ds, sunrise: sunriseForLocalDate(ds, loc) };
  }
  // No anchor instant inside this tithi (possible for short tithis): use sunrise.
  return observeFestival(iv, { ...def, anchor: undefined }, loc);
}

// Hindu month names, index = Amanta month that ends with the new moon in that sign.
// Mesha->Chaitra ... Meena->Phalguna.
export const MONTHS = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashvina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
];

// Named Ekadashis, keyed by Purnimanta month (North Indian / ISKCON naming).
const EK_SHUKLA = [
  'Kamada', 'Mohini', 'Nirjala', 'Devshayani', 'Putrada', 'Parivartini',
  'Papankusha', 'Prabodhini', 'Mokshada', 'Pausha Putrada', 'Jaya', 'Amalaki',
];
const EK_KRISHNA = [
  'Papamochani', 'Varuthini', 'Apara', 'Yogini', 'Kamika', 'Aja',
  'Indira', 'Ramaa', 'Utpanna', 'Saphala', 'Shattila', 'Vijaya',
];

// Fast / festival definitions. month/paksha are optional filters.
// paksha: 'S' = Shukla (waxing), 'K' = Krishna (waning). month: Purnimanta month index.
export const FAST_DEFS = [
  { id: 'ekadashi', name: 'Ekadashi', category: 'Ekadashi', tithis: [11, 26] },
  { id: 'ram-navami', name: 'Ram Navami', category: 'Festival', tithis: [9], month: 0, paksha: 'S', anchor: 12 },
  { id: 'janmashtami', name: 'Krishna Janmashtami', category: 'Festival', tithis: [23], month: 5, paksha: 'K', anchor: 0 },
  // ISKCON fasting days (from ISKCON calendars): fast till dusk, till noon, and till Dwadashi parana.
  { id: 'narasimha', name: 'Narasimha Chaturdashi', category: 'Festival', tithis: [14], month: 1, paksha: 'S' },
  { id: 'radhashtami', name: 'Radhashtami', category: 'Festival', tithis: [8], month: 5, paksha: 'S' },
  { id: 'advaita', name: 'Advaita Acharya Appearance', category: 'Festival', tithis: [7], month: 10, paksha: 'S' },
  { id: 'nityananda', name: 'Nityananda Trayodashi', category: 'Festival', tithis: [13], month: 10, paksha: 'S' },
  { id: 'varaha-dwadashi', name: 'Varaha Dwadashi', category: 'Festival', tithis: [12], month: 10, paksha: 'S' },
  { id: 'vamana-dwadashi', name: 'Vamana Dwadashi', category: 'Festival', tithis: [12], month: 5, paksha: 'S' },
  { id: 'gaura-purnima', name: 'Gaura Purnima', category: 'Festival', tithis: [15], month: 11, paksha: 'S' },
  { id: 'balarama', name: 'Balarama Jayanti', category: 'Festival', tithis: [15], month: 4, paksha: 'S' },
  { id: 'govardhan-puja', name: 'Govardhan Puja', category: 'Festival', tithis: [1], month: 7, paksha: 'S' },
];

export const FAST_LEVELS_TITLE = 'Upavāsa Stara';

// Fasting levels, from strictest to lightest. Points feed the progress score.
export const FAST_LEVELS = [
  { id: 'nirjala', name: 'Nirjala', points: 8, desc: 'A gentle, complete rest from food and water, for those who feel called to it.' },
  { id: 'jala', name: 'Jala', points: 7, desc: 'Only water, a calm way to rest the body and quiet the mind.' },
  { id: 'herbal-tea', name: 'Kashaya', points: 6, desc: 'Warm herbal teas with lemon and honey, soothing and light.' },
  { id: 'liquids-juices', name: 'Rasa', points: 5, desc: 'Fresh liquids and juices, nourishing and easy on the body.' },
  { id: 'dairy', name: 'Ksheera', points: 4, desc: 'Milk, yogurt, lassi and buttermilk, gentle and cooling.' },
  { id: 'fruits', name: 'Phalahar', points: 3, desc: 'Fresh fruit as your main food, sweet and simple.' },
  { id: 'nakta', name: 'Nakta', points: 2, desc: 'One gentle vrat meal in the evening, after sunset.' },
  { id: 'ekbhukta', name: 'Ekbhukta', points: 2, desc: 'One comforting vrat meal, at any time of day that suits you.' },
  { id: 'ekadashi-food', name: 'Vratahar', points: 1, desc: 'Enjoy vrat food as often as you like through the day.' },
  { id: 'no-fast', name: 'Anupavasa', points: 0, desc: 'Today is a wonderful chance to earn real spiritual benefit with very little effort. Choose any Ekādaśī food you enjoy, and let this simple observance add to your Spiritual credits.' },
];

// Credit line for a level. Anupavasa earns 0, so it is encouraged rather than shown as +0.
export const creditsLabel = (points) => (points > 0 ? `+${points} Spiritual credits` : 'Get immense spiritual credits');

/**
 * Returns all fast occurrences whose observed day falls in [startDate, startDate + days).
 * loc = { lat, lon, tz }. startDate = 'YYYY-MM-DD' in loc.tz.
 */
export function getOccurrences(loc, startDate, days) {
  // Start 40 days early so the previous new moon is available for adhik-month detection.
  const fromMs = Date.UTC(...startDate.split('-').map((v, i) => (i === 1 ? v - 1 : +v))) - 40 * DAY;
  const toMs = fromMs + (days + 46) * DAY;
  const intervals = buildTithiIntervals(fromMs, toMs);

  // New moons (end of each tithi 30) close each Amanta month.
  const nmEnds = intervals.filter((iv) => iv.tithi === 30).map((iv) => iv.end);
  const nmSigns = nmEnds.map(siderealSignAt);
  // A month with no sankranti (sun stays in the same sign) is an adhik (extra) month.
  const nmAdhik = nmSigns.map((s, k) => k > 0 && s === nmSigns[k - 1]);

  // Walk backwards: attach the next new moon (index) to every interval.
  let nmIdx = -1; // -1 = no next new moon inside the computed range
  for (let i = intervals.length - 1; i >= 0; i--) {
    if (intervals[i].tithi === 30) nmIdx = nmEnds.indexOf(intervals[i].end);
    intervals[i].nmIdx = nmIdx;
  }

  const lastDate = addDaysStr(startDate, days);
  const out = [];
  for (let i = 0; i < intervals.length; i++) {
    const iv = intervals[i];
    if (iv.nmIdx < 1) continue;
    const t = iv.tithi;
    const paksha = t <= 15 ? 'S' : 'K';
    const k = iv.nmIdx;
    const adhik = nmAdhik[k];
    const amanta = nmSigns[k];
    // Adhik months take the name of the regular month that follows them.
    const baseMonth = adhik ? (amanta + 1) % 12 : amanta;
    const displayMonth = paksha === 'S' ? baseMonth : (baseMonth + 1) % 12; // Purnimanta naming

    for (const def of FAST_DEFS) {
      if (!def.tithis.includes(t)) continue;
      if (def.paksha && def.paksha !== paksha) continue;
      if (def.month !== undefined && def.month !== displayMonth) continue;
      // Named festivals are observed in the nija (regular) month, not the adhik one.
      if (adhik && def.id !== 'ekadashi') continue;

      const observed = def.id === 'ekadashi'
        ? iskconEkadashiDay(iv, loc)
        : observeFestival(iv, def, loc);
      if (observed.date < startDate || observed.date > lastDate) continue;

      let name = def.name;
      let loreKey = def.id;
      if (def.id === 'ekadashi') {
        if (adhik) {
          // Purushottama (adhik) month: Shukla = Padmini, Krishna = Parama Ekadashi.
          name = paksha === 'S' ? 'Padmini Ekadashi' : 'Parama Ekadashi';
          loreKey = 'adhik';
        } else {
          const base = paksha === 'S' ? EK_SHUKLA[displayMonth] : EK_KRISHNA[displayMonth];
          name = `${base} Ekadashi`;
          loreKey = base;
        }
      }

      const parana = def.id === 'ekadashi'
        ? ekadashiParana(observed, t, intervals, loc)
        : { from: sunriseForLocalDate(addDaysStr(observed.date, 1), loc), by: null };
      out.push({
        id: `${def.id}-${observed.date}`,
        typeId: def.id,
        category: def.category,
        name,
        date: observed.date,
        month: adhik ? `Adhik ${MONTHS[baseMonth]}` : MONTHS[displayMonth],
        adhik,
        paksha: paksha === 'S' ? 'Shukla' : 'Krishna',
        tithiStart: iv.start,
        tithiEnd: iv.end,
        fastFrom: observed.sunrise,
        paranaFrom: parana.from,
        paranaBy: parana.by, // end of Dwadashi, when it is still running after parana starts
        isEkadashi: def.id === 'ekadashi',
        loreKey,
      });
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));
  return out;
}

export function formatTime(ms, tz) {
  if (ms == null || Number.isNaN(ms)) return '—';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(new Date(ms));
}

export function formatDay(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-CA', {
    weekday: 'long', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

export function todayInTz(tz) {
  return localDateStr(Date.now(), tz);
}
