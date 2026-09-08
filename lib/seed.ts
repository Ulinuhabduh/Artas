import type { Akun, Anggaran, BackupFile, Kategori, Target, Transaksi } from "./types";

export const KATEGORI_BAWAAN: Kategori[] = [
  { id: "kat-gaji", name: "Gaji", type: "income", icon: "gaji", color: "#16a34a" },
  { id: "kat-usaha", name: "Usaha", type: "income", icon: "usaha", color: "#059669" },
  { id: "kat-lain-masuk", name: "Lainnya (Masuk)", type: "income", icon: "masuk", color: "#0d9488" },
  { id: "kat-makan", name: "Makan & Minum", type: "expense", icon: "makan", color: "#f59e0b" },
  { id: "kat-transport", name: "Transportasi", type: "expense", icon: "transport", color: "#3b82f6" },
  { id: "kat-belanja", name: "Belanja", type: "expense", icon: "belanja", color: "#8b5cf6" },
  { id: "kat-tagihan", name: "Tagihan & Listrik", type: "expense", icon: "tagihan", color: "#eab308" },
  { id: "kat-sehat", name: "Kesehatan", type: "expense", icon: "sehat", color: "#ef4444" },
  { id: "kat-hiburan", name: "Hiburan", type: "expense", icon: "hiburan", color: "#ec4899" },
  { id: "kat-pendidikan", name: "Pendidikan", type: "expense", icon: "edukasi", color: "#6366f1" },
  { id: "kat-lain-keluar", name: "Lainnya (Keluar)", type: "expense", icon: "keluar", color: "#64748b" },
];

export const AKUN_BAWAAN: Akun[] = [
  { id: "akun-tunai", name: "Tunai", type: "cash", saldoAwal: 0 },
];

export function bangunBackup(
  accounts: Akun[],
  categories: Kategori[],
  transactions: Transaksi[],
  budgets: Anggaran[],
  goals: Target[]
): BackupFile {
  return {
    app: "Artas",
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    budgets,
    goals,
  };
}

/** Validasi longgar file impor. Mengembalikan pesan error atau null bila OK. */
export function validasiBackup(data: unknown): string | null {
  if (!data || typeof data !== "object") return "File bukan JSON yang valid.";
  const d = data as Record<string, unknown>;
  if (d.app !== "Artas" && d.app !== "FUNd") return "File ini bukan backup Artas atau FUNd.";
  if (d.version !== 1) return `Versi file (${String(d.version)}) tidak didukung.`;
  for (const k of ["accounts", "categories", "transactions", "budgets", "goals"]) {
    if (!Array.isArray(d[k])) return `File rusak: bagian "${k}" hilang.`;
  }
  return null;
}
