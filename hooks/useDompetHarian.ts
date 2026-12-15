"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "artas_dompet_harian";
const EVENT_KEY = "artas-dompet-harian";

let cacheRaw: string | null = null;
let cacheIds: string[] = [];

const KOSONG: string[] = [];

function bacaSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? "";
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      cacheIds = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === "string")
        : [];
    }
  } catch {
    // localStorage bisa diblokir; pakai cache terakhir.
  }
  return cacheIds;
}

function bacaSnapshotServer(): string[] {
  return KOSONG;
}

function berlangganan(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_KEY, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_KEY, callback);
  };
}

/**
 * Pilihan dompet harian adalah preferensi tampilan per perangkat,
 * karenanya disimpan di localStorage (seperti mode privasi), bukan data akun.
 */
export function useDompetHarian() {
  const ids = useSyncExternalStore(berlangganan, bacaSnapshot, bacaSnapshotServer);

  const toggle = useCallback((id: string) => {
    const sekarang = bacaSnapshot();
    const baru = sekarang.includes(id)
      ? sekarang.filter((x) => x !== id)
      : [...sekarang, id];

    cacheRaw = JSON.stringify(baru);
    cacheIds = baru;
    try {
      localStorage.setItem(STORAGE_KEY, cacheRaw);
    } catch {
      // localStorage bisa diblokir; state di memori tetap dipakai.
    }
    window.dispatchEvent(new Event(EVENT_KEY));
  }, []);

  return { ids, toggle };
}
