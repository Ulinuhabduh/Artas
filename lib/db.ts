import Dexie, { type Table } from "dexie";
import type {
  Akun,
  Anggaran,
  Kategori,
  Target,
  Transaksi,
  TransaksiBerulang,
  UtangPiutang,
} from "./types";

class FundDB extends Dexie {
  accounts!: Table<Akun, string>;
  categories!: Table<Kategori, string>;
  transactions!: Table<Transaksi, string>;
  budgets!: Table<Anggaran, string>;
  goals!: Table<Target, string>;
  recurring!: Table<TransaksiBerulang, string>;
  debts!: Table<UtangPiutang, string>;

  constructor() {
    super("fund-db");
    this.version(1).stores({
      accounts: "id",
      categories: "id",
      transactions: "id, tanggal, kategoriId, akunId, type",
      budgets: "id, kategoriId, bulan",
      goals: "id",
    });
    this.version(2).stores({
      accounts: "id",
      categories: "id",
      transactions: "id, tanggal, kategoriId, akunId, type",
      budgets: "id, kategoriId, bulan",
      goals: "id",
      recurring: "id, aktif, frekuensi",
      debts: "id, tipe, status, pihak",
    });
  }
}

export const db = new FundDB();

/** Beri tahu semua hook agar memuat ulang setelah ada perubahan. */
export function beriTahuBerubah() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("fund-changed"));
  }
}

export function uid(prefix = ""): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return prefix + crypto.randomUUID();
  }
  return (
    prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
  );
}
