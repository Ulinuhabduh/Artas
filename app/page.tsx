"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFund } from "@/hooks/useFund";
import { useDompetHarian } from "@/hooks/useDompetHarian";
import { useBatasHarianHariIni } from "@/hooks/useBatasHarian";
import { Card, JudulHalaman, Progress, Tombol } from "@/components/ui";
import { IAlert, KatIcon, IChevron, IHandCoins, IPlus, ISwap } from "@/components/icons";
import { bulanDariTanggal, bulanIni, formatBulan, formatTanggal } from "@/lib/format";
import { usePrivacy } from "@/lib/privacy";

export default function Dasbor() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const { ids: idDompetHarian } = useDompetHarian();
  const [bulan, setBulan] = useState(bulanIni());
  const ringkas = fund.ringkasanBulan(bulan);

  const dompetHarian = useMemo(
    () => fund.accounts.filter((a) => idDompetHarian.includes(a.id)),
    [fund.accounts, idDompetHarian]
  );

  const saldoHarian = useMemo(
    () =>
      dompetHarian.reduce(
        (total, a) => total + (fund.saldoPerAkun.get(a.id) ?? 0),
        0
      ),
    [dompetHarian, fund.saldoPerAkun]
  );

  const { tanggal: tanggalHarian, batas: batasHarian } = useBatasHarianHariIni();

  const pengeluaranHarian = useMemo(() => {
    if (!idDompetHarian.length) return 0;
    const ids = new Set(idDompetHarian);
    return fund.transactions.reduce(
      (total, t) =>
        t.type === "expense" &&
        t.tanggal === tanggalHarian &&
        ids.has(t.akunId)
          ? total + t.jumlah
          : total,
      0
    );
  }, [fund.transactions, idDompetHarian, tanggalHarian]);

  const melebihiBatas = batasHarian
    ? pengeluaranHarian > batasHarian.maksimal
    : false;

  const anggaranBulan = useMemo(
    () => fund.budgets.filter((b) => b.bulan === bulan),
    [fund.budgets, bulan]
  );

  const transaksiTerbaru = fund.transactions.slice(0, 4);

  const ringkasUtang = useMemo(() => {
    let sisaPiutang = 0;
    let sisaUtang = 0;
    let lewatTempo = 0;
    const todayStr = new Date().toISOString().slice(0, 10);
    for (const d of fund.debts) {
      const sisa = Math.max(0, d.totalNominal - d.terbayar);
      if (d.status === "lunas" || sisa === 0) continue;
      if (d.tipe === "piutang") sisaPiutang += sisa;
      else sisaUtang += sisa;
      if (d.tenggat && d.tenggat < todayStr) lewatTempo++;
    }
    return { sisaPiutang, sisaUtang, lewatTempo };
  }, [fund.debts]);

  return (
    <div>
      <JudulHalaman
        judul="Dasbor"
        sub={formatBulan(bulan)}
        aksi={
          <input
            type="month"
            value={bulan}
            aria-label="Pilih bulan"
            onChange={(e) => e.target.value && setBulan(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 outline-none transition-colors hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:w-auto sm:text-sm"
          />
        }
      />

      {/* Ringkasan utama */}
      <section className="anim-item rounded-2xl border border-slate-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6" style={{ ["--i" as string]: 1 }}>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total saldo</p>
        <p className="tnum mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {formatUang(fund.totalSaldo)}
        </p>
        <p className="mt-1.5 text-sm text-slate-500">
          {fund.accounts.length} dompet •{" "}
          <Link href="/dompet" className="font-semibold text-emerald-700 hover:text-emerald-800">
            lihat dompet
          </Link>
        </p>

        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Uang harian
              </p>
              <p className={`tnum mt-0.5 font-display text-xl font-bold tracking-tight ${saldoHarian < 0 ? "text-rose-700" : "text-emerald-900"}`}>
                {formatUang(saldoHarian)}
              </p>
            </div>
            <Link
              href="/dompet"
              className="shrink-0 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Atur
            </Link>
          </div>
          {dompetHarian.length > 0 ? (
            <>
              <p className="tnum mt-1 text-[11px] font-medium leading-relaxed text-emerald-800/90">
                {dompetHarian
                  .map(
                    (a) =>
                      `${a.name} ${formatUang(fund.saldoPerAkun.get(a.id) ?? 0)}`
                  )
                  .join(" · ")}
              </p>
              {batasHarian ? (
                <>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1 border-t border-emerald-200/70 pt-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        Maksimal keluar hari ini
                      </p>
                      <p
                        className={`tnum mt-0.5 font-display text-xl font-bold tracking-tight ${
                          batasHarian.saldoDasar < 0
                            ? "text-rose-700"
                            : "text-emerald-900"
                        }`}
                      >
                        {formatUang(batasHarian.maksimal)}
                      </p>
                    </div>
                    <p className="tnum shrink-0 text-right text-[10px] font-medium leading-relaxed text-emerald-800/75">
                      {formatUang(batasHarian.saldoDasar)} ÷ {batasHarian.sisaHari} hari
                      <br />
                      sampai {formatTanggal(batasHarian.tanggalBatas)}
                    </p>
                  </div>
                  <p
                    className={`tnum mt-2 text-[11px] font-medium ${
                      melebihiBatas ? "text-rose-700" : "text-emerald-800/80"
                    }`}
                  >
                    Terpakai hari ini{" "}
                    <span className="font-bold">
                      {formatUang(pengeluaranHarian)}
                    </span>
                  </p>
                  {melebihiBatas ? (
                    <div
                      role="alert"
                      className="mt-2 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-semibold leading-relaxed text-rose-700"
                    >
                      <IAlert size={14} className="mt-0.5 shrink-0" />
                      <span>
                        Pengeluaran harian sudah melebihi batas maksimal hari ini
                        (lebih{" "}
                        <span className="tnum">
                          {formatUang(
                            pengeluaranHarian - batasHarian.maksimal
                          )}
                        </span>
                        ).
                      </span>
                    </div>
                  ) : null}
                </>
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-800/80">
              Belum ada dompet harian. Centang dompet di halaman Dompet.
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Masuk</p>
            <p className="tnum mt-0.5 truncate text-sm font-bold text-emerald-700 sm:text-base">{formatUang(ringkas.masuk)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Keluar</p>
            <p className="tnum mt-0.5 truncate text-sm font-bold text-rose-600 sm:text-base">{formatUang(ringkas.keluar)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Selisih</p>
            <p className={`tnum mt-0.5 truncate text-sm font-bold sm:text-base ${ringkas.selisih >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
              {formatUang(ringkas.selisih)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/transaksi#baru">
            <Tombol><IPlus size={18} /> Catat transaksi</Tombol>
          </Link>
          <Link href="/dompet">
            <Tombol varian="kedua"><ISwap size={17} /> Transfer</Tombol>
          </Link>
        </div>
      </section>

      {/* Anggaran & transaksi */}
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
        <Card indeks={2}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Anggaran bulan ini</h2>
            <Link href="/anggaran" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800">
              Kelola <IChevron size={14} />
            </Link>
          </div>
          {anggaranBulan.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada anggaran bulan ini.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {anggaranBulan.slice(0, 4).map((a) => {
                const kat = fund.petaKategori.get(a.kategoriId);
                const pakai = fund.transactions
                  .filter((t) => t.type === "expense" && t.kategoriId === a.kategoriId && bulanDariTanggal(t.tanggal) === bulan)
                  .reduce((s, t) => s + t.jumlah, 0);
                const persen = a.batas > 0 ? (pakai / a.batas) * 100 : 0;
                return (
                  <div key={a.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-slate-700">
                        <span style={{ color: kat?.color }} className="shrink-0"><KatIcon name={kat?.icon ?? ""} size={16} /></span>
                        <span className="truncate">{kat?.name}</span>
                      </span>
                      <span className="tnum shrink-0 text-slate-500">{formatUang(pakai)} / {formatUang(a.batas)}</span>
                    </div>
                    <Progress persen={persen} label={`Anggaran ${kat?.name}`} />
                  </div>
                );
              })}
              {anggaranBulan.length > 4 ? (
                <Link href="/anggaran" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">
                  + {anggaranBulan.length - 4} anggaran lainnya
                </Link>
              ) : null}
            </div>
          )}
        </Card>

        <Card indeks={3}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Transaksi terbaru</h2>
            <Link href="/transaksi" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800">
              Lihat semua <IChevron size={14} />
            </Link>
          </div>
          {transaksiTerbaru.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada transaksi.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transaksiTerbaru.map((t) => {
                const kat = fund.petaKategori.get(t.kategoriId);
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: `${kat?.color ?? "#64748b"}14`, color: kat?.color ?? "#64748b" }}
                    >
                      <KatIcon name={kat?.icon ?? ""} size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{kat?.name ?? "-"}</p>
                      <p className="truncate text-xs text-slate-500">
                        {formatTanggal(t.tanggal)}{t.catatan ? ` • ${t.catatan}` : ""}
                      </p>
                    </div>
                    <p className={`tnum shrink-0 text-sm font-bold ${t.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                      {t.type === "income" ? "+" : "−"}{formatUang(t.jumlah)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {fund.debts.length > 0 ? (
        <div className="anim-item mt-4 flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between" style={{ ["--i" as string]: 4 }}>
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-amber-700 ring-1 ring-amber-100">
              <IHandCoins size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                Utang & piutang
                {ringkasUtang.lewatTempo > 0 ? (
                  <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                    {ringkasUtang.lewatTempo} lewat tempo
                  </span>
                ) : null}
              </p>
              <p className="tnum mt-0.5 text-xs text-slate-600">
                Piutang {formatUang(ringkasUtang.sisaPiutang)} • Utang {formatUang(ringkasUtang.sisaUtang)}
              </p>
            </div>
          </div>
          <Link href="/utang" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-900">
            Kelola <IChevron size={14} />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
