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

export type FrekuensiRutin = "harian" | "mingguan" | "bulanan" | "tahunan";

export interface TransaksiBerulang {
  id: string;
  nama: string;
  tipe: TipeTransaksi;
  jumlah: number;
  kategoriId: string;
  akunId: string;
  frekuensi: FrekuensiRutin;
  tanggalJatuhTempo: number; // hari (1-31)
  terakhirDicatat?: string; // YYYY-MM-DD
  aktif: boolean;
  catatan?: string;
  createdAt: number;
}

export type TipeUtangPiutang = "utang" | "piutang";
export type StatusUtangPiutang = "belum_lunas" | "lunas";

export interface RiwayatBayarUtang {
  id: string;
  tanggal: string; // YYYY-MM-DD
  jumlah: number;
  akunId?: string;
  catatan?: string;
  createdAt: number;
}

export interface UtangPiutang {
  id: string;
  tipe: TipeUtangPiutang;
  pihak: string; // Nama orang / instansi (cth: "Budi", "BCA Paylater")
  totalNominal: number;
  terbayar: number;
  tanggalMulai: string; // YYYY-MM-DD
  tenggat?: string; // YYYY-MM-DD
  status: StatusUtangPiutang;
  catatan?: string;
  akunId?: string;
  riwayat: RiwayatBayarUtang[];
  createdAt: number;
}

export interface BackupFile {
  app: "Artas" | "FUNd";
  version: 2;
  exportedAt: string;
  accounts: Akun[];
  categories: Kategori[];
  transactions: Transaksi[];
  budgets: Anggaran[];
  goals: Target[];
  recurring?: TransaksiBerulang[];
  debts?: UtangPiutang[];
}

export const LABEL_AKUN: Record<TipeAkun, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
  lainnya: "Lainnya",
};
