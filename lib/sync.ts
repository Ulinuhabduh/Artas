import type { RealtimeChannel } from "@supabase/supabase-js";
import { beriTahuBerubah, db } from "./db";
import { AKUN_BAWAAN, KATEGORI_BAWAAN } from "./seed";
import { supabase } from "./supabase";
import type {
  Akun,
  Anggaran,
  Kategori,
  Target,
  Transaksi,
  TransaksiBerulang,
  UtangPiutang,
  RiwayatBayarUtang,
} from "./types";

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
    if (session?.user?.id) return session.user.id;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

// Global active channel reference
let activeChannel: RealtimeChannel | null = null;

// =======================================================
// PUSH & DELETE TUNGGAL (Background Auto-Sync saat aksi CRUD lokal)
// =======================================================

export async function pushTransaction(t: Transaksi): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    // 1. Kirim pesan broadcast instan ke tab / perangkat lain yang sedang terbuka
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_transaction",
        payload: { transaction: t, userId },
      });
    }

    // 2. Simpan ke database Supabase
    const { error } = await supabase.from("transactions").upsert({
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

    if (error) console.warn("Gagal auto-sync transaksi ke cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "bulk_upsert_transactions",
        payload: { transactions: txs, userId },
      });
    }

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

    const { error } = await supabase.from("transactions").upsert(rows);
    if (error) console.warn("Gagal auto-sync bulk transaksi ke cloud:", error.message);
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
    // 1. Broadcast penghapusan instan ke tab / perangkat lain yang aktif
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_transaction",
        payload: { id, userId },
      });
    }

    // 2. Hapus permanen di Supabase database
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.warn("Gagal hapus transaksi di cloud:", error.message);
    }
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_account",
        payload: { account: a, userId },
      });
    }

    const { error } = await supabase.from("accounts").upsert({
      id: a.id,
      user_id: userId,
      name: a.name,
      type: a.type,
      saldo_awal: a.saldoAwal,
    });
    if (error) console.warn("Gagal auto-sync akun ke cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_account",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus akun di cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_category",
        payload: { category: k, userId },
      });
    }

    const { error } = await supabase.from("categories").upsert({
      id: k.id,
      user_id: userId,
      name: k.name,
      type: k.type,
      icon: k.icon,
      color: k.color,
    });
    if (error) console.warn("Gagal auto-sync kategori ke cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_category",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus kategori di cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_budget",
        payload: { budget: b, userId },
      });
    }

    const { error } = await supabase.from("budgets").upsert({
      id: b.id,
      user_id: userId,
      kategori_id: b.kategoriId,
      bulan: b.bulan,
      batas: b.batas,
    });
    if (error) console.warn("Gagal auto-sync anggaran ke cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_budget",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus anggaran di cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_goal",
        payload: { goal: g, userId },
      });
    }

    const { error } = await supabase.from("goals").upsert({
      id: g.id,
      user_id: userId,
      nama: g.nama,
      target: g.target,
      terkumpul: g.terkumpul,
      tenggat: g.tenggat || null,
      catatan: g.catatan || null,
    });
    if (error) console.warn("Gagal auto-sync target ke cloud:", error.message);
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
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_goal",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("goals")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus target di cloud:", error.message);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus target di cloud:", err);
  }
}

export async function pushRecurring(r: TransaksiBerulang): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_recurring",
        payload: { recurring: r, userId },
      });
    }

    const { error } = await supabase.from("recurring_transactions").upsert({
      id: r.id,
      user_id: userId,
      nama: r.nama,
      type: r.tipe,
      jumlah: r.jumlah,
      kategori_id: r.kategoriId,
      akun_id: r.akunId,
      frekuensi: r.frekuensi,
      tanggal_jatuh_tempo: r.tanggalJatuhTempo,
      terakhir_dicatat: r.terakhirDicatat || null,
      aktif: r.aktif,
      catatan: r.catatan || null,
    });
    if (error) console.warn("Gagal auto-sync transaksi rutin ke cloud:", error.message);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync transaksi rutin ke cloud:", err);
  }
}

export async function deleteRecurringFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_recurring",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("recurring_transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus transaksi rutin di cloud:", error.message);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus transaksi rutin di cloud:", err);
  }
}

export async function pushDebt(d: UtangPiutang): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "upsert_debt",
        payload: { debt: d, userId },
      });
    }

    const { error } = await supabase.from("debts").upsert({
      id: d.id,
      user_id: userId,
      tipe: d.tipe,
      pihak: d.pihak,
      total_nominal: d.totalNominal,
      terbayar: d.terbayar,
      tanggal_mulai: d.tanggalMulai,
      tenggat: d.tenggat || null,
      status: d.status,
      catatan: d.catatan || null,
      akun_id: d.akunId || null,
      riwayat: d.riwayat || [],
    });
    if (error) console.warn("Gagal auto-sync utang/piutang ke cloud:", error.message);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal auto-sync utang/piutang ke cloud:", err);
  }
}

export async function deleteDebtFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await getUserId();
  if (!userId) return;

  try {
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "delete_debt",
        payload: { id, userId },
      });
    }

    const { error } = await supabase
      .from("debts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) console.warn("Gagal hapus utang/piutang di cloud:", error.message);
    setLastSyncTime();
  } catch (err) {
    console.warn("Gagal hapus utang/piutang di cloud:", err);
  }
}

export async function clearAllCloudData(): Promise<{ success: boolean; message?: string }> {
  if (!supabase) return { success: true };
  const userId = await getUserId();
  if (!userId) return { success: true };

  try {
    if (activeChannel) {
      void activeChannel.send({
        type: "broadcast",
        event: "clear_all_data",
        payload: { userId },
      });
    }

    // 1. Hapus seluruh data transaksi, anggaran, target, rutin, dan utang di Supabase
    const [tRes, bRes, gRes, rRes, dRes] = await Promise.all([
      supabase.from("transactions").delete().eq("user_id", userId),
      supabase.from("budgets").delete().eq("user_id", userId),
      supabase.from("goals").delete().eq("user_id", userId),
      supabase.from("recurring_transactions").delete().eq("user_id", userId),
      supabase.from("debts").delete().eq("user_id", userId),
    ]);

    for (const res of [tRes, bRes, gRes, rRes, dRes]) {
      if (res.error && !isTableMissing(res.error)) {
        console.warn("Peringatan saat menghapus tabel cloud:", res.error.message);
      }
    }

    // 2. Hapus seluruh akun dan kategori kustom di cloud
    await Promise.all([
      supabase.from("accounts").delete().eq("user_id", userId),
      supabase.from("categories").delete().eq("user_id", userId),
    ]);

    // 3. Masukkan kembali akun bawaan & kategori bawaan bersih (saldo 0) ke cloud
    const accRows = AKUN_BAWAAN.map((a) => ({
      id: a.id,
      user_id: userId,
      name: a.name,
      type: a.type,
      saldo_awal: 0,
    }));
    const katRows = KATEGORI_BAWAAN.map((k) => ({
      id: k.id,
      user_id: userId,
      name: k.name,
      type: k.type,
      icon: k.icon,
      color: k.color,
    }));

    await Promise.all([
      supabase.from("accounts").upsert(accRows),
      supabase.from("categories").upsert(katRows),
    ]);

    setLastSyncTime();
    return { success: true };
  } catch (err) {
    console.warn("Gagal menghapus data di cloud:", err);
    return {
      success: false,
      message: err instanceof Error ? err.message : "Terjadi kesalahan saat menghapus data di database cloud",
    };
  }
}

// =======================================================
// REALTIME SUBSCRIPTION (Sinkronisasi live antar perangkat)
// =======================================================

export function setupRealtimeSync(): () => void {
  const client = supabase;
  if (!client) return () => {};

  if (activeChannel) {
    void client.removeChannel(activeChannel);
    activeChannel = null;
  }

  const channel = client.channel("artas-realtime-all");

  // A. Realtime Broadcast Listener (Instan via WebSocket antar-perangkat)
  channel
    .on("broadcast", { event: "delete_transaction" }, async ({ payload }) => {
      if (payload?.id) {
        await db.transactions.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_transaction" }, async ({ payload }) => {
      if (payload?.transaction) {
        await db.transactions.put(payload.transaction);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "bulk_upsert_transactions" }, async ({ payload }) => {
      if (Array.isArray(payload?.transactions)) {
        await db.transactions.bulkPut(payload.transactions);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_account" }, async ({ payload }) => {
      if (payload?.id) {
        await db.accounts.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_account" }, async ({ payload }) => {
      if (payload?.account) {
        await db.accounts.put(payload.account);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_category" }, async ({ payload }) => {
      if (payload?.id) {
        await db.categories.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_category" }, async ({ payload }) => {
      if (payload?.category) {
        await db.categories.put(payload.category);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_budget" }, async ({ payload }) => {
      if (payload?.id) {
        await db.budgets.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_budget" }, async ({ payload }) => {
      if (payload?.budget) {
        await db.budgets.put(payload.budget);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_goal" }, async ({ payload }) => {
      if (payload?.id) {
        await db.goals.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_goal" }, async ({ payload }) => {
      if (payload?.goal) {
        await db.goals.put(payload.goal);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_recurring" }, async ({ payload }) => {
      if (payload?.id) {
        await db.recurring.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_recurring" }, async ({ payload }) => {
      if (payload?.recurring) {
        await db.recurring.put(payload.recurring);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "delete_debt" }, async ({ payload }) => {
      if (payload?.id) {
        await db.debts.delete(payload.id);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "upsert_debt" }, async ({ payload }) => {
      if (payload?.debt) {
        await db.debts.put(payload.debt);
        beriTahuBerubah();
      }
    })
    .on("broadcast", { event: "clear_all_data" }, async () => {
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
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("fund_local_cache_v2");
          localStorage.removeItem("fund_local_cache");
        } catch {}
      }
      beriTahuBerubah();
    });

  // B. PostgreSQL Replication Listener (Backup jika perangkat lain baru online)
  channel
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
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.transactions.delete(id);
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
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.accounts.delete(id);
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
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.categories.delete(id);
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
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.budgets.delete(id);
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
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.goals.delete(id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error goals:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "recurring_transactions" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              nama: string;
              type: "income" | "expense";
              jumlah: number | string;
              kategori_id: string;
              akun_id: string;
              frekuensi: "harian" | "mingguan" | "bulanan" | "tahunan";
              tanggal_jatuh_tempo: number | string;
              terakhir_dicatat?: string | null;
              aktif: boolean;
              catatan?: string | null;
              created_at?: string | null;
            };
            if (row?.id) {
              await db.recurring.put({
                id: row.id,
                nama: row.nama,
                tipe: row.type,
                jumlah: Number(row.jumlah),
                kategoriId: row.kategori_id,
                akunId: row.akun_id,
                frekuensi: row.frekuensi,
                tanggalJatuhTempo: Number(row.tanggal_jatuh_tempo),
                terakhirDicatat: row.terakhir_dicatat || undefined,
                aktif: Boolean(row.aktif),
                catatan: row.catatan || undefined,
                createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.recurring.delete(id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error recurring_transactions:", err);
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "debts" },
      async (payload) => {
        try {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new as {
              id: string;
              tipe: "utang" | "piutang";
              pihak: string;
              total_nominal: number | string;
              terbayar: number | string;
              tanggal_mulai: string;
              tenggat?: string | null;
              status: "belum_lunas" | "lunas";
              catatan?: string | null;
              akun_id?: string | null;
              riwayat?: RiwayatBayarUtang[] | null;
              created_at?: string | null;
            };
            if (row?.id) {
              await db.debts.put({
                id: row.id,
                tipe: row.tipe,
                pihak: row.pihak,
                totalNominal: Number(row.total_nominal),
                terbayar: Number(row.terbayar),
                tanggalMulai: row.tanggal_mulai,
                tenggat: row.tenggat || undefined,
                status: row.status,
                catatan: row.catatan || undefined,
                akunId: row.akun_id || undefined,
                riwayat: Array.isArray(row.riwayat) ? row.riwayat : [],
                createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
              });
              beriTahuBerubah();
            }
          } else if (payload.eventType === "DELETE") {
            const id = (payload.old as { id?: string } | null)?.id;
            if (id) {
              await db.debts.delete(id);
              beriTahuBerubah();
            }
          }
        } catch (err) {
          console.warn("Realtime error debts:", err);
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
// SINKRONISASI LENGKAP (Bulk Upload & Download / Reconcile)
// =======================================================

function isTableMissing(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  return Boolean(
    err.message?.includes("schema cache") ||
      err.message?.includes("does not exist") ||
      err.message?.includes("relation") ||
      err.code === "42P01" ||
      err.code === "PGRST204" ||
      err.code === "PGRST205"
  );
}

/** Unggah seluruh data lokal saat ini ke cloud Supabase */
export async function uploadLocalToSupabase(): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: "Supabase belum dikonfigurasi (.env.local)." };

  const userId = await getUserId();
  if (!userId) {
    return { success: false, message: "Silakan login ke akun Supabase terlebih dahulu." };
  }

  try {
    const [accounts, categories, transactions, budgets, goals, recurring, debts] = await Promise.all([
      db.accounts.toArray(),
      db.categories.toArray(),
      db.transactions.toArray(),
      db.budgets.toArray(),
      db.goals.toArray(),
      db.recurring.toArray(),
      db.debts.toArray(),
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

    // 6. Transaksi Berulang
    if (recurring.length > 0) {
      const rows = recurring.map((r) => ({
        id: r.id,
        user_id: userId,
        nama: r.nama,
        type: r.tipe,
        jumlah: r.jumlah,
        kategori_id: r.kategoriId,
        akun_id: r.akunId,
        frekuensi: r.frekuensi,
        tanggal_jatuh_tempo: r.tanggalJatuhTempo,
        terakhir_dicatat: r.terakhirDicatat || null,
        aktif: r.aktif,
        catatan: r.catatan || null,
      }));
      const { error } = await supabase.from("recurring_transactions").upsert(rows);
      if (error) {
        if (!isTableMissing(error)) {
          throw new Error(`Gagal sync transaksi rutin: ${error.message}`);
        } else {
          console.warn("Tabel recurring_transactions belum dibuat di Supabase, dilewati.");
        }
      }
    }

    // 7. Utang & Piutang
    if (debts.length > 0) {
      const rows = debts.map((d) => ({
        id: d.id,
        user_id: userId,
        tipe: d.tipe,
        pihak: d.pihak,
        total_nominal: d.totalNominal,
        terbayar: d.terbayar,
        tanggal_mulai: d.tanggalMulai,
        tenggat: d.tenggat || null,
        status: d.status,
        catatan: d.catatan || null,
        akun_id: d.akunId || null,
        riwayat: d.riwayat || [],
      }));
      const { error } = await supabase.from("debts").upsert(rows);
      if (error) {
        if (!isTableMissing(error)) {
          throw new Error(`Gagal sync utang/piutang: ${error.message}`);
        } else {
          console.warn("Tabel debts belum dibuat di Supabase, dilewati.");
        }
      }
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

/** Unduh seluruh data cloud Supabase dan rekonsiliasi dengan database lokal (IndexedDB) */
export async function downloadSupabaseToLocal(): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: "Supabase belum dikonfigurasi (.env.local)." };

  const userId = await getUserId();
  if (!userId) {
    return { success: false, message: "Silakan login ke akun Supabase terlebih dahulu." };
  }

  try {
    const [accRes, katRes, trxRes, bdgRes, golRes, recRes, dbtRes] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("categories").select("*"),
      supabase.from("transactions").select("*"),
      supabase.from("budgets").select("*"),
      supabase.from("goals").select("*"),
      supabase.from("recurring_transactions").select("*"),
      supabase.from("debts").select("*"),
    ]);

    if (accRes.error) throw new Error(`Akun: ${accRes.error.message}`);
    if (katRes.error) throw new Error(`Kategori: ${katRes.error.message}`);
    if (trxRes.error) throw new Error(`Transaksi: ${trxRes.error.message}`);
    if (bdgRes.error) throw new Error(`Anggaran: ${bdgRes.error.message}`);
    if (golRes.error) throw new Error(`Target: ${golRes.error.message}`);
    if (recRes.error) {
      if (!isTableMissing(recRes.error)) throw new Error(`Rutin: ${recRes.error.message}`);
      console.warn("Tabel recurring_transactions belum dibuat di Supabase, dilewati.");
    }
    if (dbtRes.error) {
      if (!isTableMissing(dbtRes.error)) throw new Error(`Utang: ${dbtRes.error.message}`);
      console.warn("Tabel debts belum dibuat di Supabase, dilewati.");
    }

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

    const cloudRecurring: TransaksiBerulang[] = (!recRes.error && Array.isArray(recRes.data))
      ? recRes.data.map((r) => ({
          id: r.id,
          nama: r.nama,
          tipe: r.type,
          jumlah: Number(r.jumlah),
          kategoriId: r.kategori_id,
          akunId: r.akun_id,
          frekuensi: r.frekuensi,
          tanggalJatuhTempo: Number(r.tanggal_jatuh_tempo),
          terakhirDicatat: r.terakhir_dicatat || undefined,
          aktif: Boolean(r.aktif),
          catatan: r.catatan || undefined,
          createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
        }))
      : [];

    const cloudDebts: UtangPiutang[] = (!dbtRes.error && Array.isArray(dbtRes.data))
      ? dbtRes.data.map((d) => ({
          id: d.id,
          tipe: d.tipe,
          pihak: d.pihak,
          totalNominal: Number(d.total_nominal),
          terbayar: Number(d.terbayar),
          tanggalMulai: d.tanggal_mulai,
          tenggat: d.tenggat || undefined,
          status: d.status,
          catatan: d.catatan || undefined,
          akunId: d.akun_id || undefined,
          riwayat: Array.isArray(d.riwayat) ? d.riwayat : [],
          createdAt: d.created_at ? new Date(d.created_at).getTime() : Date.now(),
        }))
      : [];

    // Simpan ke IndexedDB lokal dan hapus data lokal yang telah dihapus di cloud
    await db.transaction(
      "rw",
      [db.accounts, db.categories, db.transactions, db.budgets, db.goals, db.recurring, db.debts],
      async () => {
        // 1. Transaksi: Hapus transaksi lokal yang sudah tidak ada di cloud
        const cloudTrxIds = new Set(cloudTransactions.map((t) => t.id));
        const localTrxs = await db.transactions.toArray();
        const trxsToDelete = localTrxs.filter((t) => !cloudTrxIds.has(t.id)).map((t) => t.id);
        if (trxsToDelete.length > 0) {
          await db.transactions.bulkDelete(trxsToDelete);
        }
        if (cloudTransactions.length > 0) {
          await db.transactions.bulkPut(cloudTransactions);
        }

        // 2. Akun: Hapus akun lokal yang sudah tidak ada di cloud jika cloud memiliki akun
        if (cloudAccounts.length > 0) {
          const cloudAccIds = new Set(cloudAccounts.map((a) => a.id));
          const localAccs = await db.accounts.toArray();
          const accsToDelete = localAccs.filter((a) => !cloudAccIds.has(a.id)).map((a) => a.id);
          if (accsToDelete.length > 0) {
            await db.accounts.bulkDelete(accsToDelete);
          }
          await db.accounts.bulkPut(cloudAccounts);
        }

        // 3. Kategori: Hapus kategori lokal yang sudah tidak ada di cloud jika cloud memiliki kategori
        if (cloudCategories.length > 0) {
          const cloudKatIds = new Set(cloudCategories.map((k) => k.id));
          const localKats = await db.categories.toArray();
          const katsToDelete = localKats.filter((k) => !cloudKatIds.has(k.id)).map((k) => k.id);
          if (katsToDelete.length > 0) {
            await db.categories.bulkDelete(katsToDelete);
          }
          await db.categories.bulkPut(cloudCategories);
        }

        // 4. Anggaran: Hapus anggaran lokal yang sudah tidak ada di cloud
        const cloudBdgIds = new Set(cloudBudgets.map((b) => b.id));
        const localBdgs = await db.budgets.toArray();
        const bdgsToDelete = localBdgs.filter((b) => !cloudBdgIds.has(b.id)).map((b) => b.id);
        if (bdgsToDelete.length > 0) {
          await db.budgets.bulkDelete(bdgsToDelete);
        }
        if (cloudBudgets.length > 0) {
          await db.budgets.bulkPut(cloudBudgets);
        }

        // 5. Target: Hapus target lokal yang sudah tidak ada di cloud
        const cloudGolIds = new Set(cloudGoals.map((g) => g.id));
        const localGols = await db.goals.toArray();
        const golsToDelete = localGols.filter((g) => !cloudGolIds.has(g.id)).map((g) => g.id);
        if (golsToDelete.length > 0) {
          await db.goals.bulkDelete(golsToDelete);
        }
        if (cloudGoals.length > 0) {
          await db.goals.bulkPut(cloudGoals);
        }

        // 6. Transaksi Berulang: Hapus lokal yang tidak ada di cloud jika tabel cloud aktif
        if (!recRes.error) {
          const cloudRecIds = new Set(cloudRecurring.map((r) => r.id));
          const localRecs = await db.recurring.toArray();
          const recsToDelete = localRecs.filter((r) => !cloudRecIds.has(r.id)).map((r) => r.id);
          if (recsToDelete.length > 0) {
            await db.recurring.bulkDelete(recsToDelete);
          }
          if (cloudRecurring.length > 0) {
            await db.recurring.bulkPut(cloudRecurring);
          }
        }

        // 7. Utang & Piutang: Hapus lokal yang tidak ada di cloud jika tabel cloud aktif
        if (!dbtRes.error) {
          const cloudDbtIds = new Set(cloudDebts.map((d) => d.id));
          const localDbts = await db.debts.toArray();
          const dbtsToDelete = localDbts.filter((d) => !cloudDbtIds.has(d.id)).map((d) => d.id);
          if (dbtsToDelete.length > 0) {
            await db.debts.bulkDelete(dbtsToDelete);
          }
          if (cloudDebts.length > 0) {
            await db.debts.bulkPut(cloudDebts);
          }
        }
      }
    );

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

    // Cek apakah di cloud sudah ada transaksi atau akun
    const [trxRes, accRes] = await Promise.all([
      supabase.from("transactions").select("*", { count: "exact", head: true }),
      supabase.from("accounts").select("*", { count: "exact", head: true }),
    ]);

    const cloudTrxCount = trxRes.count ?? 0;
    const cloudAccCount = accRes.count ?? 0;
    const cloudHasData = cloudTrxCount > 0 || cloudAccCount > 0;

    const localTrxCount = await db.transactions.count();
    const hasSyncedBefore = Boolean(getLastSyncTime());

    if (!cloudHasData && localTrxCount > 0 && !hasSyncedBefore) {
      // Cloud masih kosong tapi perangkat baru pertama kali terhubung dari mode offline murni
      await uploadLocalToSupabase();
    } else {
      // Unduh data terbaru dari cloud ke lokal dan selaraskan (hapus data lokal jika di cloud sudah dihapus)
      await downloadSupabaseToLocal();
    }
  } catch (err) {
    console.warn("syncOnLogin gagal:", err);
  }
}
