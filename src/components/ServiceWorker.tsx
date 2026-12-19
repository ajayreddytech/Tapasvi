"use client";

import { useEffect } from "react";

/** Registers the offline cache so the installed app opens instantly, even with a weak signal. */
export default function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
