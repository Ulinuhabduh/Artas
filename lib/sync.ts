import { beriTahuBerubah, db } from "./db";
import { supabase } from "./supabase";
import type { Akun, Anggaran, Kategori, Target, Transaksi } from "./types";

const LAST_SYNC_KEY = "artas_last_cloud_sync";

export function getLastSyncTime(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(LAST_SYNC_KEY);
}

function setLastSyncTime() {
  if (typeof window === "undefined") return;
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
}

/** Unggah seluruh data lokal saat ini ke cloud Supabase */
export async function uploadLocalToSupabase(): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: "Supabase belum dikonfigurasi (.env.local)." };

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData?.user) {
    return { success: false, message: "Silakan login ke akun Supabase terlebih dahulu." };
  }

  const userId = userData.user.id;

  try {
    const [accounts, categories, transactions, budgets, goals] = await Promise.all([
      db.accounts.toArray(),
      db.categories.toArray(),
      db.transactions.toArray(),
      db.budgets.toArray(),
      db.goals.toArray(),
    ]);

    // 1. Akun
    if (accounts.length > 0) {
      const rows = accounts.map((a) => ({
        id: a.id,
        user_id: userId,
        name: a.name,
        type: a.type,
        saldo_awal: a.saldoAwal,
      }));
      const { error } = await supabase.from("accounts").upsert(rows);
      if (error) throw new Error(`Gagal sync akun: ${error.message}`);
    }

    // 2. Kategori
    if (categories.length > 0) {
      const rows = categories.map((k) => ({
        id: k.id,
        user_id: userId,
        name: k.name,
        type: k.type,
        icon: k.icon,
        color: k.color,
      }));
      const { error } = await supabase.from("categories").upsert(rows);
      if (error) throw new Error(`Gagal sync kategori: ${error.message}`);
    }

    // 3. Transaksi
    if (transactions.length > 0) {
      const rows = transactions.map((t) => ({
        id: t.id,
        user_id: userId,
        tanggal: t.tanggal,
        type: t.type,
        jumlah: t.jumlah,
        kategori_id: t.kategoriId,
        akun_id: t.akunId,
        catatan: t.catatan ?? "",
        created_at: new Date(t.createdAt || Date.now()).toISOString(),
      }));
      const { error } = await supabase.from("transactions").upsert(rows);
      if (error) throw new Error(`Gagal sync transaksi: ${error.message}`);
    }

    // 4. Anggaran
    if (budgets.length > 0) {
      const rows = budgets.map((b) => ({
        id: b.id,
        user_id: userId,
        kategori_id: b.kategoriId,
        bulan: b.bulan,
        batas: b.batas,
      }));
      const { error } = await supabase.from("budgets").upsert(rows);
      if (error) throw new Error(`Gagal sync anggaran: ${error.message}`);
    }

    // 5. Target Tabungan
    if (goals.length > 0) {
      const rows = goals.map((g) => ({
        id: g.id,
        user_id: userId,
        nama: g.nama,
        target: g.target,
        terkumpul: g.terkumpul,
        tenggat: g.tenggat || null,
        catatan: g.catatan || null,
      }));
      const { error } = await supabase.from("goals").upsert(rows);
      if (error) throw new Error(`Gagal sync target: ${error.message}`);
    }

    setLastSyncTime();
    return {
      success: true,
      message: `Berhasil mengunggah data ke Cloud (${transactions.length} transaksi, ${accounts.length} akun).`,
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah ke Cloud",
    };
  }
}

/** Unduh seluruh data cloud Supabase ke database lokal (IndexedDB) */
export async function downloadSupabaseToLocal(): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: "Supabase belum dikonfigurasi (.env.local)." };

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData?.user) {
    return { success: false, message: "Silakan login ke akun Supabase terlebih dahulu." };
  }

  try {
    const [accRes, katRes, trxRes, bdgRes, golRes] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("categories").select("*"),
      supabase.from("transactions").select("*"),
      supabase.from("budgets").select("*"),
      supabase.from("goals").select("*"),
    ]);

    if (accRes.error) throw new Error(`Akun: ${accRes.error.message}`);
    if (katRes.error) throw new Error(`Kategori: ${katRes.error.message}`);
    if (trxRes.error) throw new Error(`Transaksi: ${trxRes.error.message}`);
    if (bdgRes.error) throw new Error(`Anggaran: ${bdgRes.error.message}`);
    if (golRes.error) throw new Error(`Target: ${golRes.error.message}`);

    const cloudAccounts: Akun[] = (accRes.data || []).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      saldoAwal: Number(a.saldo_awal),
    }));

    const cloudCategories: Kategori[] = (katRes.data || []).map((k) => ({
      id: k.id,
      name: k.name,
      type: k.type,
      icon: k.icon,
      color: k.color,
    }));

    const cloudTransactions: Transaksi[] = (trxRes.data || []).map((t) => ({
      id: t.id,
      tanggal: t.tanggal,
      type: t.type,
      jumlah: Number(t.jumlah),
      kategoriId: t.kategori_id,
      akunId: t.akun_id,
      catatan: t.catatan || "",
      createdAt: t.created_at ? new Date(t.created_at).getTime() : Date.now(),
    }));

    const cloudBudgets: Anggaran[] = (bdgRes.data || []).map((b) => ({
      id: b.id,
      kategoriId: b.kategori_id,
      bulan: b.bulan,
      batas: Number(b.batas),
    }));

    const cloudGoals: Target[] = (golRes.data || []).map((g) => ({
      id: g.id,
      nama: g.nama,
      target: Number(g.target),
      terkumpul: Number(g.terkumpul),
      tenggat: g.tenggat || undefined,
      catatan: g.catatan || undefined,
    }));

    // Simpan ke IndexedDB lokal
    await db.transaction("rw", [db.accounts, db.categories, db.transactions, db.budgets, db.goals], async () => {
      if (cloudAccounts.length > 0) await db.accounts.bulkPut(cloudAccounts);
      if (cloudCategories.length > 0) await db.categories.bulkPut(cloudCategories);
      if (cloudTransactions.length > 0) await db.transactions.bulkPut(cloudTransactions);
      if (cloudBudgets.length > 0) await db.budgets.bulkPut(cloudBudgets);
      if (cloudGoals.length > 0) await db.goals.bulkPut(cloudGoals);
    });

    beriTahuBerubah();
    setLastSyncTime();

    return {
      success: true,
      message: `Berhasil mengunduh ${cloudTransactions.length} transaksi & ${cloudAccounts.length} akun dari Cloud.`,
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Terjadi kesalahan saat mengunduh dari Cloud",
    };
  }
}
