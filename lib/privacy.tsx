"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { formatRp as formatRpBase } from "./format";

interface PrivacyContextType {
  privasi: boolean;
  togglePrivasi: () => void;
  formatUang: (nominal: number) => string;
}

const STORAGE_KEY = "artas_mode_privasi";
const EVENT_KEY = "artas-privasi";

function berlangganan(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_KEY, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_KEY, callback);
  };
}

function bacaSnapshot() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function bacaSnapshotServer() {
  return false;
}

const PrivacyContext = createContext<PrivacyContextType>({
  privasi: false,
  togglePrivasi: () => {},
  formatUang: (n) => formatRpBase(n),
});

export function PrivacyProvider({ children }: { children: ReactNode }) {
  // useSyncExternalStore memberi snapshot server `false` saat hydration,
  // lalu membaca localStorage setelah mount tanpa memicu hydration mismatch.
  const privasi = useSyncExternalStore(berlangganan, bacaSnapshot, bacaSnapshotServer);

  const togglePrivasi = () => {
    try {
      localStorage.setItem(STORAGE_KEY, String(!privasi));
    } catch {
      // localStorage bisa diblokir; tetap beri sinyal ke komponen lain.
    }
    window.dispatchEvent(new Event(EVENT_KEY));
  };

  const formatUang = (n: number) => {
    if (privasi) return "Rp ••••••••";
    return formatRpBase(n);
  };

  return (
    <PrivacyContext.Provider value={{ privasi, togglePrivasi, formatUang }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
