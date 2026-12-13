"use client";

import { useRef, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { useAuth } from "@/hooks/useAuth";
import { uploadLocalToSupabase, downloadSupabaseToLocal, getLastSyncTime } from "@/lib/sync";
import { Card, Field, Input, JudulHalaman, Kosong, Select, Tombol, TombolIkon } from "@/components/ui";
import {
  DAFTAR_IKON_KAT,
  KatIcon,
  IChevron,
  ICloud,
  IDownload,
  ILogOut,
  IPlus,
  IShield,
  ITrash,
  IUpload,
  IUser,
} from "@/components/icons";
import { formatWaktu } from "@/lib/format";
import { exportCSVRingkasan, exportCSVTransaksi, exportJSON, importJSONFile, type ModeImpor } from "@/lib/backup";
import { beriTahuBerubah } from "@/lib/db";

const WARNA = ["#16a34a", "#059669", "#0d9488", "#f59e0b", "#3b82f6", "#8b5cf6", "#eab308", "#ef4444", "#ec4899", "#6366f1", "#64748b", "#14b8a6"];

export default function PengaturanPage() {
  const fund = useFund();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ModeImpor>("gabung");
  const [pesan, setPesan] = useState("");
  const [ok, setOk] = useState(true);
  const [sedangHapus, setSedangHapus] = useState(false);

  // form kategori
  const [namaKat, setNamaKat] = useState("");
  const [tipeKat, setTipeKat] = useState<"income" | "expense">("expense");
  const [ikonKat, setIkonKat] = useState(DAFTAR_IKON_KAT[0] ?? "keluar");

  async function handleHapusSemuaData() {
    if (
      !confirm(
        "PERINGATAN: Yakin ingin menghapus SEMUA data dari cloud dan seluruh perangkat? Seluruh transaksi, anggaran, target, dan catatan utang akan dihapus permanen. Pastikan kamu sudah mengunduh cadangan JSON terlebih dahulu."
      )
    ) {
      return;
    }

    setSedangHapus(true);
    setPesan("");
    try {
      await fund.hapusSemua();
      setOk(true);
      setPesan("Seluruh data berhasil dihapus.");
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

  async function tambahKategori(e: React.FormEvent) {
    e.preventDefault();
    if (!namaKat.trim()) { alert("Nama kategori wajib diisi."); return; }
    const acak = WARNA[Math.floor(Math.random() * WARNA.length)];
    await fund.tambahKategori({ name: namaKat.trim(), type: tipeKat, icon: ikonKat, color: acak });
    setNamaKat("");
  }

  return (
    <div>
      <JudulHalaman judul="Pengaturan" sub="Cadangan, kategori, dan sinkronisasi" />

      {pesan ? (
        <div
          role={ok ? "status" : "alert"}
          className={`mb-4 rounded-xl border p-3.5 text-sm font-medium ${
            ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {pesan}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card indeks={0}>
          <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <IDownload size={19} className="text-emerald-700" /> Unduh cadangan
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            File JSON berisi seluruh data dan bisa dipulihkan kapan saja. CSV cocok untuk Excel atau Google Sheets.
          </p>
          <div className="mt-4 grid gap-2">
            <Tombol penuh onClick={() => exportJSON()}>
              <IDownload size={18} /> Unduh cadangan JSON
            </Tombol>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Tombol varian="kedua" kecil onClick={() => exportCSVTransaksi()}>
                <IDownload size={15} /> CSV transaksi
              </Tombol>
              <Tombol varian="kedua" kecil onClick={() => exportCSVRingkasan()}>
                <IDownload size={15} /> CSV ringkasan
              </Tombol>
            </div>
          </div>
        </Card>

        <Card indeks={1}>
          <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <IUpload size={19} className="text-blue-700" /> Pulihkan cadangan
          </h2>
          <div className="mt-3 grid gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label
                className={`flex min-h-[52px] cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs transition-colors ${
                  mode === "gabung"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="mode-impor"
                  className="h-4 w-4 accent-emerald-600"
                  checked={mode === "gabung"}
                  onChange={() => setMode("gabung")}
                />
                <span>
                  <span className="block font-semibold">Gabung</span>
                  <span className="text-[10px] font-normal text-slate-500">Data lama tetap ada</span>
                </span>
              </label>
              <label
                className={`flex min-h-[52px] cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs transition-colors ${
                  mode === "timpa"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="mode-impor"
                  className="h-4 w-4 accent-rose-600"
                  checked={mode === "timpa"}
                  onChange={() => setMode("timpa")}
                />
                <span>
                  <span className="block font-semibold">Timpa</span>
                  <span className="text-[10px] font-normal text-slate-500">Ganti semua data</span>
                </span>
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
              className="group flex min-h-[64px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition-colors hover:border-emerald-300 hover:bg-emerald-50"
            >
              <IUpload size={20} className="text-slate-400 transition-colors group-hover:text-emerald-700" />
              <span className="mt-1.5 text-xs font-semibold text-slate-700 group-hover:text-emerald-800">
                Pilih file JSON cadangan
              </span>
              <span className="text-[11px] text-slate-500">artas-backup-*.json</span>
            </button>
          </div>
        </Card>
      </div>

      <Card className="mt-4" indeks={2}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">Kategori</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {fund.categories.length} kategori
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
          <form onSubmit={tambahKategori} className="grid content-start gap-2.5 self-start rounded-xl bg-slate-50 p-3">
            <Field label="Nama kategori baru">
              <Input value={namaKat} onChange={(e) => setNamaKat(e.target.value)} placeholder="cth: Kopi, langganan" maxLength={40} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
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
            </div>
            <Tombol type="submit" kecil penuh><IPlus size={16} /> Tambah kategori</Tombol>
          </form>

          {fund.categories.length === 0 ? (
            <Kosong teks="Belum ada kategori." />
          ) : (
            <ul className="grid gap-x-4 sm:grid-cols-2">
              {fund.categories.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: `${k.color}14`, color: k.color }}>
                      <KatIcon name={k.icon} size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-700">{k.name}</span>
                      <span className={`block text-[10px] font-medium ${k.type === "income" ? "text-emerald-700" : "text-slate-500"}`}>
                        {k.type === "income" ? "Pemasukan" : "Pengeluaran"}
                      </span>
                    </span>
                  </span>
                  <TombolIkon
                    label={`Hapus kategori ${k.name}`}
                    varian="bahaya"
                    onClick={() => fund.hapusKategori(k.id).catch((e) => alert(e instanceof Error ? e.message : "Gagal"))}
                  >
                    <ITrash size={17} />
                  </TombolIkon>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <div className="mt-4">
        <KartuCloudSync />
      </div>

      <Card className="mt-4 !border-rose-200 !bg-rose-50/40" indeks={5}>
        <h2 className="font-display text-base font-bold text-rose-800">Hapus semua data</h2>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
          Menghapus seluruh transaksi, anggaran, target, dan catatan utang dari perangkat ini dan cloud.
          Tidak bisa dibatalkan.
        </p>
        <div className="mt-3">
          <Tombol kecil varian="bahaya" disabled={sedangHapus} onClick={handleHapusSemuaData}>
            <ITrash size={16} /> {sedangHapus ? "Menghapus…" : "Hapus semua data"}
          </Tombol>
        </div>
      </Card>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <IShield size={15} className="mt-0.5 shrink-0 text-emerald-700" />
        Data keuanganmu disimpan di perangkat ini. Simpan cadangan JSON berkala, terutama sebelum mengganti perangkat atau membersihkan browser.
      </p>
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
        setPesan({ teks: "Berhasil masuk ke akun cloud.", ok: true });
      } else {
        await auth.signUp(email.trim(), password);
        setPesan({ teks: "Pendaftaran berhasil. Periksa email bila perlu konfirmasi.", ok: true });
      }
      setEmail("");
      setPassword("");
    } catch (err) {
      setPesan({ teks: err instanceof Error ? err.message : "Gagal autentikasi", ok: false });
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
    if (!confirm("Unduh data dari cloud? Data akan ditambahkan ke perangkat ini.")) return;
    setLoading(true);
    setPesan(null);
    const res = await downloadSupabaseToLocal();
    setPesan({ teks: res.message, ok: res.success });
    if (res.success) setLastSync(getLastSyncTime());
    setLoading(false);
  }

  async function handleLogout() {
    if (!confirm("Keluar dari akun cloud? Data di perangkat tetap aman.")) return;
    await auth.signOut();
    setPesan({ teks: "Berhasil keluar dari akun.", ok: true });
  }

  return (
    <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-[var(--shadow-card)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <ICloud size={19} className="text-emerald-700" /> Sinkronisasi cloud
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">Opsional</span>
          {!auth.isConfigured ? (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">Belum aktif</span>
          ) : auth.user ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Tersambung
            </span>
          ) : (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">Siap • belum masuk</span>
          )}
        </span>
        <IChevron size={18} className="shrink-0 text-slate-400 transition-transform group-open:rotate-90" />
      </summary>

      <div className="mt-3 border-t border-slate-100 pt-3">
      {pesan ? (
        <div
          role={pesan.ok ? "status" : "alert"}
          className={`rounded-xl border p-3 text-xs font-medium ${
            pesan.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {pesan.teks}
        </div>
      ) : null}

      {!auth.isConfigured ? (
        <div className="mt-3">
          <p className="text-xs leading-relaxed text-slate-500">
            Ingin data tersinkron antar HP dan laptop? Hubungkan Artas ke Supabase gratis.
          </p>
          <details className="mt-3 rounded-xl bg-slate-50 p-3 text-xs">
            <summary className="cursor-pointer font-semibold text-slate-700">Cara menghubungkan</summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-500">
              <li>Buat proyek gratis di <a href="https://supabase.com" target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline">supabase.com</a>.</li>
              <li>Jalankan skrip <code className="rounded bg-white px-1.5 py-0.5 font-mono text-emerald-700">supabase-schema.sql</code> di SQL Editor.</li>
              <li>Isi <code className="rounded bg-white px-1.5 py-0.5 font-mono text-emerald-700">.env.local</code> dengan URL dan anon key proyekmu.</li>
            </ol>
          </details>
        </div>
      ) : !auth.user ? (
        <div className="mt-3">
          <p className="mb-3 text-xs text-slate-500">Masuk atau daftar untuk menyinkronkan data ke cloud.</p>

          <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setTabAuth("login"); setPesan(null); }}
              className={`cursor-pointer rounded-lg py-2 transition-colors ${tabAuth === "login" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => { setTabAuth("register"); setPesan(null); }}
              className={`cursor-pointer rounded-lg py-2 transition-colors ${tabAuth === "register" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              Daftar
            </button>
          </div>

          <form onSubmit={handleAuth} className="grid gap-2.5" noValidate>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Field label="Email">
                <Input type="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </Field>
              <Field label="Password">
                <Input type="password" placeholder="Minimal 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </Field>
            </div>
            <Tombol type="submit" penuh disabled={loading}>
              {loading ? "Memproses…" : tabAuth === "login" ? "Masuk ke akun" : "Daftar akun baru"}
            </Tombol>
          </form>
        </div>
      ) : (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <IUser size={18} />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-800">{auth.user.email}</p>
                <p className="text-[11px] text-slate-500">
                  Terakhir sinkron: {lastSync ? formatWaktu(lastSync) : "baru saja"}
                </p>
              </div>
            </div>
            <Tombol kecil varian="bahaya" onClick={handleLogout}>
              <ILogOut size={15} /> Keluar
            </Tombol>
          </div>

          <p className="mt-2.5 rounded-xl bg-emerald-50 p-3 text-[11px] leading-relaxed text-emerald-800">
            Perubahan otomatis tersimpan ke cloud dan muncul di perangkat lain yang masuk dengan akun ini.
            Aplikasi tetap bisa dipakai offline.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Tombol penuh onClick={handleUpload} disabled={loading}>
              <IUpload size={16} /> {loading ? "Mengunggah…" : "Unggah ke cloud"}
            </Tombol>
            <Tombol penuh varian="kedua" onClick={handleDownload} disabled={loading}>
              <IDownload size={16} /> {loading ? "Mengunduh…" : "Unduh dari cloud"}
            </Tombol>
          </div>
        </div>
      )}
      </div>
    </details>
  );
}
