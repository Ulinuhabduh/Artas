export function formatRp(n: number): string {
  const v = Math.round(n || 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v);
}

export function formatTanggal(iso: string): string {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

export function formatBulan(yyyyMM: string): string {
  const [y, m] = yyyyMM.split("-").map(Number);
  if (!y || !m) return yyyyMM;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, 1));
}

export function bulanIni(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
}

export function hariIni(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(
    n.getDate()
  ).padStart(2, "0")}`;
}

/** "2026-09-07" -> "2026-09" */
export function bulanDariTanggal(tgl: string): string {
  return tgl.slice(0, 7);
}

export function parseRp(input: string): number {
  const digits = (input || "").replace(/[^0-9]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/** Memformat string angka atau number menjadi format ribuan dengan titik (cth: "50000" -> "50.000") */
export function formatRibuan(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return "";
  if (typeof input === "number") {
    if (isNaN(input)) return "";
    return new Intl.NumberFormat("id-ID").format(Math.round(input));
  }
  const digits = input.replace(/[^0-9]/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  if (isNaN(num)) return "";
  return new Intl.NumberFormat("id-ID").format(num);
}

export function daftarBulanTerakhir(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(
      `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`
    );
  }
  return out;
}

export function formatWaktu(iso: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
