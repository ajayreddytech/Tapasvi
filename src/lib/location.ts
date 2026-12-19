import { CITIES } from "./cities";
import type { Location, UserData } from "./types";

export interface Geo {
  lat: number;
  lon: number;
  at: number;
}

const GEO_KEY = "tapasvi.geo";

export function readGeo(): Geo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GEO_KEY);
    return raw ? (JSON.parse(raw) as Geo) : null;
  } catch {
    return null;
  }
}

export function deviceTz(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export function detectGeo(): Promise<Geo> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location is not available on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const geo: Geo = { lat: pos.coords.latitude, lon: pos.coords.longitude, at: Date.now() };
        window.localStorage.setItem(GEO_KEY, JSON.stringify(geo));
        resolve(geo);
      },
      (err) =>
        reject(
          new Error(
            err.code === 1
              ? "Location permission is off. Allow it in your phone settings, or pick a city."
              : "Could not find your location. Try again, or pick a city.",
          ),
        ),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 15 * 60 * 1000 },
    );
  });
}

/** Decides which coordinates the calendar uses: saved choice first, then GPS, then Toronto. */
export function resolveLocation(userData: UserData, geo: Geo | null): Location {
  const mode = userData.locationId || "auto";
  if (mode === "custom" && userData.custom) {
    return { id: "custom", name: "Custom location", ...userData.custom };
  }
  const city = CITIES.find((c) => c.id === mode);
  if (city) return city;
  if (geo) return { id: "auto", name: "My location", lat: geo.lat, lon: geo.lon, tz: deviceTz() };
  return { ...CITIES[0], id: "default", name: "Toronto (until your location is found)" };
}
