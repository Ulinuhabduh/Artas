export type TipeTransaksi = "income" | "expense";
export type TipeAkun = "cash" | "bank" | "ewallet" | "lainnya";

export interface Akun {
  id: string;
  name: string;
  type: TipeAkun;
  saldoAwal: number;
}

export interface Kategori {
  id: string;
  name: string;
  type: TipeTransaksi;
  icon: string;
  color: string;
}

export interface Transaksi {
  id: string;
  tanggal: string; // YYYY-MM-DD
  type: TipeTransaksi;
  jumlah: number; // rupiah, bilangan bulat
  kategoriId: string;
  akunId: string;
  catatan: string;
  createdAt: number;
}

export interface Anggaran {
  id: string;
  kategoriId: string;
  bulan: string; // YYYY-MM
  batas: number;
}

export interface Target {
  id: string;
  nama: string;
  target: number;
  terkumpul: number;
  tenggat?: string; // YYYY-MM-DD
  catatan?: string;
}

export interface BackupFile {
  app: "Artas" | "FUNd";
  version: 1;
  exportedAt: string;
  accounts: Akun[];
  categories: Kategori[];
  transactions: Transaksi[];
  budgets: Anggaran[];
  goals: Target[];
}

export const LABEL_AKUN: Record<TipeAkun, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
  lainnya: "Lainnya",
};
