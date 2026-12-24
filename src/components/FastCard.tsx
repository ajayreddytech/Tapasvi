"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { FAST_LEVELS_TITLE, addDays, creditsLabel, formatDay } from "@/lib/astro";
import { LORE, SIGNIFICANCE } from "@/lib/lore";
import { LEVEL_IAST, fastDisplayName } from "@/lib/sanskrit";
import type { Lore } from "@/lib/types";

const lore = LORE as unknown as Record<string, Lore>;
const significance = SIGNIFICANCE as Record<string, string>;

const clock = (ms: number | null | undefined, tz: string, withDay = false) =>
  ms == null || Number.isNaN(ms)
    ? "—"
    : new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "numeric",
        minute: "2-digit",
        ...(withDay ? { month: "short", day: "numeric" } : {}),
      }).format(new Date(ms));

const dayOf = (ms: number, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));

// "Today" or "Tomorrow" when an instant falls on one of those days in the user's zone.
const relDay = (ms: number | null | undefined, tz: string, today: string) => {
  if (ms == null || Number.isNaN(ms)) return "";
  const d = dayOf(ms, tz);
  if (d === today) return "Today";
  if (d === addDays(today, 1)) return "Tomorrow";
  return "";
};

function countdownText(fastFrom: number, date: string, today: string, now: number) {
  const ms = fastFrom - now;
  if (ms <= 0) return date === today ? "Today" : "Observed";
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const when = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return date === today ? `Begins in ${when}` : `In ${when}`;
}

const fade = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0.08 * i, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
});

export default function FastCard() {
  const { next, occurrences, today, location, level, levels, setLevelId, logs, logFast, user } = useStore();
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<"fasted" | "not_fasted" | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // The fast whose break is today or tomorrow, even when it is not the next fast.
  const breakFast = useMemo(() => {
    const tomorrow = addDays(today, 1);
    const cands = occurrences.filter((o) => {
      if (o.paranaFrom == null) return false;
      const d = dayOf(o.paranaFrom, location.tz);
      const open = o.paranaBy == null || o.paranaBy > now;
      return (d === today || d === tomorrow) && open;
    });
    return cands[cands.length - 1] ?? null;
  }, [occurrences, today, location.tz, now]);

  if (!next) {
    return <p className="glass p-6 text-center text-muted">No fast found in the coming year.</p>;
  }
  const pf = breakFast ?? next;

  const isEk = next.isEkadashi;
  const text = lore[next.loreKey] ?? lore[next.typeId];
  const logged = logs.find((l) => l.fastId === next.id && user);

  const act = async (status: "fasted" | "not_fasted") => {
    setBusy(status);
    await logFast(status);
    setBusy(null);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
      className={`glass relative overflow-hidden p-6 sm:p-8 ${isEk ? "glow-gold" : "glow-rose"}`}
    >
      <div className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl ${isEk ? "bg-gold/20" : "bg-rose/25"}`} />

      <div className="relative flex items-center justify-between gap-3">
        <span className="kicker">{isEk ? "Next Ekādaśī" : "Next Festival"}</span>
        <span className="chip-soft">
          <span className="live-dot" />
          <span>{countdownText(next.fastFrom, next.date, today, now)}</span>
        </span>
      </div>

      <motion.h2 {...fade(0)} className="relative mt-4 font-display text-3xl font-semibold leading-tight text-gradient sm:text-4xl">
        {fastDisplayName(next.typeId, next.name, next.isEkadashi)}
      </motion.h2>
      <motion.p {...fade(1)} className="relative mt-2 text-sm text-muted">
        {formatDay(next.date)}
        {next.adhik ? " · Adhik month" : ""}
      </motion.p>

      <motion.div {...fade(2)} className="relative mt-6 grid gap-3 sm:grid-cols-2">
        <div className="tile">
          <span>
            Fast from sunrise
            {relDay(next.fastFrom, location.tz, today) && <> · {relDay(next.fastFrom, location.tz, today)}</>}
          </span>
          <b>{clock(next.fastFrom, location.tz)}</b>
        </div>
        {pf.paranaFrom != null && (
          <div className="tile">
            <span>
              Break fast (parana)
              {relDay(pf.paranaFrom, location.tz, today) && <> · {relDay(pf.paranaFrom, location.tz, today)}</>}
            </span>
            <b>
              After {clock(pf.paranaFrom, location.tz, !!pf.paranaFrom && dayOf(pf.paranaFrom, location.tz) !== dayOf(pf.fastFrom, location.tz))}
              {pf.paranaBy && (
                <>
                  <br />
                  before {clock(pf.paranaBy, location.tz, dayOf(pf.paranaBy, location.tz) !== dayOf(pf.paranaFrom, location.tz))}
                </>
              )}
            </b>
          </div>
        )}
      </motion.div>

      {text && (
        <motion.div {...fade(3)} className="relative mt-6 space-y-3 rounded-2xl border border-line bg-white/[0.03] p-4">
          <p className="text-[15px] leading-relaxed text-ink/90">{text.story}</p>
          <p className="text-[15px] leading-relaxed text-ink">
            <span className="mr-2 font-semibold text-gold">Phala</span>
            {text.phala}
          </p>
        </motion.div>
      )}

      {!isEk && significance[next.typeId] && (
        <motion.div {...fade(3)} className="relative mt-4 rounded-2xl border border-gold/30 bg-gold/[0.06] p-4">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold">Mahimā</p>
          <p className="text-[15px] leading-relaxed text-ink/90">{significance[next.typeId]}</p>
        </motion.div>
      )}

      <motion.div {...fade(4)} className="relative mt-7">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted">{FAST_LEVELS_TITLE}</p>
        <div role="radiogroup" aria-label="Level of fasting" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {levels.map((l) => {
            const on = l.id === level?.id;
            return (
              <button
                key={l.id}
                role="radio"
                aria-checked={on}
                onClick={(e) => {
                  setLevelId(l.id);
                  // Scroll only the level row sideways, so the page itself does not move.
                  const btn = e.currentTarget;
                  const row = btn.parentElement;
                  if (row) {
                    const left = btn.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - (row.clientWidth - btn.clientWidth) / 2;
                    row.scrollTo({ left, behavior: "smooth" });
                  }
                }}
                className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  on ? "text-night" : "text-muted hover:text-ink"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="level-pill"
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-gold to-saffron"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">
                  {LEVEL_IAST[l.id] ?? l.name}
                </span>
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={level?.id ?? "none"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-3 min-h-[2.5rem] text-sm text-muted"
          >
            {level ? (
              <>
                {level.desc} <span className="font-semibold text-gold">{creditsLabel(level.points)}</span>
              </>
            ) : (
              "Choose the level that suits you today."
            )}
          </motion.p>
        </AnimatePresence>
      </motion.div>

      <motion.div {...fade(5)} className="relative mt-4 grid grid-cols-2 gap-3">
        <motion.button whileTap={{ scale: 0.96 }} disabled={!!busy || !level} onClick={() => act("fasted")} className="btn-primary">
          {busy === "fasted" ? "Saving…" : "Yes"}
        </motion.button>
        <motion.button whileTap={{ scale: 0.96 }} disabled={!!busy} onClick={() => act("not_fasted")} className="btn-ghost">
          {busy === "not_fasted" ? "Saving…" : "No"}
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {logged && (
          <motion.p
            key={logged.status}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={`relative mt-4 text-center text-sm ${logged.status === "fasted" ? "text-ok" : "text-muted"}`}
          >
            {logged.status === "fasted"
              ? `✓ You fasted · ${logged.levelName} · ${creditsLabel(logged.points)}`
              : "Recorded as not fasted this time"}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
