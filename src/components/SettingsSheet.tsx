"use client";

import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { CITIES } from "@/lib/cities";
import { deviceTz } from "@/lib/location";

type Mode = "auto" | "city" | "custom";

const isStandaloneApp = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, location, userData, stats, locating, useAutoLocation, saveCity, saveCustom, signOutNow, installEvent, installApp, showToast } =
    useStore();

  const mode: Mode =
    userData.locationId === "custom" ? "custom" : CITIES.some((c) => c.id === userData.locationId) ? "city" : "auto";

  const [cityId, setCityId] = useState(CITIES[0].id);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [tz, setTz] = useState("");

  // Keep the custom fields in step with what is saved.
  useEffect(() => {
    if (userData.custom) {
      setLat(String(userData.custom.lat));
      setLon(String(userData.custom.lon));
      setTz(userData.custom.tz);
    } else if (!tz) {
      setTz(deviceTz());
    }
    if (CITIES.some((c) => c.id === userData.locationId)) setCityId(userData.locationId as string);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const submitCustom = async () => {
    const la = parseFloat(lat);
    const lo = parseFloat(lon);
    const zone = tz.trim();
    if (Number.isNaN(la) || la < -90 || la > 90 || Number.isNaN(lo) || lo < -180 || lo > 180) {
      showToast("Latitude must be -90 to 90, and longitude -180 to 180.", "error");
      return;
    }
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    } catch {
      showToast("Unknown time zone. Use the IANA name, e.g. America/Toronto.", "error");
      return;
    }
    await saveCustom(la, lo, zone);
  };

  const modes: { id: Mode; label: string }[] = [
    { id: "auto", label: "Auto (GPS)" },
    { id: "city", label: "City" },
    { id: "custom", label: "Custom" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className="sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-line bg-night-2 shadow-glow sm:inset-y-10 sm:bottom-auto sm:max-h-none sm:rounded-[28px]"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-white/20" />
            <div className="flex items-center justify-between px-6 pb-2 pt-3">
              <h2 className="font-display text-2xl font-semibold text-gradient">Settings</h2>
              <button onClick={onClose} className="icon-btn" aria-label="Close settings">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 pb-8 pt-2">
              {/* Account */}
              <section className="panel flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-gold to-ember text-lg font-semibold text-night">
                  {user?.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  ) : (
                    (user?.displayName || user?.email || "T").charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{user?.displayName || "Signed in"}</p>
                  <p className="truncate text-sm text-muted">{user?.email}</p>
                </div>
              </section>

              {/* Location */}
              <section className="panel space-y-4">
                <div>
                  <h3 className="panel-title">Location</h3>
                  <p className="mt-1 text-xs text-muted">Ekadashi and festival timings are calculated for this place.</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="font-semibold text-ink">{locating ? "Finding your location…" : location.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    {location.lat.toFixed(4)}, {location.lon.toFixed(4)} · {location.tz}
                  </p>
                </div>

                <div role="group" aria-label="Location mode" className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.05] p-1">
                  {modes.map((m) => (
                    <button
                      key={m.id}
                      aria-pressed={mode === m.id}
                      onClick={() => {
                        if (m.id === "auto") useAutoLocation();
                        else if (m.id === "city") saveCity(cityId);
                      }}
                      className={`relative rounded-full px-2 py-2 text-sm font-medium transition-colors ${
                        mode === m.id ? "text-night" : "text-muted"
                      }`}
                    >
                      {mode === m.id && (
                        <motion.span
                          layoutId="mode-pill"
                          className="absolute inset-0 rounded-full bg-gradient-to-r from-gold to-saffron"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="relative">{m.label}</span>
                    </button>
                  ))}
                </div>

                {mode === "auto" && (
                  <div className="flex flex-col gap-3">
                    <p className="text-xs text-muted">
                      Uses your phone&apos;s GPS, so timings follow you as you travel.
                    </p>
                    <button onClick={useAutoLocation} disabled={locating} className="btn-ghost">
                      {locating ? "Detecting…" : "Detect my location now"}
                    </button>
                  </div>
                )}

                {mode === "city" && (
                  <select
                    aria-label="Choose a city"
                    value={cityId}
                    onChange={(e) => {
                      setCityId(e.target.value);
                      saveCity(e.target.value);
                    }}
                    className="field"
                  >
                    {CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}

                {mode === "custom" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input inputMode="decimal" placeholder="Latitude, e.g. 43.6532" value={lat} onChange={(e) => setLat(e.target.value)} className="field" />
                    <input inputMode="decimal" placeholder="Longitude, e.g. -79.3832" value={lon} onChange={(e) => setLon(e.target.value)} className="field" />
                    <input placeholder="Time zone, e.g. America/Toronto" value={tz} onChange={(e) => setTz(e.target.value)} className="field sm:col-span-2" />
                    <button onClick={submitCustom} className="btn-primary sm:col-span-2">
                      Save coordinates
                    </button>
                  </div>
                )}
              </section>

              {/* Progress */}
              <section className="panel">
                <h3 className="panel-title">Your progress</h3>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <Stat value={stats.streak} label="Ekadashi streak" />
                  <Stat value={stats.points} label="Merit points" />
                  <Stat value={stats.total} label="Fasts kept" />
                </div>
              </section>

              {/* App */}
              <section className="panel space-y-3">
                <h3 className="panel-title">App</h3>
                {isStandaloneApp() ? (
                  <p className="text-sm text-muted">Tapasvi is installed on this device.</p>
                ) : installEvent ? (
                  <button onClick={installApp} className="btn-primary w-full">
                    Install Tapasvi app
                  </button>
                ) : /iPhone|iPad|iPod/i.test(navigator.userAgent) ? (
                  <p className="text-sm text-muted">On iPhone: tap Share, then “Add to Home Screen”.</p>
                ) : (
                  <p className="text-sm text-muted">Open your browser menu and choose “Install app”.</p>
                )}
              </section>

              <button onClick={signOutNow} className="btn-danger w-full">
                Sign out
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white/[0.03] px-2 py-4 text-center">
      <motion.b
        key={value}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="block font-display text-2xl text-gold"
      >
        {value}
      </motion.b>
      <span className="mt-1 block text-[11px] leading-tight text-muted">{label}</span>
    </div>
  );
}
