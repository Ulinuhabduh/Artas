"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, Input, JudulHalaman, Kosong, Progress, Select, Tombol, TombolIkon } from "@/components/ui";
import { KatIcon, ITrash, IBar } from "@/components/icons";
import { bulanDariTanggal, bulanIni, formatBulan, formatRp, parseRp } from "@/lib/format";

export default function AnggaranPage() {
  const fund = useFund();
  const [bulan, setBulan] = useState(bulanIni());
  const [kategoriId, setKategoriId] = useState("");
  const [batasStr, setBatasStr] = useState("");
  const [galat, setGalat] = useState("");

  const daftar = useMemo(() => {
    const katPengeluaran = fund.categories.filter((k) => k.type === "expense");
    return katPengeluaran.map((k) => {
      const ang = fund.budgets.find((b) => b.kategoriId === k.id && b.bulan === bulan);
      const pakai = fund.transactions
        .filter((t) => t.type === "expense" && t.kategoriId === k.id && bulanDariTanggal(t.tanggal) === bulan)
        .reduce((s, t) => s + t.jumlah, 0);
      return { kat: k, ang, pakai };
    });
  }, [fund.categories, fund.budgets, fund.transactions, bulan]);

  const totalBatas = daftar.reduce((s, d) => s + (d.ang?.batas ?? 0), 0);
  const totalPakai = daftar.reduce((s, d) => s + d.pakai, 0);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const batas = parseRp(batasStr);
    if (!kategoriId) { setGalat("Pilih kategori dulu."); return; }
    if (!batas || batas <= 0) { setGalat("Batas harus lebih dari Rp0."); return; }
    await fund.simpanAnggaran(kategoriId, bulan, batas);
    setKategoriId("");
    setBatasStr("");
  }

  return (
    <div>
      <JudulHalaman
        judul="Anggaran"
        sub={`Batas belanja per kategori • ${formatBulan(bulan)}`}
        aksi={
          <input
            type="month"
            value={bulan}
            aria-label="Pilih bulan"
            onChange={(e) => e.target.value && setBulan(e.target.value)}
            className="min-h-[44px] rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-sm text-slate-100 outline-none transition-all duration-200 hover:border-white/20 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-3">
        <Card indeks={0}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total anggaran</p>
          <p className="tnum mt-1 font-display text-2xl font-bold tracking-tight text-white">{formatRp(totalBatas)}</p>
        </Card>
        <Card indeks={1}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Terpakai</p>
          <p className="tnum mt-1 font-display text-2xl font-bold tracking-tight text-rose-400">{formatRp(totalPakai)}</p>
        </Card>
        <Card indeks={2}>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sisa anggaran</p>
          <p className={`tnum mt-1 font-display text-2xl font-bold tracking-tight ${totalBatas - totalPakai >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            {formatRp(totalBatas - totalPakai)}
          </p>
        </Card>
      </div>

      <Card className="mt-4" indeks={3}>
        <h3 className="mb-3.5 font-display text-base font-bold text-white">Atur / ubah anggaran</h3>
        <form onSubmit={simpan} className="grid gap-3 sm:grid-cols-4" noValidate>
          <Field label="Kategori pengeluaran">
            <Select value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
              <option value="">— pilih kategori —</option>
              {fund.categories.filter((k) => k.type === "expense").map((k) => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Bulan">
            <Input type="month" value={bulan} onChange={(e) => e.target.value && setBulan(e.target.value)} />
          </Field>
          <Field label="Batas belanja (Rp)" error={galat}>
            <Input inputMode="numeric" placeholder="cth 1000000" value={batasStr} onChange={(e) => setBatasStr(e.target.value)} />
          </Field>
          <div className="flex items-end">
            <Tombol type="submit" penuh>Simpan Anggaran</Tombol>
          </div>
        </form>
      </Card>

      <div className="mt-4 grid gap-3.5">
        {daftar.every((d) => !d.ang) ? (
          <Kosong ikon={<IBar size={32} />} teks={`Belum ada batas anggaran untuk ${formatBulan(bulan)}. Tambahkan lewat formulir di atas.`} />
        ) : (
          daftar.filter((d) => d.ang).map(({ kat, ang, pakai }, i) => {
            const persen = ang && ang.batas > 0 ? (pakai / ang.batas) * 100 : 0;
            const status = persen >= 100 ? "Melebihi anggaran!" : persen >= 80 ? "Mendekati batas (>80%)" : `${Math.round(persen)}% terpakai`;
            return (
              <Card key={kat.id} indeks={i}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2.5 text-sm font-bold text-white">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `${kat.color}25`, color: kat.color }}>
                      <KatIcon name={kat.icon} size={18} />
                    </span>
                    <span>{kat.name}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="tnum text-xs font-semibold text-slate-400">{formatRp(pakai)} / {formatRp(ang?.batas ?? 0)}</p>
                    <TombolIkon label={`Hapus anggaran ${kat.name}`} varian="bahaya" onClick={() => ang && fund.hapusAnggaran(ang.id)}><ITrash size={18} /></TombolIkon>
                  </div>
                </div>
                <div className="mt-2.5">
                  <Progress persen={persen} label={`Anggaran ${kat.name}`} />
                </div>
                <p className={`tnum mt-2 text-xs font-semibold ${persen >= 100 ? "text-rose-400" : persen >= 80 ? "text-amber-400" : "text-emerald-400"}`}>
                  {status}
                </p>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
