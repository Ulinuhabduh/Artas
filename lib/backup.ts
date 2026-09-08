import Papa from "papaparse";
import { db } from "./db";
import { bangunBackup, validasiBackup } from "./seed";
import type { BackupFile } from "./types";
import { formatBulan, formatTanggal } from "./format";

function unduhBlob(namaFile: string, isi: string, tipe: string) {
  const blob = new Blob([isi], { type: tipe });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportJSON() {
  const [accounts, categories, transactions, budgets, goals, recurring, debts] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactions.toArray(),
    db.budgets.toArray(),
    db.goals.toArray(),
    db.recurring.toArray(),
    db.debts.toArray(),
  ]);
  const data = bangunBackup(accounts, categories, transactions, budgets, goals, recurring, debts);
  const tgl = new Date().toISOString().slice(0, 10);
  unduhBlob(
    `artas-backup-${tgl}.json`,
    JSON.stringify(data, null, 2),
    "application/json"
  );
}

export async function exportCSVTransaksi(bulan?: string) {
  const [transactions, categories, accounts] = await Promise.all([
    db.transactions.toArray(),
    db.categories.toArray(),
    db.accounts.toArray(),
  ]);
  const namaKat = new Map(categories.map((k) => [k.id, k.name]));
  const namaAkun = new Map(accounts.map((a) => [a.id, a.name]));
  const rows = transactions
    .filter((t) => (!bulan ? true : t.tanggal.startsWith(bulan)))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
    .map((t) => ({
      Tanggal: t.tanggal,
      Tipe: t.type === "income" ? "Pemasukan" : "Pengeluaran",
      Jumlah_Rp: t.jumlah,
      Kategori: namaKat.get(t.kategoriId) ?? t.kategoriId,
      Akun: namaAkun.get(t.akunId) ?? t.akunId,
      Catatan: t.catatan,
    }));
  const csvTrx = rows.length
    ? Papa.unparse(rows as unknown as Record<string, unknown>[])
    : Papa.unparse({ fields: ["Tanggal", "Tipe", "Jumlah_Rp", "Kategori", "Akun", "Catatan"], data: [] });
  unduhBlob(
    bulan ? `artas-transaksi-${bulan}.csv` : `artas-transaksi-semua.csv`,
    "\uFEFF" + csvTrx,
    "text/csv;charset=utf-8"
  );
}

export async function exportCSVRingkasan() {
  const transactions = await db.transactions.toArray();
  const perBulan = new Map<string, { masuk: number; keluar: number }>();
  for (const t of transactions) {
    const b = t.tanggal.slice(0, 7);
    const cur = perBulan.get(b) ?? { masuk: 0, keluar: 0 };
    if (t.type === "income") cur.masuk += t.jumlah;
    else cur.keluar += t.jumlah;
    perBulan.set(b, cur);
  }
  const rows = [...perBulan.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bulan, v]) => ({
      Bulan: formatBulan(bulan),
      Pemasukan_Rp: v.masuk,
      Pengeluaran_Rp: v.keluar,
      Selisih_Rp: v.masuk - v.keluar,
    }));
  const csvRingkas = rows.length
    ? Papa.unparse(rows as unknown as Record<string, unknown>[])
    : Papa.unparse({ fields: ["Bulan", "Pemasukan_Rp", "Pengeluaran_Rp", "Selisih_Rp"], data: [] });
  unduhBlob("artas-ringkasan-bulanan.csv", "\uFEFF" + csvRingkas, "text/csv;charset=utf-8");
}

export type ModeImpor = "timpa" | "gabung";

export async function importJSONFile(file: File, mode: ModeImpor): Promise<{ jumlah: number }> {
  const teks = await file.text();
  let data: unknown;
  try {
    data = JSON.parse(teks);
  } catch {
    throw new Error("File bukan JSON yang valid.");
  }
  const err = validasiBackup(data);
  if (err) throw new Error(err);
  const b = data as BackupFile;

  if (mode === "timpa") {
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
        const tasks: Promise<unknown>[] = [
          db.accounts.bulkAdd(b.accounts),
          db.categories.bulkAdd(b.categories),
          db.transactions.bulkAdd(b.transactions),
          db.budgets.bulkAdd(b.budgets),
          db.goals.bulkAdd(b.goals),
        ];
        if (b.recurring && b.recurring.length > 0) {
          tasks.push(db.recurring.bulkAdd(b.recurring));
        }
        if (b.debts && b.debts.length > 0) {
          tasks.push(db.debts.bulkAdd(b.debts));
        }
        await Promise.all(tasks);
      }
    );
  } else {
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
        const tasks: Promise<unknown>[] = [
          db.accounts.bulkPut(b.accounts),
          db.categories.bulkPut(b.categories),
          db.transactions.bulkPut(b.transactions),
          db.budgets.bulkPut(b.budgets),
          db.goals.bulkPut(b.goals),
        ];
        if (b.recurring && b.recurring.length > 0) {
          tasks.push(db.recurring.bulkPut(b.recurring));
        }
        if (b.debts && b.debts.length > 0) {
          tasks.push(db.debts.bulkPut(b.debts));
        }
        await Promise.all(tasks);
      }
    );
  }
  return { jumlah: b.transactions.length };
}

export { formatTanggal };
