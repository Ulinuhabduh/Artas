import type { TipeAkun } from "./types";

export interface AccountTheme {
  gradient: string;
  border: string;
  textColor: string;
  chipText: string;
  badgeBg: string;
  iconType: "bank" | "ewallet" | "cash" | "other";
}

export function getAccountTheme(name: string, type: TipeAkun): AccountTheme {
  const n = (name || "").toLowerCase().trim();

  // E-Wallet spesifik
  if (n.includes("dana")) {
    return {
      gradient: "from-[#0d2d4f]/80 via-[#118eea]/20 to-slate-950/80",
      border: "border-sky-500/30 hover:border-sky-400/50",
      textColor: "text-sky-400",
      chipText: "E-WALLET DANA",
      badgeBg: "bg-sky-500/20 text-sky-300",
      iconType: "ewallet",
    };
  }
  if (n.includes("gopay") || n.includes("gojek")) {
    return {
      gradient: "from-[#033b3e]/80 via-[#00aed6]/20 to-slate-950/80",
      border: "border-teal-500/30 hover:border-teal-400/50",
      textColor: "text-teal-400",
      chipText: "E-WALLET GOPAY",
      badgeBg: "bg-teal-500/20 text-teal-300",
      iconType: "ewallet",
    };
  }
  if (n.includes("ovo")) {
    return {
      gradient: "from-[#35144f]/80 via-[#702082]/20 to-slate-950/80",
      border: "border-purple-500/30 hover:border-purple-400/50",
      textColor: "text-purple-400",
      chipText: "E-WALLET OVO",
      badgeBg: "bg-purple-500/20 text-purple-300",
      iconType: "ewallet",
    };
  }
  if (n.includes("shopee") || n.includes("spay")) {
    return {
      gradient: "from-[#4c160b]/80 via-[#ee4d2d]/20 to-slate-950/80",
      border: "border-orange-500/30 hover:border-orange-400/50",
      textColor: "text-orange-400",
      chipText: "E-WALLET SHOPEEPAY",
      badgeBg: "bg-orange-500/20 text-orange-300",
      iconType: "ewallet",
    };
  }
  if (n.includes("linkaja")) {
    return {
      gradient: "from-[#450a0a]/80 via-[#ed1c24]/20 to-slate-950/80",
      border: "border-rose-500/30 hover:border-rose-400/50",
      textColor: "text-rose-400",
      chipText: "E-WALLET LINKAJA",
      badgeBg: "bg-rose-500/20 text-rose-300",
      iconType: "ewallet",
    };
  }

  // Bank spesifik
  if (n.includes("bca")) {
    return {
      gradient: "from-[#0a2342]/80 via-[#003882]/25 to-slate-950/80",
      border: "border-blue-500/30 hover:border-blue-400/50",
      textColor: "text-blue-400",
      chipText: "KARTU DEBIT BCA",
      badgeBg: "bg-blue-500/20 text-blue-300",
      iconType: "bank",
    };
  }
  if (n.includes("mandiri")) {
    return {
      gradient: "from-[#0f1f38]/80 via-amber-950/25 to-slate-950/80",
      border: "border-amber-500/30 hover:border-amber-400/50",
      textColor: "text-amber-400",
      chipText: "KARTU DEBIT MANDIRI",
      badgeBg: "bg-amber-500/20 text-amber-300",
      iconType: "bank",
    };
  }
  if (n.includes("bri")) {
    return {
      gradient: "from-[#0b2942]/80 via-sky-950/30 to-slate-950/80",
      border: "border-sky-500/30 hover:border-sky-400/50",
      textColor: "text-sky-300",
      chipText: "KARTU DEBIT BRI",
      badgeBg: "bg-sky-500/20 text-sky-300",
      iconType: "bank",
    };
  }
  if (n.includes("bni")) {
    return {
      gradient: "from-[#0c313a]/80 via-orange-950/20 to-slate-950/80",
      border: "border-teal-500/30 hover:border-teal-400/50",
      textColor: "text-teal-300",
      chipText: "KARTU DEBIT BNI",
      badgeBg: "bg-teal-500/20 text-teal-300",
      iconType: "bank",
    };
  }
  if (n.includes("jago")) {
    return {
      gradient: "from-[#2d124d]/80 via-purple-950/30 to-amber-950/20",
      border: "border-purple-500/30 hover:border-purple-400/50",
      textColor: "text-purple-300",
      chipText: "BANK JAGO",
      badgeBg: "bg-purple-500/20 text-purple-300",
      iconType: "bank",
    };
  }
  if (n.includes("seabank")) {
    return {
      gradient: "from-[#421703]/80 via-amber-950/25 to-slate-950/80",
      border: "border-orange-500/30 hover:border-orange-400/50",
      textColor: "text-orange-400",
      chipText: "SEABANK",
      badgeBg: "bg-orange-500/20 text-orange-300",
      iconType: "bank",
    };
  }

  // Generic berdasarkan Tipe
  if (type === "bank" || n.includes("debit") || n.includes("bank") || n.includes("rekening") || n.includes("atm")) {
    return {
      gradient: "from-blue-950/60 via-[#192134] to-indigo-950/70",
      border: "border-blue-500/30 hover:border-blue-400/50",
      textColor: "text-blue-400",
      chipText: "KARTU DEBIT / BANK",
      badgeBg: "bg-blue-500/20 text-blue-300",
      iconType: "bank",
    };
  }
  if (type === "ewallet") {
    return {
      gradient: "from-cyan-950/60 via-[#192134] to-sky-950/70",
      border: "border-cyan-500/30 hover:border-cyan-400/50",
      textColor: "text-cyan-400",
      chipText: "E-WALLET",
      badgeBg: "bg-cyan-500/20 text-cyan-300",
      iconType: "ewallet",
    };
  }
  if (type === "cash" || n.includes("tunai") || n.includes("cash") || n.includes("dompet")) {
    return {
      gradient: "from-emerald-950/60 via-[#192134] to-teal-950/70",
      border: "border-emerald-500/30 hover:border-emerald-400/50",
      textColor: "text-emerald-400",
      chipText: "UANG TUNAI (CASH)",
      badgeBg: "bg-emerald-500/20 text-emerald-300",
      iconType: "cash",
    };
  }

  return {
    gradient: "from-slate-900/70 via-[#192134] to-slate-950/70",
    border: "border-white/10 hover:border-white/20",
    textColor: "text-slate-300",
    chipText: "LAINNYA",
    badgeBg: "bg-slate-800 text-slate-300",
    iconType: "other",
  };
}

export interface PresetAkun {
  name: string;
  type: TipeAkun;
  category: string;
}

export const PRESET_DOMPET: PresetAkun[] = [
  // Bank & Kartu Debit
  { name: "Kartu Debit BCA", type: "bank", category: "Bank & Debit" },
  { name: "Bank Mandiri", type: "bank", category: "Bank & Debit" },
  { name: "Bank BRI", type: "bank", category: "Bank & Debit" },
  { name: "Bank BNI", type: "bank", category: "Bank & Debit" },
  { name: "Bank Jago", type: "bank", category: "Bank & Debit" },
  { name: "SeaBank", type: "bank", category: "Bank & Debit" },

  // E-Wallet
  { name: "DANA", type: "ewallet", category: "E-Wallet" },
  { name: "GoPay", type: "ewallet", category: "E-Wallet" },
  { name: "OVO", type: "ewallet", category: "E-Wallet" },
  { name: "ShopeePay", type: "ewallet", category: "E-Wallet" },
  { name: "LinkAja", type: "ewallet", category: "E-Wallet" },

  // Tunai
  { name: "Uang Tunai (Cash)", type: "cash", category: "Tunai" },
  { name: "Kas Darurat", type: "cash", category: "Tunai" },
];
