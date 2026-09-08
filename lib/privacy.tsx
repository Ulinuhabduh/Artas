"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { formatRp as formatRpBase } from "./format";

interface PrivacyContextType {
  privasi: boolean;
  togglePrivasi: () => void;
  formatUang: (nominal: number) => string;
}

const STORAGE_KEY = "artas_mode_privasi";

const PrivacyContext = createContext<PrivacyContextType>({
  privasi: false,
  togglePrivasi: () => {},
  formatUang: (n) => formatRpBase(n),
});

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [privasi, setPrivasi] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "true";
  });

  const togglePrivasi = () => {
    setPrivasi((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, String(next));
      }
      return next;
    });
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
