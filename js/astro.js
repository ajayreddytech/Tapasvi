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
  { id: 'pradosh', name: 'Pradosh Vrat', category: 'Shiva', tithis: [13, 28] },
  { id: 'sankashti', name: 'Sankashti Chaturthi', category: 'Ganesha', tithis: [19], paksha: 'K' },
  { id: 'purnima', name: 'Purnima Vrat', category: 'Monthly', tithis: [15] },
  { id: 'amavasya', name: 'Amavasya Vrat', category: 'Monthly', tithis: [30] },
  { id: 'shivaratri', name: 'Maha Shivaratri', category: 'Festival', tithis: [29], month: 11, paksha: 'K' },
  { id: 'janmashtami', name: 'Krishna Janmashtami', category: 'Festival', tithis: [23], month: 5, paksha: 'K' },
  { id: 'karva-chauth', name: 'Karva Chauth', category: 'Festival', tithis: [19], month: 7, paksha: 'K' },
  { id: 'ram-navami', name: 'Ram Navami', category: 'Festival', tithis: [9], month: 0, paksha: 'S' },
  { id: 'navaratri-chaitra', name: 'Chaitra Navaratri (begins)', category: 'Festival', tithis: [1], month: 0, paksha: 'S' },
  { id: 'navaratri-sharad', name: 'Sharad Navaratri (begins)', category: 'Festival', tithis: [1], month: 6, paksha: 'S' },
  { id: 'narasimha', name: 'Narasimha Chaturdashi', category: 'ISKCON', tithis: [14], month: 1, paksha: 'S' },
  { id: 'guru-purnima', name: 'Guru Purnima (Vyasa Puja)', category: 'ISKCON', tithis: [15], month: 3, paksha: 'S' },
  { id: 'gaura-purnima', name: 'Gaura Purnima', category: 'ISKCON', tithis: [15], month: 11, paksha: 'S' },
  { id: 'radhashtami', name: 'Radhashtami', category: 'ISKCON', tithis: [8], month: 5, paksha: 'S' },
  { id: 'nityananda', name: 'Nityananda Trayodashi', category: 'ISKCON', tithis: [28], month: 10, paksha: 'K' },
];

// Fasting levels, from strictest to lightest. Points feed the progress score.
export const FAST_LEVELS = [
  { id: 'nirjala', name: 'Nirjala', points: 5, desc: 'No food and no water. The strictest level.' },
  { id: 'jala', name: 'Jala', points: 4, desc: 'Water only (no food).' },
  { id: 'phalahar', name: 'Phalahar', points: 3, desc: 'Fruits, milk, nuts and water. No grains or beans.' },
  { id: 'ekbhukta', name: 'Ekbhukta', points: 3, desc: 'One simple meal, with no grains or beans.' },
  { id: 'anna-tyag', name: 'Anna-tyag', points: 2, desc: 'No grains or beans, other foods allowed.' },
  { id: 'sankalp', name: 'Sankalp (light)', points: 1, desc: 'Mindful fast: no onion, garlic, meat, alcohol.' },
];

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

    // Observed day = first sunrise falling inside the tithi; else the day it starts.
    let observed = null;
    const d0 = localDateStr(iv.start, loc.tz);
    const d1 = localDateStr(iv.end, loc.tz);
    for (let ds = d0; ds <= d1; ds = addDaysStr(ds, 1)) {
      const sr = sunriseForLocalDate(ds, loc);
      if (sr != null && sr >= iv.start && sr <= iv.end) {
        observed = { date: ds, sunrise: sr };
        break;
      }
      if (ds === d1) break;
    }
    if (!observed) {
      const sr = sunriseForLocalDate(d0, loc);
      observed = { date: d0, sunrise: sr };
    }
    if (observed.date < startDate || observed.date > lastDate) continue;

    for (const def of FAST_DEFS) {
      if (!def.tithis.includes(t)) continue;
      if (def.paksha && def.paksha !== paksha) continue;
      if (def.month !== undefined && def.month !== displayMonth) continue;
      // Named festivals are observed in the nija (regular) month, not the adhik one.
      if (adhik && def.id !== 'ekadashi') continue;

      let name = def.name;
      if (def.id === 'ekadashi') {
        if (adhik) {
          // Adhik-month Ekadashis have no standard proper name; label them clearly.
          name = `Adhik ${MONTHS[baseMonth]} ${paksha === 'S' ? 'Shukla' : 'Krishna'} Ekadashi`;
        } else {
          const base = paksha === 'S' ? EK_SHUKLA[displayMonth] : EK_KRISHNA[displayMonth];
          name = `${base} Ekadashi`;
        }
      }

      const nextIv = intervals[i + 1];
      const paranaDate = addDaysStr(observed.date, 1);
      const paranaSunrise = sunriseForLocalDate(paranaDate, loc);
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
        paranaFrom: paranaSunrise,
        paranaBy: def.id === 'ekadashi' && nextIv ? nextIv.end : null, // end of Dwadashi
        isEkadashi: def.id === 'ekadashi',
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
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

export function todayInTz(tz) {
  return localDateStr(Date.now(), tz);
}
