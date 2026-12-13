"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { beriTahuBerubah, db, uid } from "@/lib/db";
import { AKUN_BAWAAN, KATEGORI_BAWAAN } from "@/lib/seed";
import {
  clearAllCloudData,
  deleteAccountFromCloud,
  deleteBudgetFromCloud,
  deleteCategoryFromCloud,
  deleteDebtFromCloud,
  deleteGoalFromCloud,
  deleteRecurringFromCloud,
  deleteTransactionFromCloud,
  pushAccount,
  pushBudget,
  pushCategory,
  pushDebt,
  pushGoal,
  pushRecurring,
  pushTransaction,
  pushTransactionsBulk,
} from "@/lib/sync";
import type {
  Akun,
  Anggaran,
  Kategori,
  RiwayatBayarUtang,
  Target,
  TipeTransaksi,
  Transaksi,
  TransaksiBerulang,
  UtangPiutang,
} from "@/lib/types";
import { bulanDariTanggal } from "@/lib/format";

export interface FundState {
  siap: boolean;
  accounts: Akun[];
  categories: Kategori[];
  transactions: Transaksi[];
  budgets: Anggaran[];
  goals: Target[];
  recurring: TransaksiBerulang[];
  debts: UtangPiutang[];
}

const AWAL: FundState = {
  siap: true,
  accounts: AKUN_BAWAAN,
  categories: KATEGORI_BAWAAN,
  transactions: [],
  budgets: [],
  goals: [],
  recurring: [],
  debts: [],
};

// Cache in-memory singleton lintas navigasi rute halaman
let memoryCache: FundState = { ...AWAL };
let memoryLoaded = false;

async function muatSemua(): Promise<Omit<FundState, "siap">> {
  const [accounts, categories, transactions, budgets, goals, recurring, debts] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactions.orderBy("tanggal").reverse().toArray(),
    db.budgets.toArray(),
    db.goals.toArray(),
    db.recurring.toArray(),
    db.debts.toArray(),
  ]);
  return {
    accounts: accounts.length ? accounts : AKUN_BAWAAN,
    categories: categories.length ? categories : KATEGORI_BAWAAN,
    transactions: transactions ?? [],
    budgets: budgets ?? [],
    goals: goals ?? [],
    recurring: recurring ?? [],
    debts: debts ?? [],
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
    } else {
      // Pastikan kategori bawaan "Kos (Tempat Tinggal)" otomatis tersedia untuk pengguna lama
      const adaKos = await db.categories.get("kat-kos");
      if (!adaKos) {
        const katKos = KATEGORI_BAWAAN.find((k) => k.id === "kat-kos");
        if (katKos) {
          await db.categories.put(katKos);
          void pushCategory(katKos);
        }
      }
    }
    if (jmlAkun === 0) {
      await db.accounts.bulkPut(AKUN_BAWAAN);
    } else {
      // Pastikan akun-akun penyimpanan saldo penting (Debit, DANA, GoPay) juga tersedia jika pengguna lama hanya punya akun tunai bawaan
      for (const a of AKUN_BAWAAN) {
        const ada = await db.accounts.get(a.id);
        if (!ada) {
          const allAccs = await db.accounts.toArray();
          const adaMirip = allAccs.some(
            (item) => item.name.toLowerCase().trim() === a.name.toLowerCase().trim()
          );
          if (!adaMirip) {
            await db.accounts.put(a);
            void pushAccount(a);
          }
        }
      }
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
        recurring: d.recurring,
        debts: d.debts,
      };
      memoryCache = sBaru;
      memoryLoaded = true;
      setState(sBaru);
    } catch (err) {
      console.warn("Gagal muatUlang:", err);
      setState((prev) => ({ ...prev, siap: true }));
    }
  }, []);

  useEffect(() => {
    let aktif = true;

    // Sinkronkan data dari IndexedDB di latar belakang tanpa memblokir render awal
    const jalankan = async () => {
      try {
        // Bersihkan sisa cache localStorage lama jika masih ada
        if (typeof window !== "undefined") {
          try {
            localStorage.removeItem("fund_local_cache_v2");
            localStorage.removeItem("fund_local_cache");
          } catch {
            // Abaikan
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
            recurring: d.recurring,
            debts: d.debts,
          };
          memoryCache = sBaru;
          memoryLoaded = true;
          setState(sBaru);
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
  async function ubahAkun(id: string, d: Partial<Omit<Akun, "id">>) {
    const lama = await db.accounts.get(id);
    if (!lama) return;
    const baru: Akun = { ...lama, ...d };
    await db.accounts.put(baru);
    beriTahuBerubah();
    void pushAccount(baru);
  }
  async function hapusAkun(id: string) {
    const dipakai = state.transactions.some((t) => t.akunId === id);
    if (dipakai) throw new Error("Akun masih dipakai transaksi, tidak bisa dihapus.");
    await db.accounts.delete(id);
    beriTahuBerubah();
    await deleteAccountFromCloud(id);
  }

  async function tambahKategori(d: Omit<Kategori, "id">): Promise<Kategori> {
    const item: Kategori = { ...d, id: uid("kat-") };
    await db.categories.add(item);
    beriTahuBerubah();
    void pushCategory(item);
    return item;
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

  // ---- Aksi Transaksi Berulang & Rutin ----
  async function tambahBerulang(d: Omit<TransaksiBerulang, "id" | "createdAt">) {
    const item: TransaksiBerulang = { ...d, id: uid("rec-"), createdAt: Date.now() };
    await db.recurring.add(item);
    beriTahuBerubah();
    void pushRecurring(item);
  }

  async function ubahBerulang(id: string, d: Omit<TransaksiBerulang, "id" | "createdAt">) {
    const lama = await db.recurring.get(id);
    const item: TransaksiBerulang = {
      ...d,
      id,
      createdAt: lama?.createdAt ?? Date.now(),
    };
    await db.recurring.put(item);
    beriTahuBerubah();
    void pushRecurring(item);
  }

  async function hapusBerulang(id: string) {
    await db.recurring.delete(id);
    beriTahuBerubah();
    await deleteRecurringFromCloud(id);
  }

  async function toggleAktifBerulang(id: string) {
    const r = await db.recurring.get(id);
    if (!r) return;
    const item: TransaksiBerulang = { ...r, aktif: !r.aktif };
    await db.recurring.put(item);
    beriTahuBerubah();
    void pushRecurring(item);
  }

  /** Catat instan transaksi rutin ke riwayat transaksi */
  async function catatTransaksiRutin(id: string, tanggal?: string) {
    const r = await db.recurring.get(id);
    if (!r) return;
    const today = tanggal || new Date().toISOString().slice(0, 10);

    // 1. Buat transaksi
    await tambahTransaksi({
      tanggal: today,
      type: r.tipe,
      jumlah: r.jumlah,
      kategoriId: r.kategoriId,
      akunId: r.akunId,
      catatan: `[Rutin] ${r.nama}${r.catatan ? ` - ${r.catatan}` : ""}`,
    });

    // 2. Perbarui field terakhirDicatat pada recurring
    const itemUpdated: TransaksiBerulang = {
      ...r,
      terakhirDicatat: today,
    };
    await db.recurring.put(itemUpdated);
    beriTahuBerubah();
    void pushRecurring(itemUpdated);
  }

  // ---- Aksi Utang & Piutang ----
  async function tambahUtang(
    d: Omit<UtangPiutang, "id" | "createdAt" | "terbayar" | "riwayat" | "status"> & {
      terbayarAwal?: number;
      /** @deprecated Saldo kini selalu otomatis disesuaikan bila akunId diisi. Disimpan agar kompatibel dengan pemanggil lama. */
      catatKeTransaksi?: boolean;
    }
  ) {
    const terbayar = Math.min(d.totalNominal, Math.max(0, d.terbayarAwal || 0));
    const status = terbayar >= d.totalNominal ? "lunas" : "belum_lunas";
    const item: UtangPiutang = {
      id: uid("dbt-"),
      tipe: d.tipe,
      pihak: d.pihak,
      totalNominal: d.totalNominal,
      terbayar,
      tanggalMulai: d.tanggalMulai,
      tenggat: d.tenggat,
      status,
      catatan: d.catatan,
      akunId: d.akunId,
      riwayat:
        terbayar > 0
          ? [
              {
                id: uid("rwt-"),
                tanggal: d.tanggalMulai,
                jumlah: terbayar,
                akunId: d.akunId,
                catatan: "Pembayaran awal saat dicatat",
                createdAt: Date.now(),
              },
            ]
          : [],
      createdAt: Date.now(),
    };

    // Saldo akun LANGSUNG disesuaikan otomatis bila akun dipilih:
    // - Piutang (kita meminjamkan) -> kas KELUAR (expense), saldo berkurang.
    // - Utang (kita meminjam) -> kas MASUK (income), saldo bertambah.
    // Jika ada pembayaran awal, catat juga pelunasannya agar kas akurat
    // (piutang dibayar -> kas masuk, utang dibayar -> kas keluar).
    if (d.akunId) {
      await tambahTransaksi({
        tanggal: d.tanggalMulai,
        type: d.tipe === "utang" ? "income" : "expense",
        jumlah: d.totalNominal,
        kategoriId: d.tipe === "utang" ? "kat-lain-masuk" : "kat-lain-keluar",
        akunId: d.akunId,
        catatan: `${d.tipe === "utang" ? "Penerimaan pinjaman dari" : "Peminjaman dana ke"} ${d.pihak}`,
      });
      if (terbayar > 0) {
        await tambahTransaksi({
          tanggal: d.tanggalMulai,
          type: d.tipe === "utang" ? "expense" : "income",
          jumlah: terbayar,
          kategoriId: d.tipe === "utang" ? "kat-lain-keluar" : "kat-lain-masuk",
          akunId: d.akunId,
          catatan: `Pembayaran awal ${d.tipe} ${d.pihak}`,
        });
      }
    }

    await db.debts.add(item);
    beriTahuBerubah();
    void pushDebt(item);
  }

  async function ubahUtang(id: string, d: Partial<UtangPiutang>) {
    const lama = await db.debts.get(id);
    if (!lama) return;
    const totalNominal = d.totalNominal ?? lama.totalNominal;
    const terbayar = d.terbayar ?? lama.terbayar;
    const status =
      d.status ?? (terbayar >= totalNominal ? "lunas" : "belum_lunas");

    const item: UtangPiutang = {
      ...lama,
      ...d,
      id,
      totalNominal,
      terbayar,
      status,
      createdAt: lama.createdAt || Date.now(),
    };
    await db.debts.put(item);
    beriTahuBerubah();
    void pushDebt(item);
  }

  async function hapusUtang(id: string) {
    await db.debts.delete(id);
    beriTahuBerubah();
    await deleteDebtFromCloud(id);
  }

  async function bayarCicilanUtang(
    id: string,
    jumlah: number,
    tanggal: string,
    akunId?: string,
    catatan?: string,
    catatKeTransaksi = true
  ) {
    const d = await db.debts.get(id);
    if (!d) return;

    const sisa = Math.max(0, d.totalNominal - d.terbayar);
    const nominalBayar = Math.min(jumlah, sisa > 0 ? sisa : jumlah);
    const terbayarBaru = d.terbayar + nominalBayar;
    const lunas = terbayarBaru >= d.totalNominal;

    const riwayatBaru: RiwayatBayarUtang = {
      id: uid("rwt-"),
      tanggal,
      jumlah: nominalBayar,
      akunId,
      catatan,
      createdAt: Date.now(),
    };

    // Jika catatKeTransaksi diaktifkan & akunId diisi:
    // Utang dibayar: kas keluar (expense)
    // Piutang dibayar: kas masuk (income)
    if (catatKeTransaksi && akunId) {
      await tambahTransaksi({
        tanggal,
        type: d.tipe === "utang" ? "expense" : "income",
        jumlah: nominalBayar,
        kategoriId: d.tipe === "utang" ? "kat-lain-keluar" : "kat-lain-masuk",
        akunId,
        catatan: `${d.tipe === "utang" ? "Bayar cicilan utang ke" : "Terima cicilan piutang dari"} ${d.pihak}${
          catatan ? ` (${catatan})` : ""
        }`,
      });
    }

    const itemUpdated: UtangPiutang = {
      ...d,
      terbayar: terbayarBaru,
      status: lunas ? "lunas" : "belum_lunas",
      riwayat: [...(d.riwayat || []), riwayatBaru],
    };

    await db.debts.put(itemUpdated);
    beriTahuBerubah();
    void pushDebt(itemUpdated);
  }

  /**
   * Perbaikan untuk piutang/utang LAMA yang dibuat sebelum fitur auto-potong saldo.
   * Dulu checkbox "Catat ke transaksi" default mati, sehingga tidak ada mutasi kas
   * dan saldo akun (mis. kartu) tidak berkurang/bertambah.
   * Fungsi ini membuatkan mutasi kas awal yang hilang, sekali saja (anti-ganda).
   */
  async function sesuaikanKasAwalUtang(
    id: string
  ): Promise<{ ok: boolean; message: string }> {
    const d = await db.debts.get(id);
    if (!d) return { ok: false, message: "Data tidak ditemukan." };
    if (!d.akunId)
      return { ok: false, message: "Catatan ini tidak memakai akun khusus." };

    const tipePinjaman: TipeTransaksi = d.tipe === "utang" ? "income" : "expense";
    const tipeBalik: TipeTransaksi = d.tipe === "utang" ? "expense" : "income";

    const semuaTrx = await db.transactions.where("akunId").equals(d.akunId).toArray();

    const adaPinjaman = semuaTrx.some(
      (t) =>
        t.akunId === d.akunId &&
        t.jumlah === d.totalNominal &&
        t.type === tipePinjaman &&
        t.tanggal === d.tanggalMulai
    );

    const adaBalik =
      d.terbayar <= 0
        ? true
        : semuaTrx.some(
            (t) =>
              t.akunId === d.akunId &&
              t.jumlah === d.terbayar &&
              t.type === tipeBalik &&
              t.tanggal === d.tanggalMulai
          );

    if (adaPinjaman && adaBalik)
      return { ok: false, message: "Saldo sudah sesuai, tidak perlu penyesuaian." };

    const now = Date.now();
    const perlu: Transaksi[] = [];
    if (!adaPinjaman) {
      perlu.push({
        id: uid("trx-"),
        tanggal: d.tanggalMulai,
        type: tipePinjaman,
        jumlah: d.totalNominal,
        kategoriId: d.tipe === "utang" ? "kat-lain-masuk" : "kat-lain-keluar",
        akunId: d.akunId,
        catatan: `${d.tipe === "utang" ? "Penerimaan pinjaman dari" : "Peminjaman dana ke"} ${d.pihak} (penyesuaian saldo)`,
        createdAt: now,
      });
    }
    if (!adaBalik && d.terbayar > 0) {
      perlu.push({
        id: uid("trx-"),
        tanggal: d.tanggalMulai,
        type: tipeBalik,
        jumlah: d.terbayar,
        kategoriId: d.tipe === "utang" ? "kat-lain-keluar" : "kat-lain-masuk",
        akunId: d.akunId,
        catatan: `Pembayaran awal ${d.tipe} ${d.pihak} (penyesuaian saldo)`,
        createdAt: now + 1,
      });
    }

    if (perlu.length === 0)
      return { ok: false, message: "Saldo sudah sesuai." };

    await db.transactions.bulkAdd(perlu);
    beriTahuBerubah();
    void pushTransactionsBulk(perlu);
    return {
      ok: true,
      message:
        d.tipe === "piutang"
          ? `Saldo akun dikurangi ${perlu.reduce((s, t) => s + (t.type === "expense" ? t.jumlah : -t.jumlah), 0).toLocaleString("id-ID")} agar sesuai piutang.`
          : `Saldo akun ditambah agar sesuai utang.`,
    };
  }

  async function hapusSemua() {
    // 1. Bersihkan seluruh tabel IndexedDB lokal
    await db.transaction(
      "rw",
      [
        db.accounts,
        db.categories,
        db.transactions,
        db.budgets,
        db.goals,
        db.recurring,
        db.debts,
      ],
      async () => {
        await Promise.all([
          db.accounts.clear(),
          db.categories.clear(),
          db.transactions.clear(),
          db.budgets.clear(),
          db.goals.clear(),
          db.recurring.clear(),
          db.debts.clear(),
        ]);
        await db.accounts.bulkPut(AKUN_BAWAAN);
        await db.categories.bulkPut(KATEGORI_BAWAAN);
      }
    );

    // 2. Bersihkan seluruh data di database Supabase Cloud
    const resCloud = await clearAllCloudData();
    if (!resCloud.success && resCloud.message) {
      console.warn("Peringatan saat menghapus data cloud:", resCloud.message);
    }

    // 3. Bersihkan sisa cache peramban jika ada
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("fund_local_cache_v2");
        localStorage.removeItem("fund_local_cache");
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
      recurring: [],
      debts: [],
    };
    memoryCache = resetState;
    memoryLoaded = true;
    setState(resetState);
    beriTahuBerubah();

    return resCloud;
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
    ubahAkun,
    hapusAkun,
    tambahKategori,
    hapusKategori,
    simpanAnggaran,
    hapusAnggaran,
    tambahTarget,
    ubahTarget,
    hapusTarget,
    nabungTarget,
    tambahBerulang,
    ubahBerulang,
    hapusBerulang,
    toggleAktifBerulang,
    catatTransaksiRutin,
    tambahUtang,
    ubahUtang,
    hapusUtang,
    bayarCicilanUtang,
    sesuaikanKasAwalUtang,
    hapusSemua,
  };
}

export type Fund = ReturnType<typeof useFund>;
