"use client";

import { useMemo, useState } from "react";
import { useFund } from "@/hooks/useFund";
import { useDompetHarian } from "@/hooks/useDompetHarian";
import { usePrivacy } from "@/lib/privacy";
import {
  Field,
  Input,
  InputRupiah,
  JudulHalaman,
  Modal,
  Select,
  Tombol,
  TombolIkon,
} from "@/components/ui";
import {
  IAlert,
  IBanknote,
  ICard,
  IPencil,
  IPlus,
  ISmartphone,
  ISwap,
  ITrash,
  IWallet,
} from "@/components/icons";
import { formatRibuan, hariIni, parseRp } from "@/lib/format";
import { getAccountTheme, PRESET_DOMPET } from "@/lib/accountUtils";
import { LABEL_AKUN, type Akun, type TipeAkun } from "@/lib/types";

export default function DompetPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const { ids: idDompetHarian, toggle: toggleDompetHarian } = useDompetHarian();

  const [bukaTambah, setBukaTambah] = useState(false);
  const [editAkun, setEditAkun] = useState<Akun | null>(null);
  const [bukaTransfer, setBukaTransfer] = useState(false);
  const [transferDari, setTransferDari] = useState<string>("");

  const ringkasTipe = useMemo(() => {
    let bank = 0;
    let ewallet = 0;
    let cash = 0;
    let lainnya = 0;

    for (const a of fund.accounts) {
      const s = fund.saldoPerAkun.get(a.id) ?? 0;
      if (a.type === "bank") bank += s;
      else if (a.type === "ewallet") ewallet += s;
      else if (a.type === "cash") cash += s;
      else lainnya += s;
    }

    return { bank, ewallet, cash, lainnya };
  }, [fund.accounts, fund.saldoPerAkun]);

  function handleMulaiTransfer(asalId?: string) {
    if (asalId) setTransferDari(asalId);
    else if (fund.accounts.length > 0) setTransferDari(fund.accounts[0].id);
    setBukaTransfer(true);
  }

  return (
    <div className="space-y-5">
      <JudulHalaman
        judul="Dompet"
        sub="Semua saldo di satu tempat"
        aksi={
          <>
            {fund.accounts.length >= 2 ? (
              <Tombol varian="kedua" onClick={() => handleMulaiTransfer()}>
                <ISwap size={18} /> Transfer
              </Tombol>
            ) : null}
            <Tombol onClick={() => setBukaTambah(true)}>
              <IPlus size={18} /> Tambah dompet
            </Tombol>
          </>
        }
      />

      {/* Ringkasan saldo */}
      <section className="anim-item rounded-2xl border border-slate-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total saldo</p>
        <p className="tnum mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {formatUang(fund.totalSaldo)}
        </p>
        <p className="mt-1.5 text-sm text-slate-500">{fund.accounts.length} dompet terdaftar</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
          <span className="tnum inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700">
            <ICard size={14} /> Bank {formatUang(ringkasTipe.bank)}
          </span>
          <span className="tnum inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-1 text-cyan-700">
            <ISmartphone size={14} /> E-Wallet {formatUang(ringkasTipe.ewallet)}
          </span>
          <span className="tnum inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
            <IBanknote size={14} /> Tunai {formatUang(ringkasTipe.cash)}
          </span>
          {ringkasTipe.lainnya !== 0 ? (
            <span className="tnum inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
              <IWallet size={14} /> Lainnya {formatUang(ringkasTipe.lainnya)}
            </span>
          ) : null}
        </div>
      </section>

      {/* Daftar dompet */}
      <section>
        <div className="mb-3">
          <h2 className="font-display text-base font-bold text-slate-900">Dompet kamu</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Centang dompet yang dipakai harian agar sisa uangnya tampil di Dasbor.
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
          {fund.accounts.map((a, idx) => {
            const saldo = fund.saldoPerAkun.get(a.id) ?? 0;
            const theme = getAccountTheme(a.name, a.type);
            const dipakaiHarian = idDompetHarian.includes(a.id);
            return (
              <div
                key={a.id}
                className={`flex items-center gap-2.5 px-3.5 py-3 transition-colors sm:gap-3 sm:px-5 ${idx > 0 ? "border-t border-slate-100" : ""} ${dipakaiHarian ? "bg-emerald-50/50" : ""}`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${theme.iconBg}`}>
                  {theme.iconType === "bank" ? (
                    <ICard size={19} />
                  ) : theme.iconType === "ewallet" ? (
                    <ISmartphone size={19} />
                  ) : theme.iconType === "cash" ? (
                    <IBanknote size={19} />
                  ) : (
                    <IWallet size={19} />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{a.name}</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <label className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={dipakaiHarian}
                        onChange={() => toggleDompetHarian(a.id)}
                        aria-label={`Jadikan ${a.name} dompet harian`}
                        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                      />
                      Harian
                    </label>
                    <span className="hidden text-slate-300 sm:inline" aria-hidden="true">•</span>
                    <span className="hidden truncate text-[11px] text-slate-500 sm:inline">{LABEL_AKUN[a.type]}</span>
                  </div>
                </div>

                <p className={`tnum shrink-0 text-sm font-bold ${saldo < 0 ? "text-rose-600" : "text-slate-900"}`}>
                  {formatUang(saldo)}
                </p>

                <div className="flex shrink-0 items-center">
                  <TombolIkon label={`Ubah ${a.name}`} varian="sukses" onClick={() => setEditAkun(a)}>
                    <IPencil size={16} />
                  </TombolIkon>
                  <TombolIkon
                    label={`Hapus ${a.name}`}
                    varian="bahaya"
                    onClick={async () => {
                      if (!confirm(`Hapus dompet "${a.name}"?`)) return;
                      try {
                        await fund.hapusAkun(a.id);
                      } catch (err) {
                        alert(err instanceof Error ? err.message : "Gagal menghapus dompet.");
                      }
                    }}
                  >
                    <ITrash size={16} />
                  </TombolIkon>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {bukaTambah ? (
        <ModalTambahDompet onTutup={() => setBukaTambah(false)} onSelesai={() => setBukaTambah(false)} />
      ) : null}

      {editAkun ? (
        <ModalUbahDompet akun={editAkun} onTutup={() => setEditAkun(null)} onSelesai={() => setEditAkun(null)} />
      ) : null}

      {bukaTransfer ? (
        <ModalTransferDompet
          akunAwalId={transferDari}
          onTutup={() => setBukaTransfer(false)}
          onSelesai={() => setBukaTransfer(false)}
        />
      ) : null}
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
      setGalat("Nama dompet wajib diisi.");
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
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan dompet.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal judul="Tambah dompet" onTutup={onTutup}>
      <div className="mb-4">
        <p className="mb-2 text-xs font-semibold text-slate-600">Pilih cepat</p>
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {PRESET_DOMPET.map((p) => {
            const terpilih = nama === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => pilihPreset(p)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  terpilih
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSimpan} className="grid gap-3.5" noValidate>
        <Field label="Nama dompet / rekening / kartu" error={galat && !nama.trim() ? galat : undefined}>
          <Input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth: Kartu Debit Mandiri, DANA, GoPay"
            maxLength={40}
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Jenis">
            <Select value={tipe} onChange={(e) => setTipe(e.target.value as TipeAkun)}>
              {(Object.keys(LABEL_AKUN) as TipeAkun[]).map((t) => (
                <option key={t} value={t}>{LABEL_AKUN[t]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Saldo awal (Rp)">
            <InputRupiah value={saldoAwalStr} onChange={(e) => setSaldoAwalStr(e.target.value)} placeholder="0" />
          </Field>
        </div>

        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Menyimpan…" : "Simpan dompet"}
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
  const [saldoAwalStr, setSaldoAwalStr] = useState(akun.saldoAwal > 0 ? formatRibuan(akun.saldoAwal) : "");
  const [galat, setGalat] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!nama.trim()) {
      setGalat("Nama dompet wajib diisi.");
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
      setGalat(err instanceof Error ? err.message : "Gagal memperbarui dompet.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal judul={`Ubah dompet: ${akun.name}`} onTutup={onTutup}>
      <form onSubmit={handleSimpan} className="grid gap-3.5" noValidate>
        <Field label="Nama dompet" error={galat && !nama.trim() ? galat : undefined}>
          <Input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={40} required />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Jenis">
            <Select value={tipe} onChange={(e) => setTipe(e.target.value as TipeAkun)}>
              {(Object.keys(LABEL_AKUN) as TipeAkun[]).map((t) => (
                <option key={t} value={t}>{LABEL_AKUN[t]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Saldo awal (Rp)">
            <InputRupiah value={saldoAwalStr} onChange={(e) => setSaldoAwalStr(e.target.value)} placeholder="0" />
          </Field>
        </div>

        <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
          Mengubah saldo awal akan menyesuaikan total saldo dompet ini tanpa menghapus riwayat transaksi.
        </p>

        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Menyimpan…" : "Simpan perubahan"}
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

  const [dariAkun, setDariAkun] = useState(akunAwalId || (fund.accounts[0]?.id ?? ""));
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
      setGalat("Pilih dua dompet yang berbeda.");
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
    <Modal judul="Transfer antar dompet" onTutup={onTutup}>
      <form onSubmit={handleKirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Dari dompet">
            <Select value={dariAkun} onChange={(e) => setDariAkun(e.target.value)}>
              {fund.accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})</option>
              ))}
            </Select>
          </Field>
          <Field label="Ke dompet">
            <Select value={keAkun} onChange={(e) => setKeAkun(e.target.value)}>
              {fund.accounts.filter((a) => a.id !== dariAkun).map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Nominal transfer (Rp)" error={galat && !parseRp(jumlahStr) ? galat : undefined}>
          <InputRupiah value={jumlahStr} onChange={(e) => setJumlahStr(e.target.value)} placeholder="cth: 100.000" required />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Tanggal">
            <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </Field>
          <Field label="Catatan (opsional)">
            <Input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="cth: top up DANA" maxLength={80} />
          </Field>
        </div>

        {saldoDari < parseRp(jumlahStr) && parseRp(jumlahStr) > 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <IAlert size={16} className="mt-0.5 shrink-0" />
            <span>Nominal melebihi saldo dompet asal ({formatUang(saldoDari)}). Saldo akan menjadi minus.</span>
          </div>
        ) : null}

        {galat && parseRp(jumlahStr) ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={loading}>
          {loading ? "Memproses…" : "Kirim transfer"}
        </Tombol>
      </form>
    </Modal>
  );
}
