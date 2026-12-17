"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { BatasHarian } from "@/lib/dompetHarian";
import { hariIni } from "@/lib/format";

const STORAGE_KEY = "artas_batas_harian";
const EVENT_KEY = "artas-batas-harian";

export interface BatasHarianTersimpan extends BatasHarian {
  /** Tanggal lokal saat batas ini dihitung (YYYY-MM-DD). */
  tanggal: string;
  /** Saldo harian yang menjadi dasar pembagian saat itu. */
  saldoDasar: number;
}

let cacheMentah = "";

function bacaMentah(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? "";
    cacheMentah = raw;
    return raw;
  } catch {
    return cacheMentah;
  }
}

function parseBatas(raw: string, tanggal?: string): BatasHarianTersimpan | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<BatasHarianTersimpan>;
    if (!data || typeof data !== "object") return null;
    if (
      typeof data.tanggal !== "string" ||
      typeof data.saldoDasar !== "number" ||
      !Number.isFinite(data.saldoDasar) ||
      typeof data.maksimal !== "number" ||
      !Number.isFinite(data.maksimal) ||
      typeof data.sisaHari !== "number" ||
      !Number.isFinite(data.sisaHari) ||
      typeof data.tanggalBatas !== "string"
    ) {
      return null;
    }
    if (tanggal !== undefined && data.tanggal !== tanggal) return null;
    return data as BatasHarianTersimpan;
  } catch {
    return null;
  }
}

export function bacaBatasHarian(tanggal: string): BatasHarianTersimpan | null {
  return parseBatas(bacaMentah(), tanggal);
}

export function simpanBatasHarian(data: BatasHarianTersimpan) {
  cacheMentah = JSON.stringify(data);
  try {
    localStorage.setItem(STORAGE_KEY, cacheMentah);
  } catch {
    // localStorage bisa diblokir; cache di memori tetap dipakai.
  }
  window.dispatchEvent(new Event(EVENT_KEY));
}

export function hapusBatasHarian() {
  cacheMentah = "";
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage bisa diblokir; cache di memori sudah dikosongkan.
  }
  window.dispatchEvent(new Event(EVENT_KEY));
}

function berlangganan(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_KEY, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_KEY, callback);
  };
}

export function tanggalLokalKeDate(tanggal: string): Date {
  const [y, m, d] = tanggal.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Tanggal lokal yang ikut berganti saat tengah malam atau tab kembali aktif. */
export function useTanggalHariIni(): string {
  const [tanggal, setTanggal] = useState(() => hariIni());

  useEffect(() => {
    let timer: number | undefined;
    const cekTanggal = () => setTanggal(hariIni());
    const jadwalkan = () => {
      const now = new Date();
      const tengahMalam = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1
      );
      timer = window.setTimeout(
        () => {
          cekTanggal();
          jadwalkan();
        },
        Math.max(1000, tengahMalam.getTime() - now.getTime() + 500)
      );
    };
    jadwalkan();
    document.addEventListener("visibilitychange", cekTanggal);
    window.addEventListener("focus", cekTanggal);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", cekTanggal);
      window.removeEventListener("focus", cekTanggal);
    };
  }, []);

  return tanggal;
}

/** Baca batas harian yang sudah dikunci untuk tanggal hari ini. */
export function useBatasHarianHariIni(): {
  tanggal: string;
  batas: BatasHarianTersimpan | null;
} {
  const tanggal = useTanggalHariIni();
  const mentah = useSyncExternalStore(berlangganan, bacaMentah, () => "");
  const batas = useMemo(() => parseBatas(mentah, tanggal), [mentah, tanggal]);
  return { tanggal, batas };
}
