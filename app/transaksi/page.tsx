"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, Input, JudulHalaman, Kosong, Modal, Select, Tombol } from "@/components/ui";
import { KatIcon, IPlus, IPencil, ITrash, IReceipt } from "@/components/icons";
import { formatRp, formatTanggal, hariIni, parseRp } from "@/lib/format";
import type { TipeTransaksi, Transaksi } from "@/lib/types";

type TabForm = "expense" | "income" | "transfer";

export default function TransaksiPage() {
  const fund = useFund();
  const [q, setQ] = useState("");
  const [filterKat, setFilterKat] = useState("");
  const [filterAkun, setFilterAkun] = useState("");
  const [buka, setBuka] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const hasil = useMemo(() => {
    const k = q.toLowerCase();
    return fund.transactions.filter((t) => {
      if (filterKat && t.kategoriId !== filterKat) return false;
      if (filterAkun && t.akunId !== filterAkun) return false;
      if (!k) return true;
      const kat = fund.petaKategori.get(t.kategoriId)?.name.toLowerCase() ?? "";
      return kat.includes(k) || t.catatan.toLowerCase().includes(k) || t.jumlah.toString().includes(k);
    });
  }, [fund.transactions, fund.petaKategori, q, filterKat, filterAkun]);

  function mulaiTambah() {
    setEditId(null);
    setBuka(true);
  }
  function mulaiUbah(t: Transaksi) {
    setEditId(t.id);
    setBuka(true);
  }
  async function hapus(id: string) {
    if (!confirm("Hapus transaksi ini?")) return;
    await fund.hapusTransaksi(id);
  }

  return (
    <div>
      <JudulHalaman
        judul="Transaksi"
        sub={`${hasil.length} dari ${fund.transactions.length} transaksi`}
        aksi={<Tombol onClick={mulaiTambah}><IPlus size={18} /> Tambah</Tombol>}
      />

      <Card className="mb-3.5 sm:mb-4 !p-2.5 sm:!p-4" indeks={0}>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <Input aria-label="Cari transaksi" placeholder="Cari kategori / catatan / nominal…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-2">
            <Select aria-label="Filter kategori" value={filterKat} onChange={(e) => setFilterKat(e.target.value)}>
              <option value="">Semua kategori</option>
              {fund.categories.map((k) => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </Select>
            <Select aria-label="Filter akun" value={filterAkun} onChange={(e) => setFilterAkun(e.target.value)}>
              <option value="">Semua akun</option>
              {fund.accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {hasil.length === 0 ? (
        <Kosong ikon={<IReceipt size={32} />} teks="Tidak ada transaksi yang cocok. Tambah yang baru yuk." aksi={<Tombol kecil onClick={mulaiTambah}><IPlus size={16} /> Tambah transaksi</Tombol>} />
      ) : (
        <Card className="!p-0 overflow-hidden" indeks={1}>
          <ul className="divide-y divide-white/[0.06]">
            {hasil.slice(0, 200).map((t) => {
              const kat = fund.petaKategori.get(t.kategoriId);
              const akun = fund.petaAkun.get(t.akunId);
              return (
                <li key={t.id} className="anim-item flex items-center justify-between gap-2.5 px-3 py-3 transition-colors duration-150 hover:bg-white/[0.02] sm:gap-4 sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11" style={{ background: `${kat?.color ?? "#64748b"}25`, color: kat?.color ?? "#64748b" }}>
                      <KatIcon name={kat?.icon ?? ""} size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1.5 sm:justify-start">
                        <p className="truncate text-sm font-bold text-white">{kat?.name ?? "-"}</p>
                        <p className={`tnum text-sm font-bold sm:hidden shrink-0 ${t.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                          {t.type === "income" ? "+" : "−"}{formatRp(t.jumlah)}
                        </p>
                      </div>
                      <p className="truncate text-[11px] sm:text-xs text-slate-400">
                        {formatTanggal(t.tanggal)} • {akun?.name ?? "-"}
                        {t.catatan ? ` • ${t.catatan}` : ""}
                      </p>
                    </div>
                  </div>

                  <p className={`tnum hidden shrink-0 text-sm font-bold sm:block ${t.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                    {t.type === "income" ? "+" : "−"}{formatRp(t.jumlah)}
                  </p>

                  <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                    <button
                      type="button"
                      onClick={() => mulaiUbah(t)}
                      aria-label={`Ubah transaksi ${kat?.name ?? ""}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-emerald-400 transition-colors hover:bg-emerald-500/15 active:scale-95 sm:min-h-[44px] sm:min-w-[44px]"
                    >
                      <IPencil size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => hapus(t.id)}
                      aria-label={`Hapus transaksi ${kat?.name ?? ""}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-rose-400 transition-colors hover:bg-rose-500/15 active:scale-95 sm:min-h-[44px] sm:min-w-[44px]"
                    >
                      <ITrash size={17} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {buka ? (
        <FormTransaksi
          editData={editId ? fund.transactions.find((t) => t.id === editId) ?? null : null}
          onTutup={() => { setBuka(false); setEditId(null); }}
        />
      ) : null}
    </div>
  );
}

function FormTransaksi({ editData, onTutup }: { editData: Transaksi | null; onTutup: () => void }) {
  const fund = useFund();
  const [tab, setTab] = useState<TabForm>(editData ? editData.type : "expense");
  const [tanggal, setTanggal] = useState(editData?.tanggal ?? hariIni());
  const [jumlahStr, setJumlahStr] = useState(editData ? String(editData.jumlah) : "");
  const [kategoriId, setKategoriId] = useState(editData?.kategoriId ?? "");
  const [akunId, setAkunId] = useState(editData?.akunId ?? fund.accounts[0]?.id ?? "");
  const [dariAkun, setDariAkun] = useState(fund.accounts[0]?.id ?? "");
  const [keAkun, setKeAkun] = useState(fund.accounts[1]?.id ?? fund.accounts[0]?.id ?? "");
  const [catatan, setCatatan] = useState(editData?.catatan ?? "");
  const [galat, setGalat] = useState("");
  const [simpan, setSimpan] = useState(false);

  const katTampil = fund.categories.filter((k) => (editData ? k.type === editData.type : tab === "transfer" ? true : k.type === tab));

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const jumlah = parseRp(jumlahStr);
    if (!jumlah || jumlah <= 0) { setGalat("Nominal harus lebih dari Rp0."); return; }
    if (tab === "transfer" && !editData) {
      if (!dariAkun || !keAkun || dariAkun === keAkun) { setGalat("Pilih dua akun yang berbeda."); return; }
      setSimpan(true);
      try {
        await fund.transfer(dariAkun, keAkun, jumlah, tanggal, catatan);
        onTutup();
      } finally { setSimpan(false); }
      return;
    }
    const tipeEfektif: TipeTransaksi = editData ? editData.type : (tab as TipeTransaksi);
    if (!kategoriId) { setGalat("Pilih kategori dulu."); return; }
    if (!akunId) { setGalat("Pilih akun dulu."); return; }
    setSimpan(true);
    try {
      if (editData) await fund.ubahTransaksi(editData.id, { tanggal, type: tipeEfektif, jumlah, kategoriId, akunId, catatan });
      else await fund.tambahTransaksi({ tanggal, type: tipeEfektif, jumlah, kategoriId, akunId, catatan });
      onTutup();
    } finally { setSimpan(false); }
  }

  return (
    <Modal judul={editData ? "Ubah transaksi" : "Tambah transaksi"} onTutup={onTutup}>
      {!editData ? (
        <div className="mb-3.5 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1 text-xs sm:text-sm font-bold" role="tablist" aria-label="Jenis transaksi">
          {(["expense", "income", "transfer"] as TabForm[]).map((t) => {
            const aktif = tab === t;
            const cls = aktif
              ? t === "expense"
                ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40 shadow-sm"
                : t === "income"
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 shadow-sm"
                  : "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40 shadow-sm"
              : "text-slate-400 hover:text-white";
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => { setTab(t); setGalat(""); }}
                className={`min-h-[42px] cursor-pointer rounded-lg py-2 px-1 text-center truncate tracking-tight transition-all duration-200 ${cls}`}
              >
                {t === "expense" ? "− Keluar" : t === "income" ? "+ Masuk" : "⇄ Transfer"}
              </button>
            );
          })}
        </div>
      ) : null}

      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal">
            <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
          </Field>
          <Field label="Nominal (Rp)" error={galat && !parseRp(jumlahStr) ? galat : undefined}>
            <Input inputMode="numeric" placeholder="cth 50000" value={jumlahStr} onChange={(e) => setJumlahStr(e.target.value)} required />
          </Field>
        </div>

        {tab === "transfer" && !editData ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dari akun">
              <Select value={dariAkun} onChange={(e) => setDariAkun(e.target.value)}>
                {fund.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Ke akun">
              <Select value={keAkun} onChange={(e) => setKeAkun(e.target.value)}>
                {fund.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori">
              <Select value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
                <option value="">— pilih —</option>
                {katTampil.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </Select>
            </Field>
            <Field label="Akun">
              <Select value={akunId} onChange={(e) => setAkunId(e.target.value)}>
                {fund.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatRp(fund.saldoPerAkun.get(a.id) ?? 0)})</option>)}
              </Select>
            </Field>
          </div>
        )}

        <Field label="Catatan (opsional)">
          <Input placeholder="cth: makan siang bersama tim" value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={120} />
        </Field>

        {jumlahStr ? (
          <div className="rounded-xl border border-white/[0.06] bg-slate-900/50 px-3.5 py-2">
            <p className="tnum text-xs text-slate-400">
              Pratinjau nominal: <b className="font-bold text-emerald-400">{formatRp(parseRp(jumlahStr))}</b>
            </p>
          </div>
        ) : null}

        {galat && parseRp(jumlahStr) ? (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={simpan}>
          {simpan ? "Menyimpan…" : editData ? "Simpan perubahan" : "Simpan Transaksi"}
        </Tombol>
      </form>
    </Modal>
  );
}
