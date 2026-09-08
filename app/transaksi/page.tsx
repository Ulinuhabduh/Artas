"use client";

import { useMemo, useState } from "react";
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
  KatIcon,
  IPlus,
  IPencil,
  ITrash,
  IReceipt,
  IRepeat,
  ICheck,
} from "@/components/icons";
import { formatRibuan, formatTanggal, hariIni, parseRp } from "@/lib/format";
import type {
  FrekuensiRutin,
  TipeTransaksi,
  Transaksi,
  TransaksiBerulang,
} from "@/lib/types";

type TabHalaman = "riwayat" | "rutin";
type TabForm = "expense" | "income" | "transfer";

export default function TransaksiPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [tabHalaman, setTabHalaman] = useState<TabHalaman>("riwayat");

  // Riwayat search & filter
  const [q, setQ] = useState("");
  const [filterKat, setFilterKat] = useState("");
  const [filterAkun, setFilterAkun] = useState("");
  const [bukaTrx, setBukaTrx] = useState(false);
  const [editTrxId, setEditTrxId] = useState<string | null>(null);

  // Rutin modal & edit
  const [bukaRutin, setBukaRutin] = useState(false);
  const [editRutinItem, setEditRutinItem] = useState<TransaksiBerulang | null>(null);
  const [pesanSukses, setPesanSukses] = useState("");

  const hasilTrx = useMemo(() => {
    const k = q.toLowerCase();
    return fund.transactions.filter((t) => {
      if (filterKat && t.kategoriId !== filterKat) return false;
      if (filterAkun && t.akunId !== filterAkun) return false;
      if (!k) return true;
      const kat = fund.petaKategori.get(t.kategoriId)?.name.toLowerCase() ?? "";
      return (
        kat.includes(k) ||
        t.catatan.toLowerCase().includes(k) ||
        t.jumlah.toString().includes(k)
      );
    });
  }, [fund.transactions, fund.petaKategori, q, filterKat, filterAkun]);

  // Ringkasan rutin
  const ringkasanRutin = useMemo(() => {
    let estimasiKeluar = 0;
    let estimasiMasuk = 0;
    let aktifCount = 0;

    for (const r of fund.recurring) {
      if (!r.aktif) continue;
      aktifCount++;
      // Normalisasi estimasi bulanan sederhana
      let faktor = 1;
      if (r.frekuensi === "harian") faktor = 30;
      else if (r.frekuensi === "mingguan") faktor = 4;
      else if (r.frekuensi === "tahunan") faktor = 1 / 12;

      const nominalBulanan = r.jumlah * faktor;
      if (r.tipe === "income") estimasiMasuk += nominalBulanan;
      else estimasiKeluar += nominalBulanan;
    }

    return { estimasiKeluar, estimasiMasuk, aktifCount };
  }, [fund.recurring]);

  const handleCatatRutin = async (r: TransaksiBerulang) => {
    await fund.catatTransaksiRutin(r.id);
    setPesanSukses(`Transaksi "${r.nama}" berhasil dicatat ke pembukuan kas.`);
    setTimeout(() => setPesanSukses(""), 4000);
  };

  const bulanIniStr = new Date().toISOString().slice(0, 7);

  return (
    <div className="space-y-4 sm:space-y-6">
      <JudulHalaman
        judul="Transaksi"
        sub={
          tabHalaman === "riwayat"
            ? `${hasilTrx.length} dari ${fund.transactions.length} riwayat transaksi`
            : `${fund.recurring.length} langganan & tagihan rutin terjadwal`
        }
        aksi={
          tabHalaman === "riwayat" ? (
            <Tombol
              onClick={() => {
                setEditTrxId(null);
                setBukaTrx(true);
              }}
            >
              <IPlus size={18} /> Tambah Transaksi
            </Tombol>
          ) : (
            <Tombol
              onClick={() => {
                setEditRutinItem(null);
                setBukaRutin(true);
              }}
            >
              <IPlus size={18} /> Tambah Tagihan Rutin
            </Tombol>
          )
        }
      />

      {/* Switcher Tab Utama: Riwayat vs Tagihan Rutin */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2">
        <button
          type="button"
          onClick={() => setTabHalaman("riwayat")}
          className={`flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            tabHalaman === "riwayat"
              ? "bg-emerald-500 font-bold text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.3)]"
              : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <IReceipt size={17} />
          <span>Semua Transaksi</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] ${
              tabHalaman === "riwayat"
                ? "bg-slate-950/20 text-slate-950 font-black"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {fund.transactions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTabHalaman("rutin")}
          className={`flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            tabHalaman === "rutin"
              ? "bg-emerald-500 font-bold text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.3)]"
              : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <IRepeat size={17} />
          <span>Tagihan & Langganan Rutin</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] ${
              tabHalaman === "rutin"
                ? "bg-slate-950/20 text-slate-950 font-black"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {fund.recurring.length}
          </span>
        </button>
      </div>

      {pesanSukses && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-xs font-semibold text-emerald-300">
          ✓ {pesanSukses}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAMPILAN 1: RIWAYAT TRANSAKSI                            */}
      {/* ======================================================== */}
      {tabHalaman === "riwayat" && (
        <>
          <Card className="mb-3.5 sm:mb-4 !p-2.5 sm:!p-4" indeks={0}>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <Input
                  aria-label="Cari transaksi"
                  placeholder="Cari kategori / catatan / nominal…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-2">
                <Select
                  aria-label="Filter kategori"
                  value={filterKat}
                  onChange={(e) => setFilterKat(e.target.value)}
                >
                  <option value="">Semua kategori</option>
                  {fund.categories.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter akun"
                  value={filterAkun}
                  onChange={(e) => setFilterAkun(e.target.value)}
                >
                  <option value="">Semua akun</option>
                  {fund.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </Card>

          {hasilTrx.length === 0 ? (
            <Kosong
              ikon={<IReceipt size={32} />}
              teks="Tidak ada transaksi yang cocok. Tambah yang baru yuk."
              aksi={
                <Tombol
                  kecil
                  onClick={() => {
                    setEditTrxId(null);
                    setBukaTrx(true);
                  }}
                >
                  <IPlus size={16} /> Tambah transaksi
                </Tombol>
              }
            />
          ) : (
            <Card className="!p-0 overflow-hidden" indeks={1}>
              <ul className="divide-y divide-white/[0.06]">
                {hasilTrx.slice(0, 250).map((t) => {
                  const kat = fund.petaKategori.get(t.kategoriId);
                  const akun = fund.petaAkun.get(t.akunId);
                  return (
                    <li
                      key={t.id}
                      className="anim-item flex items-center justify-between gap-2.5 px-3 py-3 transition-colors duration-150 hover:bg-white/[0.02] sm:gap-4 sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
                          style={{
                            background: `${kat?.color ?? "#64748b"}25`,
                            color: kat?.color ?? "#64748b",
                          }}
                        >
                          <KatIcon name={kat?.icon ?? ""} size={19} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1.5 sm:justify-start">
                            <p className="truncate text-sm font-bold text-white">
                              {kat?.name ?? "-"}
                            </p>
                            <p
                              className={`tnum text-sm font-bold sm:hidden shrink-0 ${
                                t.type === "income"
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              }`}
                            >
                              {t.type === "income" ? "+" : "−"}
                              {formatUang(t.jumlah)}
                            </p>
                          </div>
                          <p className="truncate text-[11px] sm:text-xs text-slate-400">
                            {formatTanggal(t.tanggal)} • {akun?.name ?? "-"}
                            {t.catatan ? ` • ${t.catatan}` : ""}
                          </p>
                        </div>
                      </div>

                      <p
                        className={`tnum hidden shrink-0 text-sm font-bold sm:block ${
                          t.type === "income"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {t.type === "income" ? "+" : "−"}
                        {formatUang(t.jumlah)}
                      </p>

                      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditTrxId(t.id);
                            setBukaTrx(true);
                          }}
                          aria-label={`Ubah transaksi ${kat?.name ?? ""}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-emerald-400 transition-colors hover:bg-emerald-500/15 active:scale-95 sm:min-h-[44px] sm:min-w-[44px] cursor-pointer"
                        >
                          <IPencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm("Hapus transaksi ini?")) {
                              fund.hapusTransaksi(t.id);
                            }
                          }}
                          aria-label={`Hapus transaksi ${kat?.name ?? ""}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-rose-400 transition-colors hover:bg-rose-500/15 active:scale-95 sm:min-h-[44px] sm:min-w-[44px] cursor-pointer"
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
        </>
      )}

      {/* ======================================================== */}
      {/* TAMPILAN 2: TAGIHAN & LANGGANAN RUTIN                    */}
      {/* ======================================================== */}
      {tabHalaman === "rutin" && (
        <div className="space-y-4">
          {/* Ringkasan Estimasi Bulanan */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] p-4 backdrop-blur-xl">
              <span className="text-xs font-semibold text-rose-300">
                Estimasi Pengeluaran Rutin / Bulan
              </span>
              <p className="tnum mt-1 font-display text-xl sm:text-2xl font-black text-white">
                {formatUang(Math.round(ringkasanRutin.estimasiKeluar))}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {ringkasanRutin.aktifCount} langganan aktif tercatat
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] p-4 backdrop-blur-xl">
              <span className="text-xs font-semibold text-emerald-300">
                Estimasi Pemasukan Rutin / Bulan
              </span>
              <p className="tnum mt-1 font-display text-xl sm:text-2xl font-black text-white">
                {formatUang(Math.round(ringkasanRutin.estimasiMasuk))}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Gaji, dividen, atau pemasukan tetap berulang
              </p>
            </div>
          </div>

          {/* Daftar Langganan */}
          {fund.recurring.length === 0 ? (
            <Kosong
              ikon={<IRepeat size={36} />}
              teks="Belum ada transaksi berulang. Catat langganan Netflix, Spotify, BPJS, Wi-Fi, atau gaji bulanan agar tidak lupa."
              aksi={
                <Tombol
                  kecil
                  onClick={() => {
                    setEditRutinItem(null);
                    setBukaRutin(true);
                  }}
                >
                  <IPlus size={16} /> Buat Tagihan Rutin
                </Tombol>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {fund.recurring.map((r, i) => {
                const kat = fund.petaKategori.get(r.kategoriId);
                const akun = fund.petaAkun.get(r.akunId);
                const sudahDicatatBulanIni =
                  r.terakhirDicatat && r.terakhirDicatat.startsWith(bulanIniStr);

                return (
                  <Card
                    key={r.id}
                    indeks={i}
                    className={`flex flex-col justify-between transition-all ${
                      !r.aktif ? "opacity-60 grayscale-[40%]" : ""
                    }`}
                  >
                    <div>
                      {/* Baris Atas */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              background: `${kat?.color ?? "#64748b"}25`,
                              color: kat?.color ?? "#64748b",
                            }}
                          >
                            <KatIcon name={kat?.icon ?? ""} size={19} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-white truncate">
                              {r.nama}
                            </h3>
                            <p className="text-[11px] text-slate-400 truncate">
                              {kat?.name ?? "-"} • {akun?.name ?? "-"}
                            </p>
                          </div>
                        </div>

                        {/* Switch Aktif & Action */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => fund.toggleAktifBerulang(r.id)}
                            title={
                              r.aktif
                                ? "Nonaktifkan tagihan rutin"
                                : "Aktifkan tagihan rutin"
                            }
                            className={`rounded-lg px-2 py-1 text-[10px] font-black cursor-pointer ${
                              r.aktif
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : "bg-slate-800 text-slate-400 border border-white/10"
                            }`}
                          >
                            {r.aktif ? "AKTIF" : "PAUSE"}
                          </button>
                          <TombolIkon
                            label={`Ubah tagihan ${r.nama}`}
                            varian="sukses"
                            onClick={() => {
                              setEditRutinItem(r);
                              setBukaRutin(true);
                            }}
                          >
                            <IPencil size={16} />
                          </TombolIkon>
                          <TombolIkon
                            label={`Hapus tagihan ${r.nama}`}
                            varian="bahaya"
                            onClick={() => {
                              if (confirm(`Hapus langganan rutin "${r.nama}"?`)) {
                                fund.hapusBerulang(r.id);
                              }
                            }}
                          >
                            <ITrash size={16} />
                          </TombolIkon>
                        </div>
                      </div>

                      {/* Info Nominal & Jadwal */}
                      <div className="mt-3.5 rounded-xl border border-white/[0.06] bg-slate-900/40 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">Nominal:</span>
                          <span
                            className={`tnum text-base font-bold ${
                              r.tipe === "income"
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {r.tipe === "income" ? "+" : "−"}
                            {formatUang(r.jumlah)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="rounded-md border border-white/10 bg-slate-800/80 px-2 py-0.5 font-semibold text-slate-300">
                            {r.frekuensi === "bulanan"
                              ? `Tiap tgl ${r.tanggalJatuhTempo}`
                              : r.frekuensi === "mingguan"
                                ? "Tiap minggu"
                                : r.frekuensi === "harian"
                                  ? "Tiap hari"
                                  : "Tiap tahun"}
                          </span>
                          {sudahDicatatBulanIni ? (
                            <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 font-semibold">
                              ✓ Dicatat bulan ini ({r.terakhirDicatat})
                            </span>
                          ) : (
                            <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-amber-300 font-semibold">
                              Belum dicatat bulan ini
                            </span>
                          )}
                        </div>
                      </div>

                      {r.catatan && (
                        <p className="mt-2 text-xs text-slate-400 italic">
                          &quot;{r.catatan}&quot;
                        </p>
                      )}
                    </div>

                    {/* Tombol Catat Instan */}
                    <div className="mt-3 pt-3 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => handleCatatRutin(r)}
                        className="w-full flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-300 transition-all cursor-pointer active:scale-98"
                      >
                        <IPlus size={15} /> Catat ke Transaksi Sekarang
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal Transaksi Biasa */}
      {bukaTrx && (
        <FormTransaksi
          editData={
            editTrxId
              ? fund.transactions.find((t) => t.id === editTrxId) ?? null
              : null
          }
          onTutup={() => {
            setBukaTrx(false);
            setEditTrxId(null);
          }}
        />
      )}

      {/* Modal Tagihan Rutin */}
      {bukaRutin && (
        <ModalFormRutin
          item={editRutinItem}
          onTutup={() => {
            setBukaRutin(false);
            setEditRutinItem(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================================
// MODAL FORM TRANSAKSI BIASA
// ==========================================================
function FormTransaksi({
  editData,
  onTutup,
}: {
  editData: Transaksi | null;
  onTutup: () => void;
}) {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [tab, setTab] = useState<TabForm>(
    editData ? editData.type : "expense"
  );
  const [tanggal, setTanggal] = useState(editData?.tanggal ?? hariIni());
  const [jumlahStr, setJumlahStr] = useState(
    editData ? formatRibuan(editData.jumlah) : ""
  );
  const [kategoriId, setKategoriId] = useState(editData?.kategoriId ?? "");
  const [akunId, setAkunId] = useState(
    editData?.akunId ?? fund.accounts[0]?.id ?? ""
  );
  const [dariAkun, setDariAkun] = useState(fund.accounts[0]?.id ?? "");
  const [keAkun, setKeAkun] = useState(
    fund.accounts[1]?.id ?? fund.accounts[0]?.id ?? ""
  );
  const [catatan, setCatatan] = useState(editData?.catatan ?? "");
  const [galat, setGalat] = useState("");
  const [simpan, setSimpan] = useState(false);

  const katTampil = fund.categories.filter((k) =>
    editData ? k.type === editData.type : tab === "transfer" ? true : k.type === tab
  );

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const jumlah = parseRp(jumlahStr);
    if (!jumlah || jumlah <= 0) {
      setGalat("Nominal harus lebih dari Rp0.");
      return;
    }
    if (tab === "transfer" && !editData) {
      if (!dariAkun || !keAkun || dariAkun === keAkun) {
        setGalat("Pilih dua akun yang berbeda.");
        return;
      }
      setSimpan(true);
      try {
        await fund.transfer(dariAkun, keAkun, jumlah, tanggal, catatan);
        onTutup();
      } finally {
        setSimpan(false);
      }
      return;
    }
    const tipeEfektif: TipeTransaksi = editData
      ? editData.type
      : (tab as TipeTransaksi);
    if (!kategoriId) {
      setGalat("Pilih kategori dulu.");
      return;
    }
    if (!akunId) {
      setGalat("Pilih akun dulu.");
      return;
    }
    setSimpan(true);
    try {
      if (editData) {
        await fund.ubahTransaksi(editData.id, {
          tanggal,
          type: tipeEfektif,
          jumlah,
          kategoriId,
          akunId,
          catatan,
        });
      } else {
        await fund.tambahTransaksi({
          tanggal,
          type: tipeEfektif,
          jumlah,
          kategoriId,
          akunId,
          catatan,
        });
      }
      onTutup();
    } finally {
      setSimpan(false);
    }
  }

  return (
    <Modal
      judul={editData ? "Ubah transaksi" : "Tambah transaksi"}
      onTutup={onTutup}
    >
      {!editData ? (
        <div
          className="mb-3.5 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1 text-xs sm:text-sm font-bold"
          role="tablist"
          aria-label="Jenis transaksi"
        >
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
                onClick={() => {
                  setTab(t);
                  setGalat("");
                }}
                className={`min-h-[42px] cursor-pointer rounded-lg py-2 px-1 text-center truncate tracking-tight transition-all duration-200 ${cls}`}
              >
                {t === "expense"
                  ? "− Keluar"
                  : t === "income"
                    ? "+ Masuk"
                    : "⇄ Transfer"}
              </button>
            );
          })}
        </div>
      ) : null}

      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal">
            <Input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              required
            />
          </Field>
          <Field
            label="Nominal (Rp)"
            error={galat && !parseRp(jumlahStr) ? galat : undefined}
          >
            <InputRupiah
              placeholder="0"
              value={jumlahStr}
              onChange={(e) => setJumlahStr(e.target.value)}
              required
            />
          </Field>
        </div>

        {tab === "transfer" && !editData ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dari akun">
              <Select
                value={dariAkun}
                onChange={(e) => setDariAkun(e.target.value)}
              >
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Ke akun">
              <Select
                value={keAkun}
                onChange={(e) => setKeAkun(e.target.value)}
              >
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori">
              <Select
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
              >
                <option value="">— pilih —</option>
                {katTampil.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Akun">
              <Select
                value={akunId}
                onChange={(e) => setAkunId(e.target.value)}
              >
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (
                    {formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        <Field label="Catatan (opsional)">
          <Input
            placeholder="cth: makan siang bersama tim"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            maxLength={120}
          />
        </Field>

        {jumlahStr ? (
          <div className="rounded-xl border border-white/[0.06] bg-slate-900/50 px-3.5 py-2">
            <p className="tnum text-xs text-slate-400">
              Pratinjau nominal:{" "}
              <b className="font-bold text-emerald-400">
                {formatUang(parseRp(jumlahStr))}
              </b>
            </p>
          </div>
        ) : null}

        {galat && parseRp(jumlahStr) ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300"
          >
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={simpan}>
          {simpan
            ? "Menyimpan…"
            : editData
              ? "Simpan perubahan"
              : "Simpan Transaksi"}
        </Tombol>
      </form>
    </Modal>
  );
}

// ==========================================================
// MODAL FORM TRANSAKSI RUTIN & BERULANG
// ==========================================================
function ModalFormRutin({
  item,
  onTutup,
}: {
  item: TransaksiBerulang | null;
  onTutup: () => void;
}) {
  const fund = useFund();

  const [nama, setNama] = useState(item?.nama ?? "");
  const [tipe, setTipe] = useState<TipeTransaksi>(item?.tipe ?? "expense");
  const [jumlahStr, setJumlahStr] = useState(
    item ? formatRibuan(item.jumlah) : ""
  );
  const [frekuensi, setFrekuensi] = useState<FrekuensiRutin>(
    item?.frekuensi ?? "bulanan"
  );
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState<number>(
    item?.tanggalJatuhTempo ?? 5
  );
  const [kategoriId, setKategoriId] = useState(item?.kategoriId ?? "");
  const [akunId, setAkunId] = useState(
    item?.akunId ?? fund.accounts[0]?.id ?? ""
  );
  const [catatan, setCatatan] = useState(item?.catatan ?? "");
  const [galat, setGalat] = useState("");

  const katTampil = fund.categories.filter((k) => k.type === tipe);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalat("");

    const jumlah = parseRp(jumlahStr);
    if (!nama.trim()) {
      setGalat("Nama langganan atau tagihan wajib diisi.");
      return;
    }
    if (!jumlah || jumlah <= 0) {
      setGalat("Nominal harus lebih besar dari Rp0.");
      return;
    }
    if (!kategoriId) {
      setGalat("Pilih kategori tagihan.");
      return;
    }
    if (!akunId) {
      setGalat("Pilih akun dompet.");
      return;
    }

    if (item) {
      await fund.ubahBerulang(item.id, {
        nama: nama.trim(),
        tipe,
        jumlah,
        kategoriId,
        akunId,
        frekuensi,
        tanggalJatuhTempo: Number(tanggalJatuhTempo),
        aktif: item.aktif,
        catatan: catatan.trim() || undefined,
        terakhirDicatat: item.terakhirDicatat,
      });
    } else {
      await fund.tambahBerulang({
        nama: nama.trim(),
        tipe,
        jumlah,
        kategoriId,
        akunId,
        frekuensi,
        tanggalJatuhTempo: Number(tanggalJatuhTempo),
        aktif: true,
        catatan: catatan.trim() || undefined,
      });
    }

    onTutup();
  };

  return (
    <Modal
      judul={item ? `Ubah Tagihan ${item.nama}` : "Tambah Langganan & Tagihan Rutin"}
      onTutup={onTutup}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        )}

        {/* Segmented Tipe */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTipe("expense");
              setKategoriId("");
            }}
            className={`min-h-[40px] rounded-xl border p-2 text-xs font-bold transition-all cursor-pointer ${
              tipe === "expense"
                ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                : "border-white/10 bg-slate-900/40 text-slate-400 hover:border-white/20"
            }`}
          >
            − Pengeluaran Rutin (Langganan/Tagihan)
          </button>
          <button
            type="button"
            onClick={() => {
              setTipe("income");
              setKategoriId("");
            }}
            className={`min-h-[40px] rounded-xl border p-2 text-xs font-bold transition-all cursor-pointer ${
              tipe === "income"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-white/10 bg-slate-900/40 text-slate-400 hover:border-white/20"
            }`}
          >
            + Pemasukan Rutin (Gaji/Dividen)
          </button>
        </div>

        {/* Nama Tagihan */}
        <Field label="Nama Langganan / Tagihan">
          <Input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth: Netflix Premium, Wi-Fi Indihome, BPJS, Kosan"
            maxLength={60}
          />
        </Field>

        {/* Nominal & Frekuensi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Nominal (Rp)">
            <InputRupiah
              placeholder="0"
              value={jumlahStr}
              onChange={(e) => setJumlahStr(e.target.value)}
            />
          </Field>
          <Field label="Frekuensi">
            <Select
              value={frekuensi}
              onChange={(e) => setFrekuensi(e.target.value as FrekuensiRutin)}
            >
              <option value="bulanan">Bulanan</option>
              <option value="mingguan">Mingguan</option>
              <option value="harian">Harian</option>
              <option value="tahunan">Tahunan</option>
            </Select>
          </Field>
        </div>

        {/* Tanggal Jatuh Tempo */}
        {frekuensi === "bulanan" && (
          <Field label="Tanggal Jatuh Tempo Tiap Bulan (Hari ke- 1 s/d 31)">
            <Input
              type="number"
              min={1}
              max={31}
              value={tanggalJatuhTempo}
              onChange={(e) => setTanggalJatuhTempo(Number(e.target.value))}
            />
          </Field>
        )}

        {/* Kategori & Akun */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Kategori">
            <Select
              value={kategoriId}
              onChange={(e) => setKategoriId(e.target.value)}
            >
              <option value="">— pilih kategori —</option>
              {katTampil.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Akun Default">
            <Select
              value={akunId}
              onChange={(e) => setAkunId(e.target.value)}
            >
              {fund.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {/* Catatan */}
        <Field label="Catatan (Opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: Pembayaran otomatis tiap tanggal 25"
          />
        </Field>

        <div className="mt-5 flex gap-2 justify-end">
          <Tombol varian="kedua" type="button" onClick={onTutup}>
            Batal
          </Tombol>
          <Tombol type="submit">
            <ICheck size={16} /> Simpan Tagihan
          </Tombol>
        </div>
      </form>
    </Modal>
  );
}
