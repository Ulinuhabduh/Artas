import type { TipeAkun } from "./types";

export interface AccountTheme {
  iconBg: string;
  iconType: "bank" | "ewallet" | "cash" | "other";
}

/** Warna ikon dompet berdasarkan nama/tipe. Tetap netral agar daftar dompet ringkas. */
export function getAccountTheme(name: string, type: TipeAkun): AccountTheme {
  const n = (name || "").toLowerCase().trim();

  if (n.includes("dana") || n.includes("ovo") || n.includes("shopee") || n.includes("spay") || n.includes("linkaja")) {
    return { iconBg: "bg-sky-100 text-sky-700", iconType: "ewallet" };
  }
  if (n.includes("gopay") || n.includes("gojek")) {
    return { iconBg: "bg-teal-100 text-teal-700", iconType: "ewallet" };
  }
  if (n.includes("jago")) {
    return { iconBg: "bg-purple-100 text-purple-700", iconType: "bank" };
  }
  if (n.includes("mandiri") || n.includes("seabank")) {
    return { iconBg: "bg-amber-100 text-amber-700", iconType: "bank" };
  }
  if (n.includes("bni")) {
    return { iconBg: "bg-orange-100 text-orange-700", iconType: "bank" };
  }
  if (n.includes("bca") || n.includes("bri") || type === "bank" || n.includes("debit") || n.includes("bank") || n.includes("rekening") || n.includes("atm")) {
    return { iconBg: "bg-blue-100 text-blue-700", iconType: "bank" };
  }
  if (type === "ewallet") {
    return { iconBg: "bg-cyan-100 text-cyan-700", iconType: "ewallet" };
  }
  if (type === "cash" || n.includes("tunai") || n.includes("cash") || n.includes("dompet")) {
    return { iconBg: "bg-emerald-100 text-emerald-700", iconType: "cash" };
  }

  return { iconBg: "bg-slate-100 text-slate-700", iconType: "other" };
}

export interface PresetAkun {
  name: string;
  type: TipeAkun;
  category: string;
}

export const PRESET_DOMPET: PresetAkun[] = [
  { name: "Kartu Debit BCA", type: "bank", category: "Bank & Debit" },
  { name: "Bank Mandiri", type: "bank", category: "Bank & Debit" },
  { name: "Bank BRI", type: "bank", category: "Bank & Debit" },
  { name: "Bank BNI", type: "bank", category: "Bank & Debit" },
  { name: "Bank Jago", type: "bank", category: "Bank & Debit" },
  { name: "SeaBank", type: "bank", category: "Bank & Debit" },
  { name: "DANA", type: "ewallet", category: "E-Wallet" },
  { name: "GoPay", type: "ewallet", category: "E-Wallet" },
  { name: "OVO", type: "ewallet", category: "E-Wallet" },
  { name: "ShopeePay", type: "ewallet", category: "E-Wallet" },
  { name: "LinkAja", type: "ewallet", category: "E-Wallet" },
  { name: "Uang Tunai (Cash)", type: "cash", category: "Tunai" },
  { name: "Kas Darurat", type: "cash", category: "Tunai" },
];
