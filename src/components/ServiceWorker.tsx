"use client";

import { useEffect } from "react";

/**
 * Registers the offline cache in production only. In development, any worker left
 * over from an earlier run is removed, so the app never serves stale code.
 */
export default function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    } else {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
    }
  }, []);
  return null;
}
