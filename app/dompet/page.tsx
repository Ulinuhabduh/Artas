"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFund } from "@/hooks/useFund";
import { usePrivacy } from "@/lib/privacy";
import {
  Card,
  Field,
  Input,
  InputRupiah,
  JudulHalaman,
  Kosong,
  Modal,
  Select,
  Tombol,
  TombolIkon,
} from "@/components/ui";
import {
  IBanknote,
  ICard,
  IPencil,
  IPlus,
  ISmartphone,
  ISwap,
  ITrash,
  IWallet,
  KatIcon,
} from "@/components/icons";
import { formatRibuan, formatTanggal, hariIni, parseRp } from "@/lib/format";
import { getAccountTheme, PRESET_DOMPET } from "@/lib/accountUtils";
import { LABEL_AKUN, type Akun, type TipeAkun } from "@/lib/types";

export default function DompetPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [bukaTambah, setBukaTambah] = useState(false);
  const [editAkun, setEditAkun] = useState<Akun | null>(null);
  const [bukaTransfer, setBukaTransfer] = useState(false);
  const [transferDari, setTransferDari] = useState<string>("");
  const [filterAkunId, setFilterAkunId] = useState<string | null>(null);

  // Perhitungan saldo per grup tipe
  const ringkasTipe = useMemo(() => {
    let bank = 0;
    let ewallet = 0;
    let cash = 0;
    let lainnya = 0;

    let jmlBank = 0;
    let jmlEwallet = 0;
    let jmlCash = 0;
    let jmlLainnya = 0;

    for (const a of fund.accounts) {
      const s = fund.saldoPerAkun.get(a.id) ?? 0;
      if (a.type === "bank") {
        bank += s;
        jmlBank++;
      } else if (a.type === "ewallet") {
        ewallet += s;
        jmlEwallet++;
      } else if (a.type === "cash") {
        cash += s;
        jmlCash++;
      } else {
        lainnya += s;
        jmlLainnya++;
      }
    }

    return { bank, ewallet, cash, lainnya, jmlBank, jmlEwallet, jmlCash, jmlLainnya };
  }, [fund.accounts, fund.saldoPerAkun]);

  const transaksiTerkait = useMemo(() => {
    if (!filterAkunId) {
      return fund.transactions.slice(0, 15);
    }
    return fund.transactions.filter((t) => t.akunId === filterAkunId);
  }, [fund.transactions, filterAkunId]);

  function handleMulaiTransfer(asalId?: string) {
    if (asalId) {
      setTransferDari(asalId);
    } else if (fund.accounts.length > 0) {
      setTransferDari(fund.accounts[0].id);
    }
    setBukaTransfer(true);
  }

  return (
    <div className="space-y-6">
      <JudulHalaman
        judul="Dompet & Saldo"
        sub="Penyimpanan saldo di Kartu Debit, DANA, GoPay, Tunai, dan rekening lainnya"
        aksi={
          <div className="flex flex-wrap items-center gap-2">
            {fund.accounts.length >= 2 && (
              <Tombol varian="kedua" onClick={() => handleMulaiTransfer()}>
                <ISwap size={18} /> Transfer Antar Saldo
              </Tombol>
            )}
            <Tombol onClick={() => setBukaTambah(true)}>
              <IPlus size={18} /> Tambah Dompet
            </Tombol>
          </div>
        }
      />

      {/* Ringkasan Saldo 4 Kotak */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {/* Total Saldo */}
        <Card
          indeks={0}
          className="col-span-2 sm:col-span-1 relative overflow-hidden bg-gradient-to-br from-[#192134] via-[#1a253c] to-[#12233b] border-white/10"
        >
          <div className="absolute right-0 top-0 h-24 w-24 rounded-bl-full bg-emerald-500/10 pointer-events-none blur-lg" />
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Seluruh Saldo
          </p>
          <p className="tnum mt-1 font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate" title={formatUang(fund.totalSaldo)}>
            {formatUang(fund.totalSaldo)}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">
            {fund.accounts.length} penyimpanan terdaftar
          </p>
        </Card>

        {/* Kartu Debit & Bank */}
        <Card indeks={1} className="relative overflow-hidden bg-gradient-to-br from-blue-950/40 via-[#192134] to-slate-900/60 border-blue-500/20">
          <div className="flex items-center justify-between text-blue-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider truncate">Debit & Bank</span>
            <ICard size={17} className="shrink-0" />
          </div>
          <p className="tnum font-display text-base sm:text-lg font-bold tracking-tight text-blue-200 truncate" title={formatUang(ringkasTipe.bank)}>
            {formatUang(ringkasTipe.bank)}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">{ringkasTipe.jmlBank} rekening / kartu</p>
        </Card>

        {/* E-Wallet */}
        <Card indeks={2} className="relative overflow-hidden bg-gradient-to-br from-cyan-950/40 via-[#192134] to-slate-900/60 border-cyan-500/20">
          <div className="flex items-center justify-between text-cyan-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider truncate">E-Wallet</span>
            <ISmartphone size={17} className="shrink-0" />
          </div>
          <p className="tnum font-display text-base sm:text-lg font-bold tracking-tight text-cyan-200 truncate" title={formatUang(ringkasTipe.ewallet)}>
            {formatUang(ringkasTipe.ewallet)}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">{ringkasTipe.jmlEwallet} akun e-wallet</p>
        </Card>

        {/* Uang Tunai */}
        <Card indeks={3} className="relative overflow-hidden bg-gradient-to-br from-emerald-950/40 via-[#192134] to-slate-900/60 border-emerald-500/20">
          <div className="flex items-center justify-between text-emerald-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider truncate">Uang Tunai (Cash)</span>
            <IBanknote size={17} className="shrink-0" />
          </div>
          <p className="tnum font-display text-base sm:text-lg font-bold tracking-tight text-emerald-200 truncate" title={formatUang(ringkasTipe.cash)}>
            {formatUang(ringkasTipe.cash)}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">{ringkasTipe.jmlCash} pos tunai</p>
        </Card>
      </div>

      {/* Grid Kartu Dompet Visual */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Daftar Penyimpanan Saldo</h2>
            <p className="text-xs text-slate-400">Klik kartu untuk melihat mutasi atau sesuaikan saldo</p>
          </div>
          <button
            type="button"
            onClick={() => setBukaTambah(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <IPlus size={16} /> Tambah Baru
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {fund.accounts.map((a, idx) => {
            const saldo = fund.saldoPerAkun.get(a.id) ?? 0;
            const theme = getAccountTheme(a.name, a.type);
            const isSelected = filterAkunId === a.id;

            return (
              <div
                key={a.id}
                onClick={() => setFilterAkunId(isSelected ? null : a.id)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer backdrop-blur-xl bg-gradient-to-br ${
                  theme.gradient
                } ${
                  isSelected
                    ? "ring-2 ring-emerald-400 border-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.25)]"
                    : theme.border
                }`}
                style={{ ["--i" as string]: idx }}
              >
                {/* Bagian Atas Kartu: Chip Label & Icon */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${theme.badgeBg}`}>
                        {theme.chipText}
                      </span>
                    </div>

                    <div className={`p-1.5 rounded-lg bg-white/5 ${theme.textColor}`}>
                      {theme.iconType === "bank" ? (
                        <ICard size={20} />
                      ) : theme.iconType === "ewallet" ? (
                        <ISmartphone size={20} />
                      ) : theme.iconType === "cash" ? (
                        <IBanknote size={20} />
                      ) : (
                        <IWallet size={20} />
                      )}
                    </div>
                  </div>

                  {/* Nama Akun & Nomor / Identitas */}
                  <div className="mt-3">
                    <p className="font-display text-base sm:text-lg font-bold text-white tracking-tight group-hover:text-emerald-300 transition-colors truncate">
                      {a.name}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {LABEL_AKUN[a.type]} • Saldo awal: {formatUang(a.saldoAwal)}
                    </p>
                  </div>
                </div>

                {/* Bagian Bawah Kartu: Saldo Utama & Action Buttons */}
                <div className="mt-6 pt-3 border-t border-white/[0.08]">
                  <p className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                    Saldo Tersedia
                  </p>
                  <p className="tnum font-display text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5 truncate" title={formatUang(saldo)}>
                    {formatUang(saldo)}
                  </p>

                  <div className="mt-3.5 flex items-center justify-between gap-1.5 pt-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMulaiTransfer(a.id)}
                        title="Transfer dari dompet ini"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                      >
                        <ISwap size={14} /> Transfer
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditAkun(a)}
                        title="Ubah nama atau sesuaikan saldo"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                      >
                        <IPencil size={14} /> Sesuaikan
                      </button>
                    </div>

                    <TombolIkon
                      label={`Hapus ${a.name}`}
                      varian="bahaya"
                      onClick={async () => {
                        if (!confirm(`Hapus penyimpanan "${a.name}"?`)) return;
                        try {
                          await fund.hapusAkun(a.id);
                          if (filterAkunId === a.id) setFilterAkunId(null);
                        } catch (err) {
                          alert(err instanceof Error ? err.message : "Gagal menghapus dompet.");
                        }
                      }}
                    >
                      <ITrash size={15} />
                    </TombolIkon>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bagian Riwayat Mutasi Dompet */}
      <Card indeks={5}>
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <span>Mutasi Transaksi</span>
              {filterAkunId ? (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  {fund.petaAkun.get(filterAkunId)?.name}
                </span>
              ) : (
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-400">
                  Semua Dompet
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400">
              {filterAkunId
                ? `Menampilkan riwayat uang masuk, keluar, dan transfer pada dompet ini`
                : `Menampilkan transaksi terbaru lintas semua penyimpanan saldo`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterAkunId(null)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                filterAkunId === null
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "bg-slate-800/80 text-slate-400 hover:text-white"
              }`}
            >
              Semua
            </button>
            {fund.accounts.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setFilterAkunId(a.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  filterAkunId === a.id
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30"
                    : "bg-slate-800/80 text-slate-400 hover:text-white"
                }`}
              >
                {a.name}
              </button>
            ))}
          </div>
        </div>

        {transaksiTerkait.length === 0 ? (
          <Kosong
            ikon={<IWallet size={32} />}
            teks={
              filterAkunId
                ? "Belum ada catatan mutasi transaksi pada dompet ini."
                : "Belum ada transaksi sama sekali."
            }
            aksi={
              <Link href="/transaksi">
                <Tombol kecil>
                  <IPlus size={16} /> Catat Transaksi
                </Tombol>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {transaksiTerkait.map((t) => {
              const kat = fund.petaKategori.get(t.kategoriId);
              const akun = fund.petaAkun.get(t.akunId);

              const isIncome = t.type === "income";
              const isTransfer =
                t.catatan.includes("Transfer") ||
                t.catatan.includes("→ keluar") ||
                t.catatan.includes("→ masuk");

              return (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${kat?.color ?? "#64748b"}20`,
                        color: kat?.color ?? "#64748b",
                      }}
                    >
                      <KatIcon name={kat?.icon ?? "keluar"} size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-100 text-sm truncate">
                        {t.catatan || kat?.name || "Transaksi"}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {formatTanggal(t.tanggal)} • <span>{akun?.name ?? "Akun"}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`tnum font-bold text-sm ${
                        isIncome
                          ? "text-emerald-400"
                          : isTransfer
                          ? "text-blue-400"
                          : "text-rose-400"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatUang(t.jumlah)}
                    </p>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">
                      {isTransfer ? "Transfer" : isIncome ? "Masuk" : "Keluar"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Modal Tambah Dompet Baru */}
      {bukaTambah && (
        <ModalTambahDompet
          onTutup={() => setBukaTambah(false)}
          onSelesai={() => setBukaTambah(false)}
        />
      )}

      {/* Modal Edit / Penyesuaian Saldo */}
      {editAkun && (
        <ModalUbahDompet
          akun={editAkun}
          onTutup={() => setEditAkun(null)}
          onSelesai={() => setEditAkun(null)}
        />
      )}

      {/* Modal Transfer Antar Saldo */}
      {bukaTransfer && (
        <ModalTransferDompet
          akunAwalId={transferDari}
          onTutup={() => setBukaTransfer(false)}
          onSelesai={() => setBukaTransfer(false)}
        />
      )}
    </div>
  );
}

function ModalTambahDompet({
  onTutup,
  onSelesai,
}: {
  onTutup: () => void;
  onSelesai: () => void;
}) {
  const fund = useFund();
  const [nama, setNama] = useState("");
  const [tipe, setTipe] = useState<TipeAkun>("bank");
  const [saldoAwalStr, setSaldoAwalStr] = useState("");
  const [galat, setGalat] = useState("");
  const [loading, setLoading] = useState(false);

  function pilihPreset(preset: { name: string; type: TipeAkun }) {
    setNama(preset.name);
    setTipe(preset.type);
  }

  async function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!nama.trim()) {
      setGalat("Nama penyimpanan saldo wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      await fund.tambahAkun({
        name: nama.trim(),
        type: tipe,
        saldoAwal: parseRp(saldoAwalStr),
      });
      onSelesai();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan akun.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal judul="Tambah Penyimpanan Saldo" onTutup={onTutup}>
      {/* Tombol Cepat Preset */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-slate-300 mb-2">Pilih Cepat / Populer:</p>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          {PRESET_DOMPET.map((p) => {
            const terpilih = nama === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => pilihPreset(p)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  terpilih
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-sm"
                    : "border border-white/10 bg-slate-900/60 text-slate-300 hover:border-white/20 hover:text-white"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSimpan} className="grid gap-3.5" noValidate>
        <Field label="Nama Dompet / Rekening / Kartu" error={galat && !nama.trim() ? galat : undefined}>
          <Input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth: Kartu Debit Mandiri, DANA, GoPay"
            maxLength={40}
            required
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Jenis Penyimpanan">
            <Select value={tipe} onChange={(e) => setTipe(e.target.value as TipeAkun)}>
              {(Object.keys(LABEL_AKUN) as TipeAkun[]).map((t) => (
                <option key={t} value={t}>
                  {LABEL_AKUN[t]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Saldo Awal (Rp)">
            <InputRupiah
              value={saldoAwalStr}
              onChange={(e) => setSaldoAwalStr(e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>

        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Menyimpan..." : "Simpan Penyimpanan"}
        </Tombol>
      </form>
    </Modal>
  );
}

function ModalUbahDompet({
  akun,
  onTutup,
  onSelesai,
}: {
  akun: Akun;
  onTutup: () => void;
  onSelesai: () => void;
}) {
  const fund = useFund();
  const [nama, setNama] = useState(akun.name);
  const [tipe, setTipe] = useState<TipeAkun>(akun.type);
  const [saldoAwalStr, setSaldoAwalStr] = useState(
    akun.saldoAwal > 0 ? formatRibuan(akun.saldoAwal) : ""
  );
  const [galat, setGalat] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!nama.trim()) {
      setGalat("Nama penyimpanan saldo wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      await fund.ubahAkun(akun.id, {
        name: nama.trim(),
        type: tipe,
        saldoAwal: parseRp(saldoAwalStr),
      });
      onSelesai();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal memperbarui akun.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal judul={`Ubah Dompet: ${akun.name}`} onTutup={onTutup}>
      <form onSubmit={handleSimpan} className="grid gap-3.5" noValidate>
        <Field label="Nama Dompet / Rekening" error={galat && !nama.trim() ? galat : undefined}>
          <Input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth: Kartu Debit BCA"
            maxLength={40}
            required
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Jenis Penyimpanan">
            <Select value={tipe} onChange={(e) => setTipe(e.target.value as TipeAkun)}>
              {(Object.keys(LABEL_AKUN) as TipeAkun[]).map((t) => (
                <option key={t} value={t}>
                  {LABEL_AKUN[t]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Saldo Awal (Rp)">
            <InputRupiah
              value={saldoAwalStr}
              onChange={(e) => setSaldoAwalStr(e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>

        <p className="text-[11px] text-slate-400 bg-slate-900/50 p-2.5 rounded-xl border border-white/5">
          💡 <b>Info:</b> Mengubah saldo awal akan menyesuaikan total saldo berjalan dompet ini secara otomatis tanpa menghapus riwayat transaksi lama.
        </p>

        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Menyimpan..." : "Simpan Perubahan"}
        </Tombol>
      </form>
    </Modal>
  );
}

function ModalTransferDompet({
  akunAwalId,
  onTutup,
  onSelesai,
}: {
  akunAwalId?: string;
  onTutup: () => void;
  onSelesai: () => void;
}) {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [dariAkun, setDariAkun] = useState(
    akunAwalId || (fund.accounts[0]?.id ?? "")
  );
  const [keAkun, setKeAkun] = useState(
    fund.accounts.find((a) => a.id !== (akunAwalId || fund.accounts[0]?.id))?.id ?? ""
  );
  const [jumlahStr, setJumlahStr] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleKirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");

    const nominal = parseRp(jumlahStr);
    if (!nominal || nominal <= 0) {
      setGalat("Nominal transfer harus lebih dari Rp0.");
      return;
    }
    if (!dariAkun || !keAkun || dariAkun === keAkun) {
      setGalat("Pilih dua dompet penyimpanan yang berbeda.");
      return;
    }

    setLoading(true);
    try {
      await fund.transfer(dariAkun, keAkun, nominal, tanggal, catatan);
      onSelesai();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal melakukan transfer.");
    } finally {
      setLoading(false);
    }
  }

  const saldoDari = fund.saldoPerAkun.get(dariAkun) ?? 0;

  return (
    <Modal judul="Transfer Antar Saldo" onTutup={onTutup}>
      <form onSubmit={handleKirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Dari Dompet (Sumber)">
            <Select value={dariAkun} onChange={(e) => setDariAkun(e.target.value)}>
              {fund.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Ke Dompet (Tujuan)">
            <Select value={keAkun} onChange={(e) => setKeAkun(e.target.value)}>
              {fund.accounts
                .filter((a) => a.id !== dariAkun)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})
                  </option>
                ))}
            </Select>
          </Field>
        </div>

        <Field label="Nominal Transfer (Rp)" error={galat && !parseRp(jumlahStr) ? galat : undefined}>
          <InputRupiah
            value={jumlahStr}
            onChange={(e) => setJumlahStr(e.target.value)}
            placeholder="cth: 100.000"
            required
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Tanggal">
            <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </Field>

          <Field label="Catatan (opsional)">
            <Input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="cth: Top-Up DANA dari Mandiri"
              maxLength={80}
            />
          </Field>
        </div>

        {saldoDari < parseRp(jumlahStr) && parseRp(jumlahStr) > 0 && (
          <p className="text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl">
            ⚠️ Perhatian: Nominal transfer melebihi sisa saldo dompet asal ({formatUang(saldoDari)}). Saldo dompet asal akan menjadi minus.
          </p>
        )}

        {galat && parseRp(jumlahStr) ? (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Memproses Transfer..." : "Kirim Transfer"}
        </Tombol>
      </form>
    </Modal>
  );
}
