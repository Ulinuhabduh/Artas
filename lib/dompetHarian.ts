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

/** Tanggal gajian: tanggal 5, atau Senin berikutnya jika jatuh Sabtu/Minggu. */
function tanggalGajian(tahun: number, bulan: number): Date {
  const tanggal = new Date(tahun, bulan, 5);
  const hari = tanggal.getDay();
  if (hari === 6) tanggal.setDate(7); // Sabtu -> Senin tanggal 7
  else if (hari === 0) tanggal.setDate(6); // Minggu -> Senin tanggal 6
  return tanggal;
}

/**
 * Hitung batas pengeluaran harian dari saldo dompet harian.
 * Patokannya tanggal gajian terdekat (tanggal 5, diundur ke Senin jika akhir pekan);
 * jika hari ini sudah tanggal gajian, patokannya bulan depan.
 * Sisa hari dihitung termasuk hari ini agar uang cukup sampai tanggal gajian.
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
  const gajianBulanIni = tanggalGajian(
    hariIni.getFullYear(),
    hariIni.getMonth()
  );
  const target =
    gajianBulanIni > hariIni
      ? gajianBulanIni
      : tanggalGajian(hariIni.getFullYear(), hariIni.getMonth() + 1);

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
