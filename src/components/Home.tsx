"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { StoreProvider, useStore } from "@/lib/store";
import Background from "./Background";
import Topbar from "./Topbar";
import LoginView from "./LoginView";
import FastCard from "./FastCard";
import SettingsSheet from "./SettingsSheet";
import Toast from "./Toast";
import Moon from "./Moon";
import ServiceWorker from "./ServiceWorker";

export default function Home() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

function Shell() {
  const { status, location } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <Background />
      <Topbar onMenu={() => setMenuOpen(true)} />

      <main className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+40px)] pt-5 sm:pt-10">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-6 py-24">
            <motion.div animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 2.4, repeat: Infinity }}>
              <Moon size={72} />
            </motion.div>
            <p className="text-sm text-muted">Preparing your calendar…</p>
          </div>
        )}

        {status === "signed-out" && <LoginView />}

        {status === "signed-in" && (
          <div className="space-y-5">
            <FastCard />
            <p className="px-2 text-center text-xs leading-relaxed text-muted">
              Timings for {location.name} · {location.tz}. Traditions differ (Smarta, ISKCON), so confirm your
              exact observance with your temple or a local panchang.
            </p>
          </div>
        )}
      </main>

      <SettingsSheet open={menuOpen} onClose={() => setMenuOpen(false)} />
      <Toast />
      <ServiceWorker />
    </>
  );
}
