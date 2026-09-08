import type { RealtimeChannel } from "@supabase/supabase-js";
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

async function getUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

// =======================================================
// PUSH TUNGGAL (Background Auto-Push saat aksi CRUD lokal)
// =======================================================

export async function pushTransaction(t: Transaksi): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("transactions").upsert({
      id: t.id,
      user_id: userId,
      tanggal: t.tanggal,
      type: t.type,
      jumlah: t.jumlah,
      kategori_id: t.kategoriId,
      akun_id: t.akunId,
      catatan: t.catatan || "",
      created_at: new Date(t.createdAt || Date.now()).toISOString(),
    });
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync transaksi ke cloud:", err);
  }
}

export async function pushTransactionsBulk(txs: Transaksi[]): Promise<void> {
  if (!supabase || txs.length === 0) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    const rows = txs.map((t) => ({
      id: t.id,
      user_id: userId,
      tanggal: t.tanggal,
      type: t.type,
      jumlah: t.jumlah,
      kategori_id: t.kategoriId,
      akun_id: t.akunId,
      catatan: t.catatan || "",
      created_at: new Date(t.createdAt || Date.now()).toISOString(),
    }));
    await supabase.from("transactions").upsert(rows);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync bulk transaksi ke cloud:", err);
  }
}

export async function deleteTransactionFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("transactions").delete().eq("id", id);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus transaksi di cloud:", err);
  }
}

export async function pushAccount(a: Akun): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("accounts").upsert({
      id: a.id,
      user_id: userId,
      name: a.name,
      type: a.type,
      saldo_awal: a.saldoAwal,
    });
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync akun ke cloud:", err);
  }
}

export async function deleteAccountFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("accounts").delete().eq("id", id);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus akun di cloud:", err);
  }
}

export async function pushCategory(k: Kategori): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("categories").upsert({
      id: k.id,
      user_id: userId,
      name: k.name,
      type: k.type,
      icon: k.icon,
      color: k.color,
    });
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync kategori ke cloud:", err);
  }
}

export async function deleteCategoryFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("categories").delete().eq("id", id);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus kategori di cloud:", err);
  }
}

export async function pushBudget(b: Anggaran): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("budgets").upsert({
      id: b.id,
      user_id: userId,
      kategori_id: b.kategoriId,
      bulan: b.bulan,
      batas: b.batas,
    });
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync anggaran ke cloud:", err);
  }
}

export async function deleteBudgetFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("budgets").delete().eq("id", id);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus anggaran di cloud:", err);
  }
}

export async function pushGoal(g: Target): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("goals").upsert({
      id: g.id,
      user_id: userId,
      nama: g.nama,
      target: g.target,
      terkumpul: g.terkumpul,
      tenggat: g.tenggat || null,
      catatan: g.catatan || null,
    });
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync target ke cloud:", err);
  }
}

export async function deleteGoalFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await supabase.from("goals").delete().eq("id", id);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus target di cloud:", err);
  }
}

export async function clearAllCloudData(): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    await Promise.all([
      supabase.from("transactions").delete().eq("user_id", userId),
      supabase.from("budgets").delete().eq("user_id", userId),
      supabase.from("goals").delete().eq("user_id", userId),
      supabase.from("accounts").delete().eq("user_id", userId),
      supabase.from("categories").delete().eq("user_id", userId),
    ]);
  } catch (err) {
    console.warn("Gagal menghapus data di cloud:", err);
  }
}

// =======================================================
// REALTIME SUBSCRIPTION (Sinkronisasi live antar perangkat)
// =======================================================

let activeChannel: RealtimeChannel | null = null;

export function setupRealtimeSync(): () => void {
  const client = supabase;
  if (!client) return () => {};

  if (activeChannel) {
    void client.removeChannel(activeChannel);
    activeChannel = null;
  }

  const channel = client
    .channel("artas-realtime-all")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "transactions" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              tanggal: string;
              type: "income" | "expense";
              jumlah: number | string;
              kategori_id: string;
              akun_id: string;
              catatan?: string | null;
              created_at?: string | null;
            };
            if (row?.id) {
              const t: Transaksi = {
                id: row.id,
                tanggal: row.tanggal,
                type: row.type,
                jumlah: Number(row.jumlah),
                kategoriId: row.kategori_id,
                akunId: row.akun_id,
                catatan: row.catatan || "",
                createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
              };
              await db.transactions.put(t);
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string } | null;
            if (oldRow?.id) {
              await db.transactions.delete(oldRow.id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error transactions:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "accounts" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              name: string;
              type: "cash" | "bank" | "ewallet" | "lainnya";
              saldo_awal: number | string;
            };
            if (row?.id) {
              await db.accounts.put({
                id: row.id,
                name: row.name,
                type: row.type,
                saldoAwal: Number(row.saldo_awal),
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string } | null;
            if (oldRow?.id) {
              await db.accounts.delete(oldRow.id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error accounts:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "categories" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              name: string;
              type: "income" | "expense";
              icon: string;
              color: string;
            };
            if (row?.id) {
              await db.categories.put({
                id: row.id,
                name: row.name,
                type: row.type,
                icon: row.icon,
                color: row.color,
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string } | null;
            if (oldRow?.id) {
              await db.categories.delete(oldRow.id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error categories:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "budgets" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              kategori_id: string;
              bulan: string;
              batas: number | string;
            };
            if (row?.id) {
              await db.budgets.put({
                id: row.id,
                kategoriId: row.kategori_id,
                bulan: row.bulan,
                batas: Number(row.batas),
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string } | null;
            if (oldRow?.id) {
              await db.budgets.delete(oldRow.id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error budgets:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "goals" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              nama: string;
              target: number | string;
              terkumpul: number | string;
              tenggat?: string | null;
              catatan?: string | null;
            };
            if (row?.id) {
              await db.goals.put({
                id: row.id,
                nama: row.nama,
                target: Number(row.target),
                terkumpul: Number(row.terkumpul),
                tenggat: row.tenggat || undefined,
                catatan: row.catatan || undefined,
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id?: string } | null;
            if (oldRow?.id) {
              await db.goals.delete(oldRow.id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error goals:", err);
        }
      }
    )
    .subscribe();

  activeChannel = channel;

  return () => {
    if (activeChannel === channel) {
      void client.removeChannel(channel);
      activeChannel = null;
    }
  };
}

// =======================================================
// SINKRONISASI LENGKAP (Bulk Upload & Download)
// =======================================================

/** Unggah seluruh data lokal saat ini ke cloud Supabase */
export async function uploadLocalToSupabase(): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: "Supabase belum dikonfigurasi (.env.local)." };

  const userId = await getUserId();
  if (!userId) {
    return { success: false, message: "Silakan login ke akun Supabase terlebih dahulu." };
  }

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

  const userId = await getUserId();
  if (!userId) {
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

/** Jalankan sinkronisasi awal saat login atau membuka aplikasi */
export async function syncOnLogin(): Promise<void> {
  if (!supabase) return;
  try {
    const userId = await getUserId();
    if (!userId) return;

    // Cek apakah di cloud sudah ada transaksi
    const { count, error: countErr } = await supabase
      .from("transactions")
      .select("*", { count: "exact", head: true });

    if (countErr) return;

    const localTrxCount = await db.transactions.count();

    if ((count === 0 || count === null) && localTrxCount > 0) {
      // Cloud masih kosong tapi lokal sudah ada transaksi -> otomatis unggah data lokal ke cloud
      await uploadLocalToSupabase();
    } else {
      // Unduh data terbaru dari cloud ke lokal
      await downloadSupabaseToLocal();
      // Kemudian jika ada data lokal offline yang belum sempat terunggah, unggah
      if (localTrxCount > 0) {
        await uploadLocalToSupabase();
      }
    }
  } catch (err) {
    console.warn("syncOnLogin gagal:", err);
  }
}
