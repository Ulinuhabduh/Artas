"use client";

import { useEffect, useMemo, useState } from "react";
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
  ICheck,
  IFilter,
  IPencil,
  IPlus,
  IReceipt,
  IRepeat,
  ISearch,
  ITrash,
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
type TampilanTransaksi = "kategori" | "tanggal";

interface GrupTampilan {
  id: string;
  items: Transaksi[];
  total: number;
  tipe?: TipeTransaksi;
  masuk: number;
  keluar: number;
}

export default function TransaksiPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [tabHalaman, setTabHalaman] = useState<TabHalaman>("riwayat");

  // Riwayat search & filter
  const [q, setQ] = useState("");
  const [filterKat, setFilterKat] = useState("");
  const [filterAkun, setFilterAkun] = useState("");
  const [tampilan, setTampilan] = useState<TampilanTransaksi>("kategori");
  const [bukaFilter, setBukaFilter] = useState(false);
  const [bukaTrx, setBukaTrx] = useState(false);
  const [editTrxId, setEditTrxId] = useState<string | null>(null);

  // Rutin modal & edit
  const [bukaRutin, setBukaRutin] = useState(false);
  const [editRutinItem, setEditRutinItem] = useState<TransaksiBerulang | null>(null);
  const [pesanSukses, setPesanSukses] = useState("");

  const filterAktif = Number(Boolean(filterKat)) + Number(Boolean(filterAkun));

  // Buka form otomatis dari tombol "Catat" (/#baru)
  useEffect(() => {
    const bukaDariHash = () => {
      if (window.location.hash !== "#baru") return;
      setTabHalaman("riwayat");
      setEditTrxId(null);
      setBukaTrx(true);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    bukaDariHash();
    window.addEventListener("hashchange", bukaDariHash);
    return () => window.removeEventListener("hashchange", bukaDariHash);
  }, []);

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

  // Kelompokkan berdasarkan kategori atau tanggal, urut dari transaksi terbaru.
  const grupTampilan = useMemo(() => {
    const peta = new Map<string, GrupTampilan>();
    for (const t of hasilTrx.slice(0, 250)) {
      const kunci = tampilan === "kategori" ? t.kategoriId : t.tanggal;
      const ada = peta.get(kunci);
      if (ada) {
        ada.total += t.jumlah;
        ada.items.push(t);
        if (t.type === "income") ada.masuk += t.jumlah;
        else ada.keluar += t.jumlah;
        continue;
      }
      const kat = fund.petaKategori.get(t.kategoriId);
      peta.set(kunci, {
        id: kunci,
        items: [t],
        total: t.jumlah,
        tipe: tampilan === "kategori" ? (kat?.type ?? t.type) : undefined,
        masuk: t.type === "income" ? t.jumlah : 0,
        keluar: t.type === "expense" ? t.jumlah : 0,
      });
    }
    const hasil = [...peta.values()];
    if (tampilan === "tanggal") {
      hasil.sort((a, b) => b.id.localeCompare(a.id));
    }
    return hasil;
  }, [hasilTrx, fund.petaKategori, tampilan]);

  // Ringkasan rutin
  const ringkasanRutin = useMemo(() => {
    let estimasiKeluar = 0;
    let estimasiMasuk = 0;
    let aktifCount = 0;

    for (const r of fund.recurring) {
      if (!r.aktif) continue;
      aktifCount++;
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
    setPesanSukses(`Transaksi "${r.nama}" berhasil dicatat.`);
    setTimeout(() => setPesanSukses(""), 4000);
  };

  const bulanIniStr = new Date().toISOString().slice(0, 7);

  const bukaFormBaru = () => {
    setEditTrxId(null);
    setBukaTrx(true);
  };

  return (
    <div className="space-y-5">
      <JudulHalaman
        judul="Transaksi"
        sub={
          tabHalaman === "riwayat"
            ? `${hasilTrx.length} dari ${fund.transactions.length} transaksi`
            : `${fund.recurring.length} tagihan & langganan rutin`
        }
        aksi={
          tabHalaman === "riwayat" ? (
            <Tombol onClick={bukaFormBaru}>
              <IPlus size={18} /> Catat transaksi
            </Tombol>
          ) : (
            <Tombol
              onClick={() => {
                setEditRutinItem(null);
                setBukaRutin(true);
              }}
            >
              <IPlus size={18} /> Tambah tagihan rutin
            </Tombol>
          )
        }
      />

      {/* Tab utama */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setTabHalaman("riwayat")}
          className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            tabHalaman === "riwayat"
              ? "bg-emerald-50 text-emerald-800"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <IReceipt size={16} />
          Riwayat
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tabHalaman === "riwayat" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
            {fund.transactions.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTabHalaman("rutin")}
          className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            tabHalaman === "rutin"
              ? "bg-emerald-50 text-emerald-800"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <IRepeat size={16} />
          Rutin
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tabHalaman === "rutin" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
            {fund.recurring.length}
          </span>
        </button>
      </div>

      {pesanSukses ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <ICheck size={16} /> {pesanSukses}
        </div>
      ) : null}

      {/* ======================================================== */}
      {/* RIWAYAT TRANSAKSI                                         */}
      {/* ======================================================== */}
      {tabHalaman === "riwayat" ? (
        <>
          <Card className="!p-3 sm:!p-4" indeks={0}>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <ISearch size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  aria-label="Cari transaksi"
                  placeholder="Cari kategori, catatan, atau nominal…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Tombol
                varian="kedua"
                kecil
                onClick={() => setBukaFilter((v) => !v)}
                ariaLabel="Buka filter transaksi"
              >
                <IFilter size={15} /> Filter
                {filterAktif > 0 ? (
                  <span className="rounded-full bg-emerald-100 px-1.5 text-[10px] font-bold text-emerald-800">{filterAktif}</span>
                ) : null}
              </Tombol>
            </div>

            <div className="mt-3 border-t border-slate-100 pt-2">
              <p
                id="label-tampilan-transaksi"
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Tampilkan berdasarkan
              </p>
              <div
                role="radiogroup"
                aria-labelledby="label-tampilan-transaksi"
                className="mt-0.5 flex flex-wrap items-center gap-x-4"
              >
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="tampilan-transaksi"
                    value="kategori"
                    checked={tampilan === "kategori"}
                    onChange={() => setTampilan("kategori")}
                    className="h-4 w-4 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  />
                  Berdasarkan kategori
                </label>
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="tampilan-transaksi"
                    value="tanggal"
                    checked={tampilan === "tanggal"}
                    onChange={() => setTampilan("tanggal")}
                    className="h-4 w-4 cursor-pointer accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  />
                  Berdasarkan tanggal
                </label>
              </div>
            </div>

            {bukaFilter ? (
              <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_1fr_auto]">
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
                  <option value="">Semua dompet</option>
                  {fund.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
                <Tombol
                  varian="hantu"
                  kecil
                  disabled={filterAktif === 0 && !q}
                  onClick={() => {
                    setFilterKat("");
                    setFilterAkun("");
                    setQ("");
                  }}
                >
                  Reset
                </Tombol>
              </div>
            ) : null}
          </Card>

          {hasilTrx.length === 0 ? (
            <Kosong
              ikon={<IReceipt size={32} />}
              teks="Belum ada transaksi yang cocok. Coba ubah filter atau catat transaksi baru."
              aksi={
                <Tombol kecil onClick={bukaFormBaru}>
                  <IPlus size={16} /> Catat transaksi
                </Tombol>
              }
            />
          ) : (
            <div className="columns-1 gap-4 md:columns-2">
              {grupTampilan.map((grup, gi) => {
                const katGrup =
                  tampilan === "kategori" ? fund.petaKategori.get(grup.id) : null;
                const judulGrup =
                  tampilan === "kategori"
                    ? katGrup?.name ?? "Lainnya"
                    : formatTanggal(grup.id);
                const warnaGrup = katGrup?.color ?? "#64748b";

                return (
                  <Card key={grup.id} className="mb-4 break-inside-avoid overflow-hidden !p-0" indeks={gi}>
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-3.5 py-2.5 sm:px-5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {tampilan === "kategori" ? (
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              background: `${warnaGrup}14`,
                              color: warnaGrup,
                            }}
                          >
                            <KatIcon name={katGrup?.icon ?? ""} size={17} />
                          </span>
                        ) : null}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{judulGrup}</p>
                          <p className="text-[11px] text-slate-500">{grup.items.length} transaksi</p>
                        </div>
                      </div>
                      {tampilan === "kategori" ? (
                        <p className={`tnum shrink-0 text-sm font-bold ${grup.tipe === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                          {grup.tipe === "income" ? "+" : "−"}{formatUang(grup.total)}
                        </p>
                      ) : (
                        <div className="shrink-0 text-right text-[11px] font-bold leading-tight">
                          {grup.masuk > 0 ? (
                            <p className="tnum text-emerald-700">+{formatUang(grup.masuk)}</p>
                          ) : null}
                          {grup.keluar > 0 ? (
                            <p className="tnum text-rose-600">−{formatUang(grup.keluar)}</p>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <ul className="divide-y divide-slate-100">
                      {grup.items.map((t) => {
                        const akun = fund.petaAkun.get(t.akunId);
                        const katTrx = fund.petaKategori.get(t.kategoriId);
                        return (
                          <li
                            key={t.id}
                            className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-50 sm:gap-4 sm:px-5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-1.5 sm:justify-start">
                                <p className="truncate text-sm text-slate-700">
                                  {t.catatan || "Tanpa catatan"}
                                </p>
                                <p
                                  className={`tnum shrink-0 text-sm font-bold sm:hidden ${
                                    t.type === "income" ? "text-emerald-700" : "text-rose-600"
                                  }`}
                                >
                                  {t.type === "income" ? "+" : "−"}
                                  {formatUang(t.jumlah)}
                                </p>
                              </div>
                              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                                {tampilan === "tanggal"
                                  ? `${katTrx?.name ?? "Lainnya"} • ${akun?.name ?? "-"}`
                                  : `${formatTanggal(t.tanggal)} • ${akun?.name ?? "-"}`}
                              </p>
                            </div>

                            <p
                              className={`tnum hidden shrink-0 text-sm font-bold sm:block ${
                                t.type === "income" ? "text-emerald-700" : "text-rose-600"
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
                                aria-label={`Ubah transaksi ${katTrx?.name ?? judulGrup}`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 sm:h-10 sm:w-10"
                              >
                                <IPencil size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm("Hapus transaksi ini?")) {
                                    fund.hapusTransaksi(t.id);
                                  }
                                }}
                                aria-label={`Hapus transaksi ${katTrx?.name ?? judulGrup}`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 sm:h-10 sm:w-10"
                              >
                                <ITrash size={16} />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* ======================================================== */}
      {/* TAGIHAN & LANGGANAN RUTIN                                 */}
      {/* ======================================================== */}
      {tabHalaman === "rutin" ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
              <p className="text-xs font-semibold text-rose-700">Estimasi pengeluaran rutin / bulan</p>
              <p className="tnum mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
                {formatUang(Math.round(ringkasanRutin.estimasiKeluar))}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{ringkasanRutin.aktifCount} tagihan aktif</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-semibold text-emerald-700">Estimasi pemasukan rutin / bulan</p>
              <p className="tnum mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
                {formatUang(Math.round(ringkasanRutin.estimasiMasuk))}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Pemasukan tetap berulang</p>
            </div>
          </div>

          {fund.recurring.length === 0 ? (
            <Kosong
              ikon={<IRepeat size={36} />}
              teks="Catat langganan atau tagihan rutin seperti Wi-Fi, BPJS, atau gaji bulanan agar tidak terlewat."
              aksi={
                <Tombol
                  kecil
                  onClick={() => {
                    setEditRutinItem(null);
                    setBukaRutin(true);
                  }}
                >
                  <IPlus size={16} /> Buat tagihan rutin
                </Tombol>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fund.recurring.map((r, i) => {
                const kat = fund.petaKategori.get(r.kategoriId);
                const akun = fund.petaAkun.get(r.akunId);
                const sudahDicatatBulanIni =
                  r.terakhirDicatat && r.terakhirDicatat.startsWith(bulanIniStr);

                return (
                  <Card
                    key={r.id}
                    indeks={i}
                    className={`flex flex-col justify-between ${!r.aktif ? "opacity-60" : ""}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              background: `${kat?.color ?? "#64748b"}14`,
                              color: kat?.color ?? "#64748b",
                            }}
                          >
                            <KatIcon name={kat?.icon ?? ""} size={19} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold text-slate-800">{r.nama}</h3>
                            <p className="truncate text-[11px] text-slate-500">
                              {kat?.name ?? "-"} • {akun?.name ?? "-"}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => fund.toggleAktifBerulang(r.id)}
                            title={r.aktif ? "Jeda tagihan rutin" : "Aktifkan tagihan rutin"}
                            className={`min-h-[34px] cursor-pointer rounded-lg border px-2 text-[10px] font-bold transition-colors ${
                              r.aktif
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-50 text-slate-500"
                            }`}
                          >
                            {r.aktif ? "Aktif" : "Jeda"}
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
                              if (confirm(`Hapus tagihan rutin "${r.nama}"?`)) {
                                fund.hapusBerulang(r.id);
                              }
                            }}
                          >
                            <ITrash size={16} />
                          </TombolIkon>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-end justify-between gap-3 rounded-xl bg-slate-50 p-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Nominal</p>
                          <p className={`tnum mt-0.5 text-base font-bold ${r.tipe === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                            {r.tipe === "income" ? "+" : "−"}
                            {formatUang(r.jumlah)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-semibold text-slate-600">
                            {r.frekuensi === "bulanan"
                              ? `Tiap tgl ${r.tanggalJatuhTempo}`
                              : r.frekuensi === "mingguan"
                                ? "Tiap minggu"
                                : r.frekuensi === "harian"
                                  ? "Tiap hari"
                                  : "Tiap tahun"}
                          </p>
                          <p className={`mt-0.5 text-[10px] ${sudahDicatatBulanIni ? "text-emerald-700" : "text-amber-700"}`}>
                            {sudahDicatatBulanIni ? "Sudah dicatat bulan ini" : "Belum dicatat bulan ini"}
                          </p>
                        </div>
                      </div>

                      {r.catatan ? (
                        <p className="mt-2 text-xs italic text-slate-500">&quot;{r.catatan}&quot;</p>
                      ) : null}
                    </div>

                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => handleCatatRutin(r)}
                        className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <IPlus size={15} /> Catat sekarang
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Modal Transaksi */}
      {bukaTrx ? (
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
      ) : null}

      {/* Modal Tagihan Rutin */}
      {bukaRutin ? (
        <ModalFormRutin
          item={editRutinItem}
          onTutup={() => {
            setBukaRutin(false);
            setEditRutinItem(null);
          }}
        />
      ) : null}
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

  const [tab, setTab] = useState<TabForm>(editData ? editData.type : "expense");
  const [tanggal, setTanggal] = useState(editData?.tanggal ?? hariIni());
  const [jumlahStr, setJumlahStr] = useState(editData ? formatRibuan(editData.jumlah) : "");
  const [kategoriId, setKategoriId] = useState(editData?.kategoriId ?? "");
  const [kategoriNama, setKategoriNama] = useState(
    editData ? fund.petaKategori.get(editData.kategoriId)?.name ?? "" : ""
  );
  const [akunId, setAkunId] = useState(editData?.akunId ?? fund.accounts[0]?.id ?? "");
  const [dariAkun, setDariAkun] = useState(fund.accounts[0]?.id ?? "");
  const [keAkun, setKeAkun] = useState(fund.accounts[1]?.id ?? fund.accounts[0]?.id ?? "");
  const [catatan, setCatatan] = useState(editData?.catatan ?? "");
  const [galat, setGalat] = useState("");
  const [simpan, setSimpan] = useState(false);

  const tipeForm: TipeTransaksi = editData ? editData.type : tab === "transfer" ? "expense" : tab;
  const kategoriMasuk = fund.categories.filter((k) => k.type === "income");
  const kategoriKeluar = fund.categories.filter((k) => k.type === "expense");
  const namaKategori = kategoriNama.trim();
  const kategoriTersimpan = kategoriKeluar.find(
    (k) => k.name.trim().toLowerCase() === namaKategori.toLowerCase()
  );
  const saranKategori = kategoriKeluar
    .filter((k) => {
      const q = namaKategori.toLowerCase();
      return !q || k.name.toLowerCase().includes(q);
    })
    .slice(0, 8);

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
        setGalat("Pilih dua dompet yang berbeda.");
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
    const tipeEfektif: TipeTransaksi = editData ? editData.type : (tab as TipeTransaksi);
    if (tipeEfektif === "expense" && !namaKategori) {
      setGalat("Isi nama kategori dulu.");
      return;
    }
    if (tipeEfektif === "income" && !kategoriId) {
      setGalat("Pilih kategori dulu.");
      return;
    }
    if (!akunId) {
      setGalat("Pilih dompet dulu.");
      return;
    }
    setSimpan(true);
    try {
      let kategoriFinalId = kategoriId;

      if (tipeEfektif === "expense") {
        if (kategoriTersimpan) {
          kategoriFinalId = kategoriTersimpan.id;
        } else {
          const baru = await fund.tambahKategori({
            name: namaKategori,
            type: "expense",
            icon: "keluar",
            color: "#64748b",
          });
          kategoriFinalId = baru.id;
        }
      }

      if (editData) {
        await fund.ubahTransaksi(editData.id, {
          tanggal,
          type: tipeEfektif,
          jumlah,
          kategoriId: kategoriFinalId,
          akunId,
          catatan,
        });
      } else {
        await fund.tambahTransaksi({
          tanggal,
          type: tipeEfektif,
          jumlah,
          kategoriId: kategoriFinalId,
          akunId,
          catatan,
        });
      }
      onTutup();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSimpan(false);
    }
  }

  return (
    <Modal judul={editData ? "Ubah transaksi" : "Catat transaksi"} onTutup={onTutup}>
      {!editData ? (
        <div
          className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold sm:text-sm"
          role="tablist"
          aria-label="Jenis transaksi"
        >
          {(["expense", "income", "transfer"] as TabForm[]).map((t) => {
            const aktif = tab === t;
            const cls = aktif
              ? t === "expense"
                ? "bg-white text-rose-700 shadow-sm ring-1 ring-rose-100"
                : t === "income"
                  ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100"
                  : "bg-white text-blue-700 shadow-sm ring-1 ring-blue-100"
              : "text-slate-500 hover:text-slate-800";
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => {
                  setTab(t);
                  setKategoriId("");
                  setKategoriNama("");
                  setGalat("");
                }}
                className={`min-h-[42px] cursor-pointer truncate rounded-lg px-1 py-2 text-center transition-colors ${cls}`}
              >
                {t === "expense" ? "Keluar" : t === "income" ? "Masuk" : "Transfer"}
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
            <Field label="Dari dompet">
              <Select value={dariAkun} onChange={(e) => setDariAkun(e.target.value)}>
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Ke dompet">
              <Select value={keAkun} onChange={(e) => setKeAkun(e.target.value)}>
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tipeForm === "expense" ? (
              <>
                <Field label="Kategori pengeluaran">
                  <Input
                    list="kategori-keluar-tersimpan"
                    value={kategoriNama}
                    onChange={(e) => {
                      setKategoriNama(e.target.value);
                      setGalat("");
                    }}
                    placeholder="Ketik kategori, cth: Kopi"
                    maxLength={40}
                    autoComplete="off"
                  />
                  {saranKategori.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {saranKategori.map((k) => {
                        const terpilih = k.id === kategoriTersimpan?.id;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            onClick={() => setKategoriNama(k.name)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors ${
                              terpilih
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                            }`}
                          >
                            <KatIcon name={k.icon} size={13} />
                            {k.name}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                  {namaKategori && !kategoriTersimpan ? (
                    <span className="mt-1.5 block text-[11px] font-medium text-emerald-700">
                      Kategori baru akan disimpan otomatis.
                    </span>
                  ) : null}
                </Field>
              </>
            ) : (
              <Field label="Kategori">
                <Select value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
                  <option value="">Pilih kategori</option>
                  {kategoriMasuk.map((k) => (
                    <option key={k.id} value={k.id}>{k.name}</option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Dompet">
              <Select value={akunId} onChange={(e) => setAkunId(e.target.value)}>
                {fund.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        <datalist id="kategori-keluar-tersimpan">
          {kategoriKeluar.map((k) => (
            <option key={k.id} value={k.name} />
          ))}
        </datalist>

        <Field label="Catatan (opsional)">
          <Input
            placeholder="cth: makan siang bersama tim"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            maxLength={120}
          />
        </Field>

        {jumlahStr ? (
          <div className="rounded-xl bg-slate-50 px-3.5 py-2">
            <p className="tnum text-xs text-slate-500">
              Nominal: <b className="font-bold text-emerald-700">{formatUang(parseRp(jumlahStr))}</b>
            </p>
          </div>
        ) : null}

        {galat && parseRp(jumlahStr) ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}

        <Tombol type="submit" penuh disabled={simpan}>
          {simpan ? "Menyimpan…" : editData ? "Simpan perubahan" : "Simpan transaksi"}
        </Tombol>
      </form>
    </Modal>
  );
}

// ==========================================================
// MODAL FORM TRANSAKSI RUTIN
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
  const [jumlahStr, setJumlahStr] = useState(item ? formatRibuan(item.jumlah) : "");
  const [frekuensi, setFrekuensi] = useState<FrekuensiRutin>(item?.frekuensi ?? "bulanan");
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState<number>(item?.tanggalJatuhTempo ?? 5);
  const [kategoriId, setKategoriId] = useState(item?.kategoriId ?? "");
  const [akunId, setAkunId] = useState(item?.akunId ?? fund.accounts[0]?.id ?? "");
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
      setGalat("Pilih dompet.");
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
      judul={item ? `Ubah tagihan ${item.nama}` : "Tambah tagihan rutin"}
      onTutup={onTutup}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTipe("expense");
              setKategoriId("");
            }}
            className={`min-h-[44px] cursor-pointer rounded-xl border p-2 text-xs font-semibold transition-colors ${
              tipe === "expense"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Pengeluaran rutin
          </button>
          <button
            type="button"
            onClick={() => {
              setTipe("income");
              setKategoriId("");
            }}
            className={`min-h-[44px] cursor-pointer rounded-xl border p-2 text-xs font-semibold transition-colors ${
              tipe === "income"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Pemasukan rutin
          </button>
        </div>

        <Field label="Nama langganan / tagihan">
          <Input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth: Netflix, Wi-Fi, BPJS, gaji bulanan"
            maxLength={60}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nominal (Rp)">
            <InputRupiah placeholder="0" value={jumlahStr} onChange={(e) => setJumlahStr(e.target.value)} />
          </Field>
          <Field label="Frekuensi">
            <Select value={frekuensi} onChange={(e) => setFrekuensi(e.target.value as FrekuensiRutin)}>
              <option value="bulanan">Bulanan</option>
              <option value="mingguan">Mingguan</option>
              <option value="harian">Harian</option>
              <option value="tahunan">Tahunan</option>
            </Select>
          </Field>
        </div>

        {frekuensi === "bulanan" ? (
          <Field label="Tanggal jatuh tempo (1–31)">
            <Input
              type="number"
              min={1}
              max={31}
              value={tanggalJatuhTempo}
              onChange={(e) => setTanggalJatuhTempo(Number(e.target.value))}
            />
          </Field>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Kategori">
            <Select value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
              <option value="">Pilih kategori</option>
              {katTampil.map((k) => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Dompet default">
            <Select value={akunId} onChange={(e) => setAkunId(e.target.value)}>
              {fund.accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Catatan (opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: pembayaran otomatis tanggal 25"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Tombol varian="kedua" type="button" onClick={onTutup}>Batal</Tombol>
          <Tombol type="submit"><ICheck size={16} /> Simpan tagihan</Tombol>
        </div>
      </form>
    </Modal>
  );
}
