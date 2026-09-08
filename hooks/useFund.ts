"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { beriTahuBerubah, db, uid } from "@/lib/db";
import { AKUN_BAWAAN, KATEGORI_BAWAAN } from "@/lib/seed";
import {
  clearAllCloudData,
  deleteAccountFromCloud,
  deleteBudgetFromCloud,
  deleteCategoryFromCloud,
  deleteGoalFromCloud,
  deleteTransactionFromCloud,
  pushAccount,
  pushBudget,
  pushCategory,
  pushGoal,
  pushTransaction,
  pushTransactionsBulk,
} from "@/lib/sync";
import type {
  Akun,
  Anggaran,
  Kategori,
  Target,
  TipeTransaksi,
  Transaksi,
} from "@/lib/types";
import { bulanDariTanggal } from "@/lib/format";

export interface FundState {
  siap: boolean;
  accounts: Akun[];
  categories: Kategori[];
  transactions: Transaksi[];
  budgets: Anggaran[];
  goals: Target[];
}

const AWAL: FundState = {
  siap: true,
  accounts: AKUN_BAWAAN,
  categories: KATEGORI_BAWAAN,
  transactions: [],
  budgets: [],
  goals: [],
};

const CACHE_KEY = "fund_local_cache_v1";

// Cache in-memory singleton lintas navigasi rute halaman
let memoryCache: FundState = { ...AWAL };
let memoryLoaded = false;

function bacaCacheLokal(): FundState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (d && Array.isArray(d.accounts) && Array.isArray(d.categories)) {
      return {
        siap: true,
        accounts: d.accounts.length ? d.accounts : AKUN_BAWAAN,
        categories: d.categories.length ? d.categories : KATEGORI_BAWAAN,
        transactions: Array.isArray(d.transactions) ? d.transactions : [],
        budgets: Array.isArray(d.budgets) ? d.budgets : [],
        goals: Array.isArray(d.goals) ? d.goals : [],
      };
    }
  } catch {
    // Abaikan kegagalan baca cache
  }
  return null;
}

function simpanCacheLokal(s: FundState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        accounts: s.accounts,
        categories: s.categories,
        transactions: s.transactions,
        budgets: s.budgets,
        goals: s.goals,
      })
    );
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

async function muatSemua(): Promise<Omit<FundState, "siap">> {
  const [accounts, categories, transactions, budgets, goals] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactions.orderBy("tanggal").reverse().toArray(),
    db.budgets.toArray(),
    db.goals.toArray(),
  ]);
  return {
    accounts: accounts.length ? accounts : AKUN_BAWAAN,
    categories: categories.length ? categories : KATEGORI_BAWAAN,
    transactions: transactions ?? [],
    budgets: budgets ?? [],
    goals: goals ?? [],
  };
}

async function pastikanSeed() {
  try {
    const [jmlKat, jmlAkun] = await Promise.all([
      db.categories.count(),
      db.accounts.count(),
    ]);
    if (jmlKat === 0) {
      await db.categories.bulkPut(KATEGORI_BAWAAN);
    }
    if (jmlAkun === 0) {
      await db.accounts.bulkPut(AKUN_BAWAAN);
    }
  } catch (err) {
    console.warn("Gagal inisialisasi data bawaan:", err);
  }
}

export function useFund() {
  const [state, setState] = useState<FundState>(() => {
    if (memoryLoaded) return memoryCache;
    return AWAL;
  });

  const muatUlang = useCallback(async () => {
    try {
      await pastikanSeed();
      const d = await muatSemua();
      const sBaru: FundState = {
        siap: true,
        accounts: d.accounts,
        categories: d.categories,
        transactions: d.transactions,
        budgets: d.budgets,
        goals: d.goals,
      };
      memoryCache = sBaru;
      memoryLoaded = true;
      setState(sBaru);
      simpanCacheLokal(sBaru);
    } catch (err) {
      console.warn("Gagal muatUlang:", err);
      setState((prev) => ({ ...prev, siap: true }));
    }
  }, []);

  useEffect(() => {
    let aktif = true;

    // Sinkronkan dengan cache lokal dan IndexedDB di latar belakang tanpa memblokir render
    const jalankan = async () => {
      try {
        // Cek cache lokal asinkron di awal
        if (!memoryLoaded) {
          const cache = await Promise.resolve().then(() => bacaCacheLokal());
          if (cache && aktif) {
            memoryCache = cache;
            memoryLoaded = true;
            setState(cache);
          }
        }

        await pastikanSeed();
        const d = await muatSemua();
        if (aktif) {
          const sBaru: FundState = {
            siap: true,
            accounts: d.accounts,
            categories: d.categories,
            transactions: d.transactions,
            budgets: d.budgets,
            goals: d.goals,
          };
          memoryCache = sBaru;
          memoryLoaded = true;
          setState(sBaru);
          simpanCacheLokal(sBaru);
        }
      } catch (err) {
        console.warn("Sinkronisasi latar belakang IndexedDB gagal atau ditunda:", err);
        if (aktif) {
          setState((prev) => ({ ...prev, siap: true }));
        }
      }
    };

    void jalankan();

    const h = () => {
      void jalankan();
    };
    window.addEventListener("fund-changed", h);
    return () => {
      aktif = false;
      window.removeEventListener("fund-changed", h);
    };
  }, []);

  const petaKategori = useMemo(
    () => new Map(state.categories.map((k) => [k.id, k])),
    [state.categories]
  );
  const petaAkun = useMemo(
    () => new Map(state.accounts.map((a) => [a.id, a])),
    [state.accounts]
  );

  // ---- Ringkasan ----
  const saldoPerAkun = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of state.accounts) m.set(a.id, a.saldoAwal);
    for (const t of state.transactions) {
      const cur = m.get(t.akunId) ?? 0;
      m.set(t.akunId, cur + (t.type === "income" ? t.jumlah : -t.jumlah));
    }
    return m;
  }, [state.accounts, state.transactions]);

  const totalSaldo = useMemo(
    () => [...saldoPerAkun.values()].reduce((a, b) => a + b, 0),
    [saldoPerAkun]
  );

  function ringkasanBulan(bulan: string) {
    let masuk = 0;
    let keluar = 0;
    for (const t of state.transactions) {
      if (bulanDariTanggal(t.tanggal) !== bulan) continue;
      if (t.type === "income") masuk += t.jumlah;
      else keluar += t.jumlah;
    }
    return { masuk, keluar, selisih: masuk - keluar };
  }

  // ---- Aksi transaksi ----
  async function tambahTransaksi(
    d: Omit<Transaksi, "id" | "createdAt">
  ): Promise<void> {
    const item: Transaksi = { ...d, id: uid("trx-"), createdAt: Date.now() };
    await db.transactions.add(item);
    beriTahuBerubah();
    void pushTransaction(item);
  }

  async function ubahTransaksi(id: string, d: Omit<Transaksi, "id" | "createdAt">) {
    const lama = await db.transactions.get(id);
    const item: Transaksi = {
      ...d,
      id,
      createdAt: lama?.createdAt ?? Date.now(),
    };
    await db.transactions.put(item);
    beriTahuBerubah();
    void pushTransaction(item);
  }

  async function hapusTransaksi(id: string) {
    await db.transactions.delete(id);
    beriTahuBerubah();
    await deleteTransactionFromCloud(id);
  }

  /** Transfer = pasangan pengeluaran + pemasukan agar saldo kedua akun benar. */
  async function transfer(
    dariAkunId: string,
    keAkunId: string,
    jumlah: number,
    tanggal: string,
    catatan: string
  ) {
    const now = Date.now();
    const ket = catatan || "Transfer antar akun";
    // pastikan kategori "Lainnya" tersedia untuk pasangan transfer
    const items: Transaksi[] = [
      {
        id: uid("trx-"),
        tanggal,
        type: "expense",
        jumlah,
        kategoriId: "kat-lain-keluar",
        akunId: dariAkunId,
        catatan: `${ket} → keluar`,
        createdAt: now,
      },
      {
        id: uid("trx-"),
        tanggal,
        type: "income" as TipeTransaksi,
        jumlah,
        kategoriId: "kat-lain-masuk",
        akunId: keAkunId,
        catatan: `${ket} → masuk`,
        createdAt: now + 1,
      },
    ];
    await db.transactions.bulkAdd(items);
    beriTahuBerubah();
    void pushTransactionsBulk(items);
  }

  // ---- Aksi master ----
  async function tambahAkun(d: Omit<Akun, "id">) {
    const item: Akun = { ...d, id: uid("akn-") };
    await db.accounts.add(item);
    beriTahuBerubah();
    void pushAccount(item);
  }
  async function hapusAkun(id: string) {
    const dipakai = state.transactions.some((t) => t.akunId === id);
    if (dipakai) throw new Error("Akun masih dipakai transaksi, tidak bisa dihapus.");
    await db.accounts.delete(id);
    beriTahuBerubah();
    await deleteAccountFromCloud(id);
  }

  async function tambahKategori(d: Omit<Kategori, "id">) {
    const item: Kategori = { ...d, id: uid("kat-") };
    await db.categories.add(item);
    beriTahuBerubah();
    void pushCategory(item);
  }
  async function hapusKategori(id: string) {
    const dipakai =
      state.transactions.some((t) => t.kategoriId === id) ||
      state.budgets.some((b) => b.kategoriId === id);
    if (dipakai) throw new Error("Kategori masih dipakai, tidak bisa dihapus.");
    await db.categories.delete(id);
    beriTahuBerubah();
    await deleteCategoryFromCloud(id);
  }

  async function simpanAnggaran(kategoriId: string, bulan: string, batas: number) {
    const ada = state.budgets.find(
      (b) => b.kategoriId === kategoriId && b.bulan === bulan
    );
    const item: Anggaran = ada
      ? { ...ada, batas }
      : { id: uid("ang-"), kategoriId, bulan, batas };
    if (ada) await db.budgets.put(item);
    else await db.budgets.add(item);
    beriTahuBerubah();
    void pushBudget(item);
  }
  async function hapusAnggaran(id: string) {
    await db.budgets.delete(id);
    beriTahuBerubah();
    await deleteBudgetFromCloud(id);
  }

  async function tambahTarget(d: Omit<Target, "id">) {
    const item: Target = { ...d, id: uid("tgt-") };
    await db.goals.add(item);
    beriTahuBerubah();
    void pushGoal(item);
  }
  async function ubahTarget(id: string, d: Omit<Target, "id">) {
    const item: Target = { ...d, id };
    await db.goals.put(item);
    beriTahuBerubah();
    void pushGoal(item);
  }
  async function hapusTarget(id: string) {
    await db.goals.delete(id);
    beriTahuBerubah();
    await deleteGoalFromCloud(id);
  }
  async function nabungTarget(id: string, jumlah: number) {
    const g = await db.goals.get(id);
    if (!g) return;
    const item: Target = { ...g, terkumpul: Math.max(0, g.terkumpul + jumlah) };
    await db.goals.put(item);
    beriTahuBerubah();
    void pushGoal(item);
  }

  async function hapusSemua() {
    await db.transaction(
      "rw",
      db.accounts,
      db.categories,
      db.transactions,
      db.budgets,
      db.goals,
      async () => {
        await Promise.all([
          db.accounts.clear(),
          db.categories.clear(),
          db.transactions.clear(),
          db.budgets.clear(),
          db.goals.clear(),
        ]);
        await db.accounts.bulkPut(AKUN_BAWAAN);
        await db.categories.bulkPut(KATEGORI_BAWAAN);
      }
    );
    void clearAllCloudData();
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(CACHE_KEY);
      } catch {
        // Abaikan
      }
    }
    const resetState: FundState = {
      siap: true,
      accounts: AKUN_BAWAAN,
      categories: KATEGORI_BAWAAN,
      transactions: [],
      budgets: [],
      goals: [],
    };
    memoryCache = resetState;
    memoryLoaded = true;
    setState(resetState);
    simpanCacheLokal(resetState);
    beriTahuBerubah();
  }

  return {
    ...state,
    petaKategori,
    petaAkun,
    saldoPerAkun,
    totalSaldo,
    ringkasanBulan,
    muatUlang,
    tambahTransaksi,
    ubahTransaksi,
    hapusTransaksi,
    transfer,
    tambahAkun,
    hapusAkun,
    tambahKategori,
    hapusKategori,
    simpanAnggaran,
    hapusAnggaran,
    tambahTarget,
    ubahTarget,
    hapusTarget,
    nabungTarget,
    hapusSemua,
  };
}

export type Fund = ReturnType<typeof useFund>;
