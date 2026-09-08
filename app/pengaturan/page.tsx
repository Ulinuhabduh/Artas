"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useFund } from "@/hooks/useFund";
import { useAuth } from "@/hooks/useAuth";
import { uploadLocalToSupabase, downloadSupabaseToLocal, getLastSyncTime } from "@/lib/sync";
import { Card, Field, Input, InputRupiah, JudulHalaman, Kosong, Select, Tombol, TombolIkon } from "@/components/ui";
import { KatIcon, DAFTAR_IKON_KAT, IDownload, IUpload, ITrash, IPlus, IShield, IDatabase, ICloud, IUser, ILogOut } from "@/components/icons";
import { LABEL_AKUN } from "@/lib/types";
import type { TipeAkun } from "@/lib/types";
import { formatWaktu, parseRp } from "@/lib/format";
import { exportCSVRingkasan, exportCSVTransaksi, exportJSON, importJSONFile, type ModeImpor } from "@/lib/backup";
import { beriTahuBerubah } from "@/lib/db";
import { usePrivacy } from "@/lib/privacy";

const WARNA = ["#16a34a", "#059669", "#0d9488", "#f59e0b", "#3b82f6", "#8b5cf6", "#eab308", "#ef4444", "#ec4899", "#6366f1", "#64748b", "#14b8a6"];

export default function PengaturanPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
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
  const [sedangHapus, setSedangHapus] = useState(false);

  async function handleHapusSemuaData() {
    if (
      !confirm(
        "PERINGATAN: Yakin ingin menghapus SEMUA data dari database Cloud dan seluruh perangkat? Seluruh transaksi, anggaran, target, dan catatan utang akan dihapus permanen! Pastikan kamu sudah mengunduh cadangan JSON terlebih dahulu."
      )
    ) {
      return;
    }

    setSedangHapus(true);
    setPesan("");
    try {
      await fund.hapusSemua();
      setOk(true);
      setPesan("Seluruh data di basis data Cloud dan seluruh perangkat berhasil dihapus bersih.");
    } catch (err) {
      setOk(false);
      setPesan(`Gagal menghapus data: ${err instanceof Error ? err.message : "Terjadi kesalahan"}`);
    } finally {
      setSedangHapus(false);
    }
  }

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
      <JudulHalaman judul="Data & Pengaturan" sub="Database Cloud (Supabase), cadangan, akun, dan kategori" />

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

      {/* Kartu Sinkronisasi Cloud Supabase */}
      <div className="mb-4">
        <KartuCloudSync />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Card indeks={1}>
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
            <p className="mt-1 text-xs text-slate-400">
              Menghapus seluruh transaksi, anggaran, target, dan catatan utang dari basis data Cloud Supabase dan seluruh perangkat yang terhubung. Tidak ada data yang tersisa di peramban.
            </p>
            <div className="mt-2.5">
              <Tombol
                kecil
                varian="bahaya"
                disabled={sedangHapus}
                onClick={handleHapusSemuaData}
              >
                <ITrash size={16} /> {sedangHapus ? "Menghapus Database..." : "Hapus Seluruh Data (Database & Perangkat)"}
              </Tombol>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-2">
        <Card indeks={2}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Akun & Dompet</h3>
            <div className="flex items-center gap-2">
              <Link href="/dompet" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline">
                Buka Dompet →
              </Link>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                {fund.accounts.length} Akun
              </span>
            </div>
          </div>

          <form onSubmit={tambahAkun} className="mb-4 grid gap-2.5 rounded-xl border border-white/[0.06] bg-slate-900/40 p-3">
            <div className="flex flex-wrap gap-1 mb-0.5">
              {["BCA", "Mandiri", "BRI", "BNI", "Jago", "DANA", "GoPay", "OVO", "ShopeePay", "Tunai"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    if (["BCA", "Mandiri", "BRI", "BNI", "Jago"].includes(p)) {
                      setNamaAkun(p === "BCA" ? "Kartu Debit BCA" : `Bank ${p}`);
                      setTipeAkun("bank");
                    } else if (["DANA", "GoPay", "OVO", "ShopeePay"].includes(p)) {
                      setNamaAkun(p);
                      setTipeAkun("ewallet");
                    } else {
                      setNamaAkun("Uang Tunai");
                      setTipeAkun("cash");
                    }
                  }}
                  className="rounded-md border border-white/10 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  +{p}
                </button>
              ))}
            </div>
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
                <InputRupiah value={saldoAwalStr} onChange={(e) => setSaldoAwalStr(e.target.value)} placeholder="0" />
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
                  <p className="tnum text-xs text-slate-400 truncate">Saldo: <b className="font-semibold text-slate-200">{formatUang(fund.saldoPerAkun.get(a.id) ?? 0)}</b></p>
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

function KartuCloudSync() {
  const auth = useAuth();
  const [tabAuth, setTabAuth] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pesan, setPesan] = useState<{ teks: string; ok: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(() => getLastSyncTime());

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setPesan({ teks: "Email dan kata sandi wajib diisi.", ok: false });
      return;
    }
    setPesan(null);
    setLoading(true);
    try {
      if (tabAuth === "login") {
        await auth.signInWithPassword(email.trim(), password);
        setPesan({ teks: "Berhasil masuk ke akun Supabase!", ok: true });
      } else {
        await auth.signUp(email.trim(), password);
        setPesan({
          teks: "Pendaftaran berhasil! Silakan periksa email Anda bila memerlukan konfirmasi.",
          ok: true,
        });
      }
      setEmail("");
      setPassword("");
    } catch (err) {
      setPesan({
        teks: err instanceof Error ? err.message : "Gagal autentikasi",
        ok: false,
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload() {
    setLoading(true);
    setPesan(null);
    const res = await uploadLocalToSupabase();
    setPesan({ teks: res.message, ok: res.success });
    if (res.success) setLastSync(getLastSyncTime());
    setLoading(false);
  }

  async function handleDownload() {
    if (!confirm("Unduh data dari Cloud? Data di cloud akan ditambahkan ke database lokal perangkat ini.")) return;
    setLoading(true);
    setPesan(null);
    const res = await downloadSupabaseToLocal();
    setPesan({ teks: res.message, ok: res.success });
    if (res.success) setLastSync(getLastSyncTime());
    setLoading(false);
  }

  async function handleLogout() {
    if (!confirm("Keluar dari akun Supabase? Data di perangkat lokal tetap aman.")) return;
    await auth.signOut();
    setPesan({ teks: "Berhasil keluar dari akun.", ok: true });
  }

  return (
    <Card className="border-emerald-500/30 bg-gradient-to-br from-[#192134] via-[#1a253c] to-emerald-950/20" indeks={0}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
          <ICloud size={20} className="text-emerald-400" /> Database Cloud & Sinkronisasi (Supabase)
        </h3>
        {!auth.isConfigured ? (
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
            Belum Dikonfigurasi
          </span>
        ) : auth.user ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> Cloud Aktif
          </span>
        ) : (
          <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
            Siap • Belum Login
          </span>
        )}
      </div>

      {pesan ? (
        <div
          role={pesan.ok ? "status" : "alert"}
          className={`mt-3 rounded-xl border p-3 text-xs font-semibold backdrop-blur-xl ${
            pesan.ok
              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/15 text-rose-300"
          }`}
        >
          {pesan.teks}
        </div>
      ) : null}

      {!auth.isConfigured ? (
        <div className="mt-3 text-xs leading-relaxed text-slate-300">
          <p className="font-medium text-slate-200">
            Ingin data tersinkron otomatis antar HP dan Laptop? Hubungkan ke database <b>Supabase</b> gratis:
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-400">
            <li>Buat proyek gratis di <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-emerald-400 underline font-semibold">supabase.com</a>.</li>
            <li>Buka <b>SQL Editor</b> di dashboard Supabase, lalu jalankan skrip skema dari file <code className="rounded bg-slate-900 px-1.5 py-0.5 text-emerald-300 font-mono">supabase-schema.sql</code>.</li>
            <li>Buat file <code className="rounded bg-slate-900 px-1.5 py-0.5 text-emerald-300 font-mono">.env.local</code> di folder proyek dan salin URL serta Anon Key Anda (lihat contoh di <code className="text-slate-300 font-mono">.env.example</code>).</li>
          </ol>
          <p className="mt-2 text-[11px] text-slate-400">
            Setelah disetel, Anda dapat membuat akun login dan data akan tersimpan di cloud PostgreSQL dengan keamanan <i>Row Level Security</i>.
          </p>
        </div>
      ) : !auth.user ? (
        <div className="mt-3">
          <p className="text-xs text-slate-300 mb-3">
            Masuk atau daftar dengan akun Supabase untuk menyinkronkan transaksi keuangan Anda ke Cloud.
          </p>

          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setTabAuth("login"); setPesan(null); }}
              className={`rounded-lg py-2 transition-all cursor-pointer ${tabAuth === "login" ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40" : "text-slate-400 hover:text-white"}`}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              onClick={() => { setTabAuth("register"); setPesan(null); }}
              className={`rounded-lg py-2 transition-all cursor-pointer ${tabAuth === "register" ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40" : "text-slate-400 hover:text-white"}`}
            >
              Daftar Akun Baru
            </button>
          </div>

          <form onSubmit={handleAuth} className="grid gap-2.5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Field label="Email">
                <Input
                  type="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Field>
              <Field label="Password">
                <Input
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>
            </div>
            <Tombol type="submit" penuh disabled={loading}>
              {loading ? "Memproses…" : tabAuth === "login" ? "Masuk ke Akun Cloud" : "Daftar Akun Baru"}
            </Tombol>
          </form>
        </div>
      ) : (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-slate-900/60 p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <IUser size={18} />
              </span>
              <div>
                <p className="text-xs font-bold text-white">{auth.user.email}</p>
                <p className="text-[11px] text-slate-400">
                  Terakhir sinkron: <span className="font-medium text-slate-300">{lastSync ? formatWaktu(lastSync) : "Baru saja"}</span>
                </p>
              </div>
            </div>
            <Tombol kecil varian="bahaya" onClick={handleLogout}>
              <ILogOut size={15} /> Keluar
            </Tombol>
          </div>

          <div className="mt-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Sinkronisasi Otomatis & Real-Time Aktif
            </div>
            <p className="mt-1 text-[11px] text-emerald-200/90 leading-relaxed">
              Setiap kali Anda menambah, mengubah, atau menghapus data, perubahan akan <b>langsung tersimpan di cloud</b> dan <b>otomatis muncul di semua HP / laptop</b> yang masuk dengan email ini tanpa perlu memencet tombol apa pun.
            </p>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Tombol penuh onClick={handleUpload} disabled={loading}>
              <IUpload size={16} /> {loading ? "Mengunggah…" : "Paksa Unggah ke Cloud"}
            </Tombol>
            <Tombol penuh varian="kedua" onClick={handleDownload} disabled={loading}>
              <IDownload size={16} /> {loading ? "Mengunduh…" : "Paksa Unduh dari Cloud"}
            </Tombol>
          </div>
          <p className="mt-2 text-[11px] text-slate-400 text-center">
            Aplikasi tetap bisa digunakan secara offline kapan pun. Saat online kembali, data akan otomatis tersinkron.
          </p>
        </div>
      )}
    </Card>
  );
}

