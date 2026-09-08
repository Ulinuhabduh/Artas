"use client";

import { useRef, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, Input, JudulHalaman, Kosong, Select, Tombol, TombolIkon } from "@/components/ui";
import { KatIcon, DAFTAR_IKON_KAT, IDownload, IUpload, ITrash, IPlus, IShield, IDatabase } from "@/components/icons";
import { LABEL_AKUN } from "@/lib/types";
import type { TipeAkun } from "@/lib/types";
import { formatRp, parseRp } from "@/lib/format";
import { exportCSVRingkasan, exportCSVTransaksi, exportJSON, importJSONFile, type ModeImpor } from "@/lib/backup";
import { beriTahuBerubah } from "@/lib/db";

const WARNA = ["#16a34a", "#059669", "#0d9488", "#f59e0b", "#3b82f6", "#8b5cf6", "#eab308", "#ef4444", "#ec4899", "#6366f1", "#64748b", "#14b8a6"];

export default function PengaturanPage() {
  const fund = useFund();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ModeImpor>("gabung");
  const [pesan, setPesan] = useState("");
  const [ok, setOk] = useState(true);

  // form akun
  const [namaAkun, setNamaAkun] = useState("");
  const [tipeAkun, setTipeAkun] = useState<TipeAkun>("cash");
  const [saldoAwalStr, setSaldoAwalStr] = useState("");

  // form kategori
  const [namaKat, setNamaKat] = useState("");
  const [tipeKat, setTipeKat] = useState<"income" | "expense">("expense");
  const [ikonKat, setIkonKat] = useState(DAFTAR_IKON_KAT[0] ?? "keluar");

  async function handleImpor(f: File | undefined) {
    if (!f) return;
    setPesan("");
    try {
      const r = await importJSONFile(f, mode);
      beriTahuBerubah();
      setOk(true);
      setPesan(`Berhasil mengimpor ${r.jumlah} transaksi (mode ${mode === "timpa" ? "timpa semua" : "gabung"}).`);
    } catch (e) {
      setOk(false);
      setPesan(`Gagal: ${e instanceof Error ? e.message : "file tidak valid"}`);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function tambahAkun(e: React.FormEvent) {
    e.preventDefault();
    if (!namaAkun.trim()) { alert("Nama akun wajib diisi."); return; }
    await fund.tambahAkun({ name: namaAkun.trim(), type: tipeAkun, saldoAwal: parseRp(saldoAwalStr) });
    setNamaAkun(""); setSaldoAwalStr("");
  }

  async function tambahKategori(e: React.FormEvent) {
    e.preventDefault();
    if (!namaKat.trim()) { alert("Nama kategori wajib diisi."); return; }
    const acak = WARNA[Math.floor(Math.random() * WARNA.length)];
    await fund.tambahKategori({ name: namaKat.trim(), type: tipeKat, icon: ikonKat, color: acak });
    setNamaKat("");
  }

  return (
    <div>
      <JudulHalaman judul="Data & Pengaturan" sub="Cadangan, pemulihan data, akun, dan kategori lokal" />

      {pesan ? (
        <div
          role={ok ? "status" : "alert"}
          className={`mb-4 rounded-2xl border p-4 text-sm font-semibold backdrop-blur-xl ${
            ok ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300" : "border-rose-500/30 bg-rose-500/15 text-rose-300"
          }`}
        >
          {pesan}
        </div>
      ) : null}

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Card indeks={0}>
          <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
            <IDownload size={20} className="text-emerald-400" /> Cadangan Data (Unduh File)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            File JSON berisi seluruh data keuangan dan dapat dipulihkan kapan saja. Format CSV siap dibuka langsung di Excel atau Google Spreadsheet.
          </p>
          <div className="mt-4 grid gap-2.5">
            <Tombol penuh onClick={() => exportJSON()}>
              <IDownload size={18} /> Unduh File Cadangan Penuh (.JSON)
            </Tombol>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <Tombol varian="kedua" kecil onClick={() => exportCSVTransaksi()}>
                <IDownload size={16} /> CSV Semua Transaksi
              </Tombol>
              <Tombol varian="kedua" kecil onClick={() => exportCSVRingkasan()}>
                <IDownload size={16} /> CSV Ringkasan Bulanan
              </Tombol>
            </div>
          </div>
        </Card>

        <Card indeks={1}>
          <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
            <IUpload size={20} className="text-blue-400" /> Pemulihan Cadangan JSON
          </h3>
          <div className="mt-3 grid gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label
                className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                  mode === "gabung"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                    : "border-white/10 bg-slate-950/40 text-slate-400 hover:border-white/20"
                }`}
              >
                <input
                  type="radio"
                  name="mode-impor"
                  className="h-4 w-4 accent-emerald-500"
                  checked={mode === "gabung"}
                  onChange={() => setMode("gabung")}
                />
                <div>
                  <p className="font-bold">Gabung Data</p>
                  <p className="text-[10px] text-slate-400 font-normal">Data saat ini tetap tersimpan</p>
                </div>
              </label>
              <label
                className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                  mode === "timpa"
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                    : "border-white/10 bg-slate-950/40 text-slate-400 hover:border-white/20"
                }`}
              >
                <input
                  type="radio"
                  name="mode-impor"
                  className="h-4 w-4 accent-rose-500"
                  checked={mode === "timpa"}
                  onChange={() => setMode("timpa")}
                />
                <div>
                  <p className="font-bold">Timpa Semua</p>
                  <p className="text-[10px] text-slate-400 font-normal">Ganti seluruh data lama</p>
                </div>
              </label>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              aria-label="Pilih file backup JSON"
              className="hidden"
              onChange={(e) => handleImpor(e.target.files?.[0])}
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="group flex min-h-[56px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-slate-950/40 p-4 text-center transition-all duration-200 hover:border-emerald-500/60 hover:bg-emerald-500/5 focus:border-emerald-500"
            >
              <IUpload size={22} className="text-slate-400 transition-colors group-hover:text-emerald-400" />
              <span className="mt-1.5 text-xs font-semibold text-slate-200 group-hover:text-emerald-300">
                Pilih atau seret file JSON cadangan ke sini
              </span>
              <span className="text-[11px] text-slate-400">Format: artas-backup-*.json (atau fund-backup-*.json)</span>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5">
            <p className="text-xs font-bold tracking-wider text-rose-400">ZONA BERBAHAYA</p>
            <p className="mt-1 text-xs text-slate-400">Menghapus seluruh transaksi, akun, anggaran, dan target di peramban ini.</p>
            <div className="mt-2.5">
              <Tombol kecil varian="bahaya" onClick={() => confirm("Yakin ingin menghapus SEMUA data di perangkat ini? Pastikan kamu sudah mengunduh cadangan JSON terlebih dahulu!") && fund.hapusSemua()}>
                <ITrash size={16} /> Hapus Seluruh Data Perangkat
              </Tombol>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-2">
        <Card indeks={2}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Akun & Dompet</h3>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
              {fund.accounts.length} Akun
            </span>
          </div>

          <form onSubmit={tambahAkun} className="mb-4 grid gap-2.5 rounded-xl border border-white/[0.06] bg-slate-900/40 p-3">
            <Field label="Nama akun baru">
              <Input value={namaAkun} onChange={(e) => setNamaAkun(e.target.value)} placeholder="cth: Bank Mandiri, GoPay, Tunai" maxLength={40} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              <Field label="Jenis akun">
                <Select value={tipeAkun} onChange={(e) => setTipeAkun(e.target.value as TipeAkun)}>
                  {(Object.keys(LABEL_AKUN) as TipeAkun[]).map((t) => <option key={t} value={t}>{LABEL_AKUN[t]}</option>)}
                </Select>
              </Field>
              <Field label="Saldo awal (Rp)">
                <Input inputMode="numeric" value={saldoAwalStr} onChange={(e) => setSaldoAwalStr(e.target.value)} placeholder="0" />
              </Field>
            </div>
            <div className="mt-0.5">
              <Tombol type="submit" kecil penuh><IPlus size={16} /> Tambah Akun</Tombol>
            </div>
          </form>

          <ul className="divide-y divide-white/[0.06]">
            {fund.accounts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-100 flex items-center gap-2 truncate">
                    <span className="truncate">{a.name}</span>
                    <span className="rounded-md border border-white/10 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 shrink-0">
                      {LABEL_AKUN[a.type]}
                    </span>
                  </p>
                  <p className="tnum text-xs text-slate-400 truncate">Saldo: <b className="font-semibold text-slate-200">{formatRp(fund.saldoPerAkun.get(a.id) ?? 0)}</b></p>
                </div>
                <TombolIkon label={`Hapus akun ${a.name}`} varian="bahaya" onClick={() => fund.hapusAkun(a.id).catch((e) => alert(e instanceof Error ? e.message : "Gagal"))}>
                  <ITrash size={18} />
                </TombolIkon>
              </li>
            ))}
          </ul>
        </Card>

        <Card indeks={3}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Kategori Transaksi</h3>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
              {fund.categories.length} Kategori
            </span>
          </div>

          <form onSubmit={tambahKategori} className="mb-4 grid gap-2.5 rounded-xl border border-white/[0.06] bg-slate-900/40 p-3">
            <Field label="Nama kategori baru">
              <Input value={namaKat} onChange={(e) => setNamaKat(e.target.value)} placeholder="cth: Langganan SaaS, Kopi" maxLength={40} />
            </Field>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
              <Field label="Jenis">
                <Select value={tipeKat} onChange={(e) => setTipeKat(e.target.value as "income" | "expense")}>
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </Select>
              </Field>
              <Field label="Ikon">
                <Select value={ikonKat} onChange={(e) => setIkonKat(e.target.value)} aria-label="Pilih ikon kategori">
                  {DAFTAR_IKON_KAT.map((k) => <option key={k} value={k}>{k}</option>)}
                </Select>
              </Field>
              <div className="col-span-2 sm:col-span-1 flex items-end">
                <Tombol type="submit" kecil penuh><IPlus size={16} /> Tambah</Tombol>
              </div>
            </div>
          </form>

          {fund.categories.length === 0 ? (
            <Kosong teks="Belum ada kategori tersimpan." />
          ) : (
            <ul className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto pr-1">
              {fund.categories.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-200">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${k.color}25`, color: k.color }}>
                      <KatIcon name={k.icon} size={18} />
                    </span>
                    <span>{k.name}</span>
                    <span className="text-xs text-slate-400 font-normal">• {k.type === "income" ? "Masuk" : "Keluar"}</span>
                  </span>
                  <TombolIkon label={`Hapus kategori ${k.name}`} varian="bahaya" onClick={() => fund.hapusKategori(k.id).catch((e) => alert(e instanceof Error ? e.message : "Gagal"))}>
                    <ITrash size={18} />
                  </TombolIkon>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4" indeks={4}>
        <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
          <IShield size={20} className="text-emerald-400" /> Jaminan Privasi & Keamanan Data
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          Artas dibangun dengan arsitektur <i>Local-First</i>. Seluruh data keuanganmu hanya diproses dan disimpan di dalam basis data IndexedDB peramban lokal di perangkat ini, tanpa melalui peladen awan (cloud) pihak ketiga mana pun.
        </p>
        <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-400">
          <IDatabase size={15} className="text-emerald-400" /> Terdata: {fund.transactions.length} transaksi • {fund.accounts.length} akun • {fund.categories.length} kategori
        </p>
      </Card>
    </div>
  );
}
