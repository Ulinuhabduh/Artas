"use client";

import { useEffect } from "react";

/**
 * Registrasi service worker hanya di build produksi.
 * Saat development, service worker lama dicabut agar HTML/JS tidak tertukar
 * dengan cache versi sebelumnya (penyebab hydration mismatch).
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
      if ("caches" in window) {
        void caches
          .keys()
          .then((keys) =>
            Promise.all(keys.filter((k) => k.startsWith("artas-")).map((k) => caches.delete(k)))
          )
          .catch(() => {});
      }
      return;
    }

    if ("caches" in window) {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith("artas-") && k !== "artas-v1").map((k) => caches.delete(k)))
        )
        .catch(() => {});
    }

    void navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.update())
      .catch(() => {});
  }, []);

  return null;
}
