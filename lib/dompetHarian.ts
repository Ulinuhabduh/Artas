export interface BatasHarian {
  maksimal: number;
  sisaHari: number;
  tanggalBatas: string;
}

const SEHARI_MS = 24 * 60 * 60 * 1000;

function tanggalIsoLokal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Hitung batas pengeluaran harian dari saldo dompet harian.
 * Patokannya tanggal 5 terdekat; jika hari ini tanggal 5, patokannya bulan depan.
 * Sisa hari dihitung termasuk hari ini agar uang cukup sampai tanggal 5.
 */
export function hitungBatasHarian(
  saldo: number,
  sekarang: Date = new Date()
): BatasHarian {
  const hariIni = new Date(
    sekarang.getFullYear(),
    sekarang.getMonth(),
    sekarang.getDate()
  );
  const tanggal5BulanIni = new Date(
    hariIni.getFullYear(),
    hariIni.getMonth(),
    5
  );
  const target =
    tanggal5BulanIni > hariIni
      ? tanggal5BulanIni
      : new Date(hariIni.getFullYear(), hariIni.getMonth() + 1, 5);

  const selisihHari = Math.round(
    (Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
      Date.UTC(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate())) /
      SEHARI_MS
  );
  const sisaHari = Math.max(1, selisihHari + 1);
  const maksimal = saldo > 0 ? Math.floor(saldo / sisaHari) : 0;

  return {
    maksimal,
    sisaHari,
    tanggalBatas: tanggalIsoLokal(target),
  };
}
