"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, JudulHalaman, Kosong, Tombol } from "@/components/ui";
import { IDownload, IBar } from "@/components/icons";
import { GrafikBar, GrafikDonat } from "@/components/Charts";
import { bulanDariTanggal, bulanIni, daftarBulanTerakhir, formatBulan, formatRp } from "@/lib/format";
import { exportCSVRingkasan, exportCSVTransaksi } from "@/lib/backup";

const PENDEK = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default function LaporanPage() {
  const fund = useFund();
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
        judul="Laporan Keuangan"
        sub={`Rincian per kategori • ${formatBulan(bulan)} dan tren 6 bulan`}
        aksi={
          <>
            <input
              type="month"
              value={bulan}
              aria-label="Pilih bulan"
              onChange={(e) => e.target.value && setBulan(e.target.value)}
              className="min-h-[44px] rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-sm text-slate-100 outline-none transition-all duration-200 hover:border-white/20 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <Tombol varian="kedua" kecil onClick={() => exportCSVTransaksi(bulan)}><IDownload size={16} /> CSV Bulan Ini</Tombol>
            <Tombol varian="kedua" kecil onClick={() => exportCSVRingkasan()}><IDownload size={16} /> CSV Ringkasan</Tombol>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-3">
        <Card indeks={0}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pemasukan</p>
          <p className="tnum mt-1.5 font-display text-2xl font-bold tracking-tight text-emerald-400 sm:text-3xl">{formatRp(ringkas.masuk)}</p>
        </Card>
        <Card indeks={1}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pengeluaran</p>
          <p className="tnum mt-1.5 font-display text-2xl font-bold tracking-tight text-rose-400 sm:text-3xl">{formatRp(ringkas.keluar)}</p>
        </Card>
        <Card indeks={2}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Selisih (bersih)</p>
          <p className={`tnum mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl ${ringkas.selisih >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            {formatRp(ringkas.selisih)}
          </p>
          <p className="tnum mt-1 text-xs text-slate-400 font-medium">
            Tingkat tabungan: <span className="font-bold text-slate-200">{ringkas.masuk > 0 ? `${Math.round((ringkas.selisih / ringkas.masuk) * 100)}%` : "—"}</span>
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-2">
        <Card indeks={3}>
          <h3 className="mb-3 font-display text-base font-bold text-white">Komposisi pengeluaran</h3>
          {donat.length ? <GrafikDonat data={donat} /> : <Kosong teks="Belum ada pengeluaran bulan ini." />}
        </Card>
        <Card indeks={4}>
          <h3 className="mb-3 font-display text-base font-bold text-white">Tren arus kas 6 bulan</h3>
          <GrafikBar data={bar} />
        </Card>
      </div>

      <Card className="mt-4" indeks={5}>
        <h3 className="mb-3.5 font-display text-base font-bold text-white">Rincian per kategori — {formatBulan(bulan)}</h3>
        {perKategori.length === 0 ? (
          <Kosong ikon={<IBar size={32} />} teks="Belum ada transaksi di bulan ini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-left text-xs uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-3 font-semibold">Kategori</th>
                  <th className="pb-3 pr-3 text-right font-semibold">Pemasukan</th>
                  <th className="pb-3 pr-3 text-right font-semibold">Pengeluaran</th>
                  <th className="pb-3 text-right font-semibold">Selisih Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {perKategori.map((d) => {
                  const bersih = d.masuk - d.keluar;
                  return (
                    <tr key={d.nama} className="transition-colors hover:bg-white/[0.02]">
                      <td className="py-3 pr-3 font-semibold text-slate-100 flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.warna }} />
                        {d.nama}
                      </td>
                      <td className="tnum py-3 pr-3 text-right font-medium text-emerald-400">{d.masuk ? formatRp(d.masuk) : "—"}</td>
                      <td className="tnum py-3 pr-3 text-right font-medium text-rose-400">{d.keluar ? formatRp(d.keluar) : "—"}</td>
                      <td className={`tnum py-3 text-right font-bold ${bersih >= 0 ? "text-emerald-300" : "text-rose-400"}`}>
                        {formatRp(bersih)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {topKeluar.length > 0 ? (
        <Card className="mt-4 border-emerald-500/25 bg-gradient-to-br from-[#192134] to-emerald-950/20" indeks={6}>
          <h3 className="mb-2 font-display text-base font-bold text-white">Wawasan Cepat Keuangan</h3>
          <p className="text-sm leading-relaxed text-slate-300">
            Pengeluaran terbesar di bulan ini berada pada kategori <b className="text-white font-bold">{topKeluar[0].nama}</b> ({formatRp(topKeluar[0].keluar)}).
            {ringkas.masuk > 0 && ringkas.selisih < 0
              ? " Peringatan arus kas: bulan ini pengeluaranmu lebih besar dari pemasukan. Evaluasi kategori terbesar dan sesuaikan batas anggaranmu."
              : ringkas.masuk > 0 && ringkas.selisih / ringkas.masuk < 0.1
                ? " Tingkat tabunganmu di bawah 10%. Pertimbangkan untuk menyisihkan target tabungan di awal bulan."
                : " Arus kasmu dalam kondisi sehat dengan sisa saldo positif. Pertahankan kebiasaan baik ini!"}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
