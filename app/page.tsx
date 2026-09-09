"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFund } from "@/hooks/useFund";
import { Card, JudulHalaman, Kosong, Progress, Tombol } from "@/components/ui";
import { KatIcon, IDownload, IPlus, IChevron, IBar, IPie, IWallet, ICard, ISmartphone, IBanknote, IHandCoins } from "@/components/icons";
import { GrafikBar, GrafikDonat } from "@/components/Charts";
import {
  bulanDariTanggal,
  bulanIni,
  daftarBulanTerakhir,
  formatBulan,
  formatTanggal,
} from "@/lib/format";
import { exportJSON } from "@/lib/backup";
import { usePrivacy } from "@/lib/privacy";
import { getAccountTheme } from "@/lib/accountUtils";
import type { UtangPiutang } from "@/lib/types";

const NAMA_BULAN_PENDEK = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default function Dasbor() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const [bulan, setBulan] = useState(bulanIni());
  const ringkas = fund.ringkasanBulan(bulan);

  const donat = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of fund.transactions) {
      if (t.type !== "expense") continue;
      if (bulanDariTanggal(t.tanggal) !== bulan) continue;
      m.set(t.kategoriId, (m.get(t.kategoriId) ?? 0) + t.jumlah);
    }
    return [...m.entries()]
      .map(([id, nilai]) => {
        const k = fund.petaKategori.get(id);
        return { nama: k?.name ?? "Lainnya", nilai, warna: k?.color ?? "#64748b" };
      })
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 7);
  }, [fund.transactions, fund.petaKategori, bulan]);

  const bar = useMemo(
    () =>
      daftarBulanTerakhir(6).map((b) => {
        const r = fund.ringkasanBulan(b);
        const [, mm] = b.split("-");
        return { bulan: NAMA_BULAN_PENDEK[Number(mm)], masuk: r.masuk, keluar: r.keluar };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fund.transactions]
  );

  const anggaranBulan = useMemo(
    () => fund.budgets.filter((b) => b.bulan === bulan),
    [fund.budgets, bulan]
  );

  const transaksiTerbaru = fund.transactions.slice(0, 5);
  const perluBackup = fund.transactions.length >= 10;

  const kosong = fund.transactions.length === 0;

  const ringkasUtang = useMemo(() => {
    let sisaPiutang = 0;
    let sisaUtang = 0;
    let belumLunas = 0;
    let lewatTempo = 0;
    const todayStr = new Date().toISOString().slice(0, 10);
    const aktif: UtangPiutang[] = [];
    for (const d of fund.debts) {
      const sisa = Math.max(0, d.totalNominal - d.terbayar);
      const lunas = d.status === "lunas" || sisa === 0;
      if (d.tipe === "piutang") sisaPiutang += sisa;
      else sisaUtang += sisa;
      if (!lunas) {
        belumLunas++;
        if (d.tenggat && d.tenggat < todayStr) lewatTempo++;
        aktif.push(d);
      }
    }
    aktif.sort((a, b) => {
      if (!a.tenggat && !b.tenggat) return b.totalNominal - b.terbayar - (a.totalNominal - a.terbayar);
      if (!a.tenggat) return 1;
      if (!b.tenggat) return -1;
      return a.tenggat.localeCompare(b.tenggat);
    });
    return { sisaPiutang, sisaUtang, net: sisaPiutang - sisaUtang, belumLunas, lewatTempo, aktif: aktif.slice(0, 4), totalAktif: aktif.length };
  }, [fund.debts]);

  return (
    <div>
      <JudulHalaman
        judul="Dasbor"
        sub={`Ringkasan keuangan • ${formatBulan(bulan)}`}
        aksi={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              type="month"
              value={bulan}
              aria-label="Pilih bulan"
              onChange={(e) => e.target.value && setBulan(e.target.value)}
              className="min-h-[44px] flex-1 sm:flex-initial rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-base text-slate-100 outline-none transition-all duration-200 hover:border-white/20 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
            />
            <Link href="/transaksi" className="shrink-0">
              <Tombol><IPlus size={18} /> Catat</Tombol>
            </Link>
          </div>
        }
      />

      {kosong ? (
        <Card className="mb-4 sm:mb-6 border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-[#192134] to-teal-950/30 p-5 sm:p-6" indeks={0}>
          <h2 className="font-display text-base sm:text-lg font-bold text-white">Selamat datang di Artas</h2>
          <p className="mt-1.5 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300">
            Semua data tersimpan secara lokal dan privat di peramban ini tanpa server. Mulai catat transaksi pertamamu
            atau impor file cadangan JSON bila sebelumnya pernah mencatat.
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2 sm:gap-2.5">
            <Link href="/transaksi"><Tombol><IPlus size={18} /> Catat transaksi pertama</Tombol></Link>
            <Link href="/pengaturan"><Tombol varian="kedua">Impor cadangan <IChevron size={16} /></Tombol></Link>
          </div>
        </Card>
      ) : null}

      {perluBackup ? (
        <div className="anim-item mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs sm:text-sm backdrop-blur-xl" style={{ ["--i" as string]: 0 }}>
          <p className="font-medium text-amber-200">Kamu sudah memiliki {fund.transactions.length} transaksi. Unduh cadangan JSON agar datamu tetap aman.</p>
          <Tombol kecil varian="kedua" onClick={() => exportJSON()}><IDownload size={16} /> Unduh cadangan</Tombol>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-3">
        <Card indeks={1} className="col-span-2 sm:col-span-1 relative overflow-hidden bg-gradient-to-br from-[#192134] via-[#1a253c] to-[#12233b] border-white/10">
          <div className="absolute right-0 top-0 h-28 w-28 rounded-bl-full bg-blue-500/10 pointer-events-none blur-lg" />
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">Total saldo semua akun</p>
          <p className="tnum mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">{formatUang(fund.totalSaldo)}</p>
          <p className="mt-1 text-xs text-slate-400">{fund.accounts.length} akun terdaftar</p>
        </Card>
        <Card indeks={2} className="col-span-1 relative overflow-hidden">
          <div className="absolute right-0 top-0 h-20 w-20 rounded-bl-full bg-emerald-500/5 pointer-events-none" />
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">Pemasukan bulan ini</p>
          <p className="tnum mt-1 font-display text-base sm:text-2xl lg:text-3xl font-bold tracking-tight text-emerald-400 truncate">{formatUang(ringkas.masuk)}</p>
          <p className="tnum mt-1 text-[11px] sm:text-xs text-slate-400 truncate">Selisih: <span className={ringkas.selisih >= 0 ? "text-emerald-300 font-semibold" : "text-rose-400 font-semibold"}>{formatUang(ringkas.selisih)}</span></p>
        </Card>
        <Card indeks={3} className="col-span-1 relative overflow-hidden">
          <div className="absolute right-0 top-0 h-20 w-20 rounded-bl-full bg-rose-500/5 pointer-events-none" />
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">Pengeluaran bulan ini</p>
          <p className="tnum mt-1 font-display text-base sm:text-2xl lg:text-3xl font-bold tracking-tight text-rose-400 truncate">{formatUang(ringkas.keluar)}</p>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-400 truncate">
            {ringkas.masuk > 0 ? `${Math.round((ringkas.keluar / ringkas.masuk) * 100)}% dari masuk` : "—"}
          </p>
        </Card>
      </div>

      {/* Kartu Dompet & Saldo Tersimpan di Dasbor */}
      <div className="mt-4">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <IWallet size={18} className="text-emerald-400" />
            <h3 className="font-display text-sm sm:text-base font-bold text-white">Dompet & Saldo Tersimpan</h3>
          </div>
          <Link
            href="/dompet"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            Kelola Dompet ({fund.accounts.length}) <IChevron size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {fund.accounts.map((a, i) => {
            const s = fund.saldoPerAkun.get(a.id) ?? 0;
            const theme = getAccountTheme(a.name, a.type);
            return (
              <Link
                key={a.id}
                href="/dompet"
                className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 backdrop-blur-xl bg-gradient-to-br hover:scale-[1.01] hover:shadow-lg ${theme.gradient} ${theme.border}`}
                style={{ ["--i" as string]: i }}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${theme.badgeBg}`}>
                      {theme.chipText}
                    </span>
                    <div className={`p-1 rounded-lg bg-white/5 ${theme.textColor}`}>
                      {theme.iconType === "bank" ? (
                        <ICard size={15} />
                      ) : theme.iconType === "ewallet" ? (
                        <ISmartphone size={15} />
                      ) : theme.iconType === "cash" ? (
                        <IBanknote size={15} />
                      ) : (
                        <IWallet size={15} />
                      )}
                    </div>
                  </div>
                  <p className="font-display text-xs sm:text-sm font-bold text-white mt-2.5 group-hover:text-emerald-300 transition-colors truncate">
                    {a.name}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/[0.08]">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Saldo</p>
                  <p className="tnum font-display text-sm sm:text-base font-bold text-white tracking-tight truncate">
                    {formatUang(s)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Utang & Piutang di Dasbor */}
      <div className="mt-4">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <IHandCoins size={18} className="text-amber-400" />
            <h3 className="font-display text-sm sm:text-base font-bold text-white">Utang & Piutang</h3>
            {ringkasUtang.lewatTempo > 0 ? (
              <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                {ringkasUtang.lewatTempo} lewat tempo
              </span>
            ) : null}
          </div>
          <Link
            href="/utang"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            Kelola ({fund.debts.length}) <IChevron size={14} />
          </Link>
        </div>

        {fund.debts.length === 0 ? (
          <Card indeks={3}>
            <Kosong
              ikon={<IHandCoins size={32} />}
              teks="Belum ada catatan utang atau piutang. Saldo akun sudah otomatis terpotong saat memberi piutang."
              aksi={<Link href="/utang"><Tombol kecil><IPlus size={16} /> Catat utang / piutang</Tombol></Link>}
            />
          </Card>
        ) : (
          <div className="grid gap-2.5 sm:gap-3.5 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
              <Card indeks={3} className="border-emerald-500/20 bg-emerald-500/[0.06]">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-300/80 truncate">Sisa Piutang</p>
                <p className="tnum mt-1 font-display text-base sm:text-2xl font-bold tracking-tight text-emerald-300 truncate">{formatUang(ringkasUtang.sisaPiutang)}</p>
                <p className="mt-1 text-[11px] sm:text-xs text-slate-400 truncate">Hak kita • {ringkasUtang.belumLunas} belum lunas</p>
              </Card>
              <Card indeks={4} className="border-rose-500/20 bg-rose-500/[0.06]">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-rose-300/80 truncate">Sisa Utang</p>
                <p className="tnum mt-1 font-display text-base sm:text-2xl font-bold tracking-tight text-rose-300 truncate">{formatUang(ringkasUtang.sisaUtang)}</p>
                <p className="tnum mt-1 text-[11px] sm:text-xs text-slate-400 truncate">
                  Net: <span className={ringkasUtang.net >= 0 ? "text-emerald-300 font-semibold" : "text-rose-300 font-semibold"}>{formatUang(ringkasUtang.net)}</span>
                </p>
              </Card>
            </div>
            <Card indeks={5}>
              <div className="mb-2 flex min-h-[28px] items-center justify-between">
                <h4 className="text-xs sm:text-sm font-bold text-white">Perlu perhatian</h4>
                <Link href="/utang" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline">
                  Semua <IChevron size={14} />
                </Link>
              </div>
              {ringkasUtang.aktif.length === 0 ? (
                <p className="text-xs text-slate-400">Semua utang & piutang sudah lunas. 🎉</p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {ringkasUtang.aktif.map((d) => {
                    const sisa = Math.max(0, d.totalNominal - d.terbayar);
                    const todayStr = new Date().toISOString().slice(0, 10);
                    const lewat = Boolean(d.tenggat && d.tenggat < todayStr);
                    const akunNama = d.akunId ? fund.petaAkun.get(d.akunId)?.name : null;
                    return (
                      <li key={d.id} className="flex items-center gap-3 py-2">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${d.tipe === "piutang" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
                          <IHandCoins size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-100">
                            {d.pihak}
                            <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${d.tipe === "piutang" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
                              {d.tipe}
                            </span>
                            {lewat ? <span className="ml-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">lewat tempo</span> : null}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            Sisa {formatUang(sisa)}{d.tenggat ? ` • tempo ${formatTanggal(d.tenggat)}` : ""}{akunNama ? ` • ${akunNama}` : ""}
                          </p>
                        </div>
                        <p className={`tnum shrink-0 text-sm font-bold ${d.tipe === "piutang" ? "text-emerald-400" : "text-rose-400"}`}>
                          {formatUang(sisa)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
              {ringkasUtang.totalAktif > ringkasUtang.aktif.length ? (
                <p className="mt-2 text-[11px] text-slate-500">+ {ringkasUtang.totalAktif - ringkasUtang.aktif.length} catatan aktif lainnya</p>
              ) : null}
            </Card>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-2">
        <Card indeks={4}>
          <h3 className="mb-3 font-display text-base font-bold text-white">Pengeluaran per kategori</h3>
          {donat.length ? <GrafikDonat data={donat} /> : <Kosong ikon={<IPie size={32} />} teks="Belum ada pengeluaran di bulan ini." />}
        </Card>
        <Card indeks={5}>
          <h3 className="mb-3 font-display text-base font-bold text-white">Arus kas 6 bulan terakhir</h3>
          <GrafikBar data={bar} />
        </Card>
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-2">
        <Card indeks={6}>
          <div className="mb-3 flex min-h-[44px] items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Anggaran bulan ini</h3>
            <Link href="/anggaran" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline">
              Kelola <IChevron size={14} />
            </Link>
          </div>
          {anggaranBulan.length === 0 ? (
            <Kosong ikon={<IBar size={32} />} teks="Belum ada anggaran. Atur batas belanja per kategori." aksi={<Link href="/anggaran"><Tombol kecil>Buat anggaran</Tombol></Link>} />
          ) : (
            <div className="flex flex-col gap-3.5">
              {anggaranBulan.slice(0, 4).map((a) => {
                const kat = fund.petaKategori.get(a.kategoriId);
                const pakai = fund.transactions
                  .filter((t) => t.type === "expense" && t.kategoriId === a.kategoriId && bulanDariTanggal(t.tanggal) === bulan)
                  .reduce((s, t) => s + t.jumlah, 0);
                const persen = a.batas > 0 ? (pakai / a.batas) * 100 : 0;
                return (
                  <div key={a.id} className="rounded-xl border border-white/[0.04] bg-slate-900/30 p-2.5">
                    <div className="mb-1.5 flex justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
                        <span style={{ color: kat?.color }}><KatIcon name={kat?.icon ?? ""} size={16} /></span> {kat?.name}
                      </span>
                      <span className="tnum font-medium text-slate-400">{formatUang(pakai)} / {formatUang(a.batas)}</span>
                    </div>
                    <Progress persen={persen} label={`Anggaran ${kat?.name}`} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
        <Card indeks={7}>
          <div className="mb-3 flex min-h-[44px] items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Transaksi terbaru</h3>
            <Link href="/transaksi" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline">
              Semua <IChevron size={14} />
            </Link>
          </div>
          {transaksiTerbaru.length === 0 ? (
            <Kosong teks="Belum ada transaksi." />
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {transaksiTerbaru.map((t) => {
                const kat = fund.petaKategori.get(t.kategoriId);
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2.5 transition-colors hover:bg-white/[0.02]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${kat?.color ?? "#64748b"}25`, color: kat?.color ?? "#64748b" }}>
                      <KatIcon name={kat?.icon ?? ""} size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-100">{kat?.name ?? "-"}</p>
                      <p className="truncate text-xs text-slate-400">{formatTanggal(t.tanggal)}{t.catatan ? ` • ${t.catatan}` : ""}</p>
                    </div>
                    <p className={`tnum shrink-0 text-sm font-bold ${t.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                      {t.type === "income" ? "+" : "−"}{formatUang(t.jumlah)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
