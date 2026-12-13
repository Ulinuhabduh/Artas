"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, InputRupiah, JudulHalaman, Kosong, Progress, Select, Tombol, TombolIkon } from "@/components/ui";
import { KatIcon, IBar, IPencil, IPlus, ITrash } from "@/components/icons";
import { bulanDariTanggal, bulanIni, formatBulan, formatRibuan, parseRp } from "@/lib/format";
import { usePrivacy } from "@/lib/privacy";

export default function AnggaranPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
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
  const totalPakai = daftar.reduce((s, d) => s + (d.ang ? d.pakai : 0), 0);
  const sisa = totalBatas - totalPakai;
  const belumDiatur = daftar.filter((d) => !d.ang);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const batas = parseRp(batasStr);
    if (!kategoriId) {
      setGalat("Pilih kategori dulu.");
      return;
    }
    if (!batas || batas <= 0) {
      setGalat("Batas harus lebih dari Rp0.");
      return;
    }
    await fund.simpanAnggaran(kategoriId, bulan, batas);
    setKategoriId("");
    setBatasStr("");
  }

  function pilihUntukDiatur(katId: string, batas?: number) {
    setKategoriId(katId);
    setBatasStr(batas ? formatRibuan(batas) : "");
    setGalat("");
    document.getElementById("batas-anggaran")?.focus();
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
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 outline-none transition-colors hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:w-auto sm:text-sm"
          />
        }
      />

      <Card className="mb-4" indeks={0}>
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total anggaran</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-slate-900 sm:text-2xl">{formatUang(totalBatas)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Terpakai</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-rose-600 sm:text-2xl">{formatUang(totalPakai)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sisa</p>
            <p className={`tnum mt-1 truncate font-display text-base font-bold sm:text-2xl ${sisa >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
              {formatUang(sisa)}
            </p>
          </div>
        </div>
        {totalBatas > 0 ? (
          <div className="mt-4">
            <Progress persen={(totalPakai / totalBatas) * 100} label="Pemakaian seluruh anggaran" />
          </div>
        ) : null}
      </Card>

      <Card className="mb-5" indeks={1}>
        <h2 className="mb-3 font-display text-base font-bold text-slate-900">
          {kategoriId ? "Atur anggaran kategori" : "Tambah anggaran"}
        </h2>
        <form onSubmit={simpan} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" noValidate>
          <Field label="Kategori pengeluaran">
            <Select value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
              <option value="">Pilih kategori</option>
              {fund.categories.filter((k) => k.type === "expense").map((k) => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Batas per bulan (Rp)" error={galat}>
            <InputRupiah
              id="batas-anggaran"
              placeholder="0"
              value={batasStr}
              onChange={(e) => setBatasStr(e.target.value)}
            />
          </Field>
          <div className="flex items-end">
            <Tombol type="submit" penuh>Simpan</Tombol>
          </div>
        </form>

        {belumDiatur.length > 0 ? (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">Belum dianggarkan bulan ini:</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {belumDiatur.map(({ kat }) => (
                <button
                  key={kat.id}
                  type="button"
                  onClick={() => pilihUntukDiatur(kat.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  <IPlus size={13} /> {kat.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <div className="grid gap-3.5">
        {daftar.every((d) => !d.ang) ? (
          <Kosong
            ikon={<IBar size={30} />}
            teks={`Belum ada anggaran untuk ${formatBulan(bulan)}. Tambahkan lewat formulir di atas.`}
          />
        ) : (
          daftar.filter((d) => d.ang).map(({ kat, ang, pakai }, i) => {
            const batas = ang?.batas ?? 0;
            const persen = batas > 0 ? (pakai / batas) * 100 : 0;
            const lewat = persen >= 100;
            const hampir = persen >= 80;
            return (
              <Card key={kat.id} indeks={i}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex min-w-0 items-center gap-2.5 text-sm font-semibold text-slate-800">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${kat.color}14`, color: kat.color }}>
                      <KatIcon name={kat.icon} size={18} />
                    </span>
                    <span className="truncate">{kat.name}</span>
                  </p>
                  <div className="flex items-center gap-1.5">
                    <p className="tnum text-xs font-medium text-slate-500">{formatUang(pakai)} / {formatUang(batas)}</p>
                    <TombolIkon label={`Ubah anggaran ${kat.name}`} varian="sukses" onClick={() => pilihUntukDiatur(kat.id, batas)}>
                      <IPencil size={17} />
                    </TombolIkon>
                    <TombolIkon label={`Hapus anggaran ${kat.name}`} varian="bahaya" onClick={() => ang && fund.hapusAnggaran(ang.id)}>
                      <ITrash size={17} />
                    </TombolIkon>
                  </div>
                </div>
                <div className="mt-2.5">
                  <Progress persen={persen} label={`Anggaran ${kat.name}`} />
                </div>
                <p className={`tnum mt-2 text-xs font-semibold ${lewat ? "text-rose-600" : hampir ? "text-amber-700" : "text-emerald-700"}`}>
                  {lewat
                    ? `Melebihi anggaran ${formatUang(pakai - batas)}`
                    : hampir
                      ? `Hampir habis • sisa ${formatUang(batas - pakai)}`
                      : `Sisa ${formatUang(batas - pakai)}`}
                </p>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
