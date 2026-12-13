"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, JudulHalaman, Kosong, Tombol } from "@/components/ui";
import { IDownload } from "@/components/icons";
import { GrafikBar, GrafikDonat } from "@/components/Charts";
import { bulanDariTanggal, bulanIni, daftarBulanTerakhir, formatBulan } from "@/lib/format";
import { exportCSVRingkasan, exportCSVTransaksi } from "@/lib/backup";
import { usePrivacy } from "@/lib/privacy";

const PENDEK = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default function LaporanPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const [bulan, setBulan] = useState(bulanIni());

  const ringkas = fund.ringkasanBulan(bulan);

  const perKategori = useMemo(() => {
    const m = new Map<string, { nama: string; warna: string; masuk: number; keluar: number }>();
    for (const t of fund.transactions) {
      if (bulanDariTanggal(t.tanggal) !== bulan) continue;
      const k = fund.petaKategori.get(t.kategoriId);
      const cur = m.get(t.kategoriId) ?? { nama: k?.name ?? "Lainnya", warna: k?.color ?? "#64748b", masuk: 0, keluar: 0 };
      if (t.type === "income") cur.masuk += t.jumlah;
      else cur.keluar += t.jumlah;
      m.set(t.kategoriId, cur);
    }
    return [...m.values()].sort((a, b) => b.keluar + b.masuk - (a.keluar + a.masuk));
  }, [fund.transactions, fund.petaKategori, bulan]);

  const donat = perKategori.filter((d) => d.keluar > 0).map((d) => ({ nama: d.nama, nilai: d.keluar, warna: d.warna }));

  const bar = useMemo(
    () =>
      daftarBulanTerakhir(6).map((b) => {
        const r = fund.ringkasanBulan(b);
        return { bulan: PENDEK[Number(b.split("-")[1])], masuk: r.masuk, keluar: r.keluar };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fund.transactions]
  );

  const topKeluar = [...perKategori].sort((a, b) => b.keluar - a.keluar).slice(0, 5);

  return (
    <div>
      <JudulHalaman
        judul="Laporan"
        sub={`Analisis keuangan • ${formatBulan(bulan)}`}
        aksi={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <input
              type="month"
              value={bulan}
              aria-label="Pilih bulan"
              onChange={(e) => e.target.value && setBulan(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 outline-none transition-colors hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:w-auto sm:text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <Tombol varian="kedua" kecil onClick={() => exportCSVTransaksi(bulan)}>
                <IDownload size={15} /> CSV bulan
              </Tombol>
              <Tombol varian="kedua" kecil onClick={() => exportCSVRingkasan()}>
                <IDownload size={15} /> CSV semua
              </Tombol>
            </div>
          </div>
        }
      />

      <Card indeks={0}>
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Pemasukan</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-emerald-700 sm:text-2xl">{formatUang(ringkas.masuk)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Pengeluaran</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-rose-600 sm:text-2xl">{formatUang(ringkas.keluar)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Selisih</p>
            <p className={`tnum mt-1 truncate font-display text-base font-bold sm:text-2xl ${ringkas.selisih >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
              {formatUang(ringkas.selisih)}
            </p>
            <p className="tnum mt-0.5 text-[10px] text-slate-500 sm:text-xs">
              {ringkas.masuk > 0 ? `${Math.round((ringkas.selisih / ringkas.masuk) * 100)}% dari pemasukan` : "—"}
            </p>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card indeks={1}>
          <h2 className="mb-3 font-display text-base font-bold text-slate-900">Komposisi pengeluaran</h2>
          {donat.length ? <GrafikDonat data={donat} /> : <Kosong teks="Belum ada pengeluaran bulan ini." />}
        </Card>
        <Card indeks={2}>
          <h2 className="mb-3 font-display text-base font-bold text-slate-900">Tren arus kas 6 bulan</h2>
          <GrafikBar data={bar} />
        </Card>
      </div>

      <Card className="mt-4" indeks={3}>
        <h2 className="mb-3 font-display text-base font-bold text-slate-900">Rincian per kategori</h2>
        {perKategori.length === 0 ? (
          <Kosong teks="Belum ada transaksi di bulan ini." />
        ) : (
          <>
            <div className="grid divide-y divide-slate-100 sm:hidden">
              {perKategori.map((d) => {
                const bersih = d.masuk - d.keluar;
                return (
                  <div key={d.nama} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.warna }} />
                        <span className="truncate">{d.nama}</span>
                      </span>
                      <span className={`tnum shrink-0 text-xs font-bold ${bersih >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                        {formatUang(bersih)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between pl-4.5 text-[11px] text-slate-500">
                      <span className="tnum">Masuk: <b className="font-semibold text-emerald-700">{d.masuk ? formatUang(d.masuk) : "—"}</b></span>
                      <span className="tnum">Keluar: <b className="font-semibold text-rose-600">{d.keluar ? formatUang(d.keluar) : "—"}</b></span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-3 font-semibold">Kategori</th>
                    <th className="pb-3 pr-3 text-right font-semibold">Pemasukan</th>
                    <th className="pb-3 pr-3 text-right font-semibold">Pengeluaran</th>
                    <th className="pb-3 text-right font-semibold">Selisih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {perKategori.map((d) => {
                    const bersih = d.masuk - d.keluar;
                    return (
                      <tr key={d.nama} className="transition-colors hover:bg-slate-50">
                        <td className="flex items-center gap-2 py-3 pr-3 font-semibold text-slate-800">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.warna }} />
                          {d.nama}
                        </td>
                        <td className="tnum py-3 pr-3 text-right font-medium text-emerald-700">{d.masuk ? formatUang(d.masuk) : "—"}</td>
                        <td className="tnum py-3 pr-3 text-right font-medium text-rose-600">{d.keluar ? formatUang(d.keluar) : "—"}</td>
                        <td className={`tnum py-3 text-right font-bold ${bersih >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                          {formatUang(bersih)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {topKeluar.length > 0 ? (
        <Card className="mt-4 !border-emerald-100 !bg-emerald-50/60" indeks={4}>
          <h2 className="font-display text-base font-bold text-slate-900">Ringkasan bulan ini</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Pengeluaran terbesar ada di kategori <b className="font-semibold text-slate-900">{topKeluar[0].nama}</b> ({formatUang(topKeluar[0].keluar)}).
            {ringkas.masuk > 0 && ringkas.selisih < 0
              ? " Pengeluaranmu lebih besar dari pemasukan. Evaluasi kategori terbesar bulan ini."
              : ringkas.masuk > 0 && ringkas.selisih / ringkas.masuk < 0.1
                ? " Sisihkan tabungan di awal bulan agar lebih konsisten."
                : " Arus kasmu positif. Pertahankan kebiasaan baik ini."}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
