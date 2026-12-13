"use client";

import Link from "next/link";
import { useFund } from "@/hooks/useFund";
import { Card, JudulHalaman } from "@/components/ui";
import {
  IBar,
  IChevron,
  IHandCoins,
  IGear,
  IPie,
  IShield,
  ITarget,
} from "@/components/icons";
import { bulanIni, formatBulan } from "@/lib/format";

export default function LainnyaPage() {
  const fund = useFund();
  const bulan = bulanIni();
  const anggaranBulanIni = fund.budgets.filter((b) => b.bulan === bulan).length;
  const utangAktif = fund.debts.filter((d) => d.status === "belum_lunas").length;

  return (
    <div>
      <JudulHalaman judul="Lainnya" sub="Rencana, analisis, dan pengaturan aplikasi" />

      <section>
        <h2 className="mb-3 font-display text-base font-bold text-slate-900">Rencana keuangan</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MenuCard
            href="/anggaran"
            Ikon={IPie}
            judul="Anggaran"
            deskripsi="Atur batas belanja per kategori."
            meta={`${anggaranBulanIni} kategori • ${formatBulan(bulan)}`}
          />
          <MenuCard
            href="/target"
            Ikon={ITarget}
            judul="Target tabungan"
            deskripsi="Pantau progres dana darurat atau impianmu."
            meta={`${fund.goals.length} target`}
          />
          <MenuCard
            href="/utang"
            Ikon={IHandCoins}
            judul="Utang & piutang"
            deskripsi="Catat pinjaman, cicilan, dan pembayaran."
            meta={`${utangAktif} belum lunas`}
          />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-base font-bold text-slate-900">Analisis & data</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <MenuCard
            href="/laporan"
            Ikon={IBar}
            judul="Laporan"
            deskripsi="Lihat tren, komposisi, dan rincian pengeluaran."
            meta="Grafik & CSV"
          />
          <MenuCard
            href="/pengaturan"
            Ikon={IGear}
            judul="Pengaturan"
            deskripsi="Cadangan, impor, kategori, dan sinkronisasi."
            meta={`${fund.transactions.length} transaksi tersimpan`}
          />
        </div>
      </section>

      <Card className="mt-6 flex items-start gap-3 !border-emerald-100 !bg-emerald-50/60">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 ring-1 ring-emerald-100">
          <IShield size={18} />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-800">Data milikmu, di perangkatmu</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            Artas berjalan tanpa server. Unduh cadangan JSON secara berkala agar data tetap aman.
          </p>
        </div>
      </Card>
    </div>
  );
}

function MenuCard({
  href,
  Ikon,
  judul,
  deskripsi,
  meta,
}: {
  href: string;
  Ikon: (p: { size?: number }) => React.JSX.Element;
  judul: string;
  deskripsi: string;
  meta?: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[var(--shadow-card)] transition-colors hover:border-emerald-200 hover:bg-emerald-50/30"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
        <Ikon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="block text-sm font-semibold text-slate-900">{judul}</span>
          <IChevron size={16} className="shrink-0 text-slate-300 transition-colors group-hover:text-emerald-700" />
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{deskripsi}</span>
        {meta ? <span className="mt-2 block text-[11px] font-medium text-slate-500">{meta}</span> : null}
      </span>
    </Link>
  );
}
