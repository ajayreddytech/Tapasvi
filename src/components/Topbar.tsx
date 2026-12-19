"use client";

import { motion } from "framer-motion";
import Moon from "./Moon";
import { useStore } from "@/lib/store";

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const { status, installEvent, installApp } = useStore();
  const signedIn = status === "signed-in";
  const standalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

  return (
    <header className="safe-top sticky top-0 z-30">
      <div className="glass-bar mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Moon size={30} />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-semibold leading-tight tracking-wide text-ink">Tapasvi</h1>
            <p className="truncate text-[11px] text-muted">Track every fast · honour every vrat</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {installEvent && !standalone && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={installApp}
              className="btn-chip"
            >
              Install
            </motion.button>
          )}
          {signedIn && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onMenu}
              aria-label="Open settings"
              className="icon-btn"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h10" />
              </svg>
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
