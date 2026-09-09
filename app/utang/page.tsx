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
  Progress,
  Select,
  Tombol,
  TombolIkon,
} from "@/components/ui";
import {
  IHandCoins,
  IPlus,
  IPencil,
  ITrash,
  ICheck,
} from "@/components/icons";
import { formatRibuan, formatTanggal, parseRp } from "@/lib/format";
import type { TipeUtangPiutang, UtangPiutang } from "@/lib/types";

type FilterTab = "semua" | "piutang" | "utang" | "belum_lunas" | "lunas";

export default function UtangPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [tab, setTab] = useState<FilterTab>("semua");
  const [cari, setCari] = useState("");
  const [bukaForm, setBukaForm] = useState(false);
  const [editItem, setEditItem] = useState<UtangPiutang | null>(null);
  const [bayarItem, setBayarItem] = useState<UtangPiutang | null>(null);
  const [riwayatTerbuka, setRiwayatTerbuka] = useState<Record<string, boolean>>({});
  const [sesuaikanBusy, setSesuaikanBusy] = useState<string | null>(null);

  // Cek apakah mutasi kas awal sudah ada (untuk data lama sebelum fitur auto-potong).
  // Saldo = saldoAwal + transaksi, jadi tanpa transaksi ini saldo kartu tidak berubah.
  const kasSudahTercatat = (d: UtangPiutang) => {
    if (!d.akunId) return true;
    const tipePinjaman = d.tipe === "utang" ? "income" : "expense";
    return fund.transactions.some(
      (t) =>
        t.akunId === d.akunId &&
        t.jumlah === d.totalNominal &&
        t.type === tipePinjaman &&
        t.tanggal === d.tanggalMulai
    );
  };

  const handleSesuaikan = async (d: UtangPiutang) => {
    const akunNama = d.akunId ? fund.petaAkun.get(d.akunId)?.name ?? "akun" : "akun";
    const efek = d.tipe === "piutang" ? "mengurangi" : "menambah";
    if (
      !confirm(
        `Sesuaikan saldo ${akunNama} sekarang?\nIni akan ${efek} saldo sebesar ${d.totalNominal.toLocaleString("id-ID")} agar sesuai dengan ${d.tipe} ke "${d.pihak}". Lanjutkan?`
      )
    )
      return;
    setSesuaikanBusy(d.id);
    try {
      const hasil = await fund.sesuaikanKasAwalUtang(d.id);
      alert(hasil.message);
    } finally {
      setSesuaikanBusy(null);
    }
  };

  // Ringkasan Finansial
  const ringkasan = useMemo(() => {
    let totalPiutang = 0;
    let sisaPiutang = 0;
    let totalUtang = 0;
    let sisaUtang = 0;
    let belumLunasCount = 0;

    for (const d of fund.debts) {
      const sisa = Math.max(0, d.totalNominal - d.terbayar);
      if (d.status === "belum_lunas") belumLunasCount++;

      if (d.tipe === "piutang") {
        totalPiutang += d.totalNominal;
        sisaPiutang += sisa;
      } else {
        totalUtang += d.totalNominal;
        sisaUtang += sisa;
      }
    }

    const netSisa = sisaPiutang - sisaUtang;

    return {
      totalPiutang,
      sisaPiutang,
      totalUtang,
      sisaUtang,
      netSisa,
      belumLunasCount,
    };
  }, [fund.debts]);

  // Filter daftar
  const daftarTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return fund.debts.filter((d) => {
      // Filter Tab
      if (tab === "piutang" && d.tipe !== "piutang") return false;
      if (tab === "utang" && d.tipe !== "utang") return false;
      if (tab === "belum_lunas" && d.status !== "belum_lunas") return false;
      if (tab === "lunas" && d.status !== "lunas") return false;

      // Filter Pencarian
      if (q) {
        const pihakCocok = d.pihak.toLowerCase().includes(q);
        const catatanCocok = (d.catatan || "").toLowerCase().includes(q);
        if (!pihakCocok && !catatanCocok) return false;
      }

      return true;
    });
  }, [fund.debts, tab, cari]);

  const toggleRiwayat = (id: string) => {
    setRiwayatTerbuka((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <JudulHalaman
        judul="Catatan Utang & Piutang"
        sub="Kelola pinjaman, piutang teman/keluarga, dan cicilan pelunasan"
        aksi={
          <Tombol
            onClick={() => {
              setEditItem(null);
              setBukaForm(true);
            }}
          >
            <IPlus size={18} /> Tambah Catatan
          </Tombol>
        }
      />

      {/* Grid Ringkasan Keuangan */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {/* Total Piutang */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">Total Piutang (Hak Kita)</span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              Aset Cair
            </span>
          </div>
          <p className="tnum mt-2 font-display text-xl sm:text-2xl font-black text-white">
            {formatUang(ringkasan.sisaPiutang)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Dari total pinjaman diberikan {formatUang(ringkasan.totalPiutang)}
          </p>
        </div>

        {/* Total Utang */}
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-300">Total Utang (Kewajiban)</span>
            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
              Tanggungan
            </span>
          </div>
          <p className="tnum mt-2 font-display text-xl sm:text-2xl font-black text-white">
            {formatUang(ringkasan.sisaUtang)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Dari total kewajiban {formatUang(ringkasan.totalUtang)}
          </p>
        </div>

        {/* Posisi Bersih */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#192134]/70 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Posisi Bersih (Net)</span>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
              Piutang - Utang
            </span>
          </div>
          <p
            className={`tnum mt-2 font-display text-xl sm:text-2xl font-black ${
              ringkasan.netSisa >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {ringkasan.netSisa >= 0 ? "+" : ""}
            {formatUang(ringkasan.netSisa)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {ringkasan.belumLunasCount} catatan masih belum lunas
          </p>
        </div>
      </div>

      {/* Bar Filter & Pencarian */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { id: "semua", label: `Semua (${fund.debts.length})` },
              {
                id: "piutang",
                label: `Piutang (${fund.debts.filter((d) => d.tipe === "piutang").length})`,
              },
              {
                id: "utang",
                label: `Utang (${fund.debts.filter((d) => d.tipe === "utang").length})`,
              },
              {
                id: "belum_lunas",
                label: `Belum Lunas (${fund.debts.filter((d) => d.status === "belum_lunas").length})`,
              },
              {
                id: "lunas",
                label: `Lunas (${fund.debts.filter((d) => d.status === "lunas").length})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                tab === t.id
                  ? "bg-emerald-500 font-bold text-slate-950 shadow-[0_2px_10px_rgba(16,185,129,0.3)]"
                  : "border border-white/10 bg-slate-900/50 text-slate-400 hover:border-white/20 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <Input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari pihak / catatan..."
            className="w-full text-xs"
          />
        </div>
      </div>

      {/* Daftar Catatan */}
      {fund.debts.length === 0 ? (
        <Kosong
          ikon={<IHandCoins size={36} />}
          teks="Belum ada catatan utang atau piutang. Catat pinjaman teman atau kewajibanmu sekarang."
          aksi={
            <Tombol
              kecil
              onClick={() => {
                setEditItem(null);
                setBukaForm(true);
              }}
            >
              <IPlus size={16} /> Buat Catatan Pertama
            </Tombol>
          }
        />
      ) : daftarTersaring.length === 0 ? (
        <Kosong
          ikon={<IHandCoins size={32} />}
          teks="Tidak ada catatan utang/piutang yang sesuai dengan filter atau kata kunci pencarian."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {daftarTersaring.map((d, i) => {
            const sisa = Math.max(0, d.totalNominal - d.terbayar);
            const persen =
              d.totalNominal > 0 ? (d.terbayar / d.totalNominal) * 100 : 0;
            const isLunas = d.status === "lunas" || sisa === 0;
            const isJatuhTempoLewat =
              !isLunas && d.tenggat && d.tenggat < todayStr;
            const akunNama = d.akunId
              ? fund.petaAkun.get(d.akunId)?.name
              : null;
            const bukaRiwayat = Boolean(riwayatTerbuka[d.id]);

            return (
              <Card key={d.id} indeks={i} className="flex flex-col justify-between">
                <div>
                  {/* Header Baris Atas */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                            d.tipe === "piutang"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                          }`}
                        >
                          {d.tipe === "piutang" ? "Piutang" : "Utang"}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            isLunas
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {isLunas ? "Lunas" : "Belum Lunas"}
                        </span>
                        {isJatuhTempoLewat && (
                          <span className="rounded-md border border-rose-500/30 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                            Jatuh Tempo Terlewat
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-white truncate">
                        {d.pihak}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Mulai: {formatTanggal(d.tanggalMulai)}
                        {d.tenggat && ` • Tenggat: ${formatTanggal(d.tenggat)}`}
                        {akunNama && ` • Dompet: ${akunNama}`}
                      </p>
                    </div>

                    {/* Tombol Aksi Item */}
                    <div className="flex items-center gap-1 shrink-0">
                      <TombolIkon
                        label={`Ubah catatan ${d.pihak}`}
                        varian="sukses"
                        onClick={() => {
                          setEditItem(d);
                          setBukaForm(true);
                        }}
                      >
                        <IPencil size={17} />
                      </TombolIkon>
                      <TombolIkon
                        label={`Hapus catatan ${d.pihak}`}
                        varian="bahaya"
                        onClick={() => {
                          if (
                            confirm(
                              `Hapus catatan ${d.tipe} pihak "${d.pihak}"?`
                            )
                          ) {
                            fund.hapusUtang(d.id);
                          }
                        }}
                      >
                        <ITrash size={17} />
                      </TombolIkon>
                    </div>
                  </div>

                  {/* Progress Bar & Rincian Nominal */}
                  <div className="mt-4 rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Progres Pelunasan</span>
                      <span className="font-bold text-white">
                        {Math.round(persen)}%
                      </span>
                    </div>
                    <div className="mt-2">
                      <Progress
                        persen={persen}
                        label={`Progres pelunasan ${d.pihak}`}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-lg bg-slate-950/40 p-2">
                        <p className="text-[10px] text-slate-400">Total Nominal</p>
                        <p className="tnum mt-0.5 font-bold text-white">
                          {formatUang(d.totalNominal)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-950/40 p-2">
                        <p className="text-[10px] text-slate-400">Terbayar</p>
                        <p className="tnum mt-0.5 font-bold text-emerald-400">
                          {formatUang(d.terbayar)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-950/40 p-2">
                        <p className="text-[10px] text-slate-400">Sisa</p>
                        <p
                          className={`tnum mt-0.5 font-bold ${
                            sisa > 0 ? "text-rose-400" : "text-emerald-400"
                          }`}
                        >
                          {formatUang(sisa)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Catatan Deskripsi */}
                  {d.catatan && (
                    <p className="mt-2.5 text-xs text-slate-400 italic">
                      &quot;{d.catatan}&quot;
                    </p>
                  )}

                  {/* Peringatan bila mutasi kas awal belum ada (data lama) */}
                  {d.akunId && !kasSudahTercatat(d) && (
                    <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed">
                      <p className="font-bold text-amber-300">
                        Belum memotong saldo {akunNama ?? "akun"}.
                      </p>
                      <p className="mt-1 text-slate-300">
                        Catatan ini dibuat sebelum fitur potong otomatis, jadi saldo belum berubah.
                        Klik tombol di bawah untuk {d.tipe === "piutang" ? "mengurangi" : "menambah"} saldo sebesar{" "}
                        <span className="font-bold text-white">{formatUang(d.totalNominal)}</span>.
                      </p>
                      <div className="mt-2">
                        <Tombol
                          kecil
                          onClick={() => handleSesuaikan(d)}
                          disabled={sesuaikanBusy === d.id}
                        >
                          <IHandCoins size={15} />{" "}
                          {sesuaikanBusy === d.id ? "Memproses..." : `Sesuaikan saldo ${akunNama ?? ""} sekarang`}
                        </Tombol>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Baris Bawah: Tombol Cicilan & Riwayat */}
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRiwayat(d.id)}
                      className="text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>
                        Riwayat Cicilan ({d.riwayat ? d.riwayat.length : 0})
                      </span>
                      <span>{bukaRiwayat ? "▲" : "▼"}</span>
                    </button>

                    {!isLunas && (
                      <Tombol
                        kecil
                        onClick={() => setBayarItem(d)}
                      >
                        <IHandCoins size={15} />{" "}
                        {d.tipe === "utang" ? "Bayar Cicilan" : "Terima Bayaran"}
                      </Tombol>
                    )}
                  </div>

                  {/* Dropdown Riwayat Cicilan */}
                  {bukaRiwayat && (
                    <div className="mt-2 rounded-xl border border-white/[0.08] bg-slate-950/60 p-3 space-y-2">
                      {!d.riwayat || d.riwayat.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-1">
                          Belum ada riwayat pembayaran yang tercatat.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/[0.06]">
                          {d.riwayat.map((r) => {
                            const rAkun = r.akunId
                              ? fund.petaAkun.get(r.akunId)?.name
                              : null;
                            return (
                              <div
                                key={r.id}
                                className="flex items-center justify-between py-2 text-xs"
                              >
                                <div>
                                  <p className="font-semibold text-slate-200">
                                    {formatTanggal(r.tanggal)}
                                    {rAkun && (
                                      <span className="text-[11px] text-slate-400 font-normal">
                                        {" "}
                                        via {rAkun}
                                      </span>
                                    )}
                                  </p>
                                  {r.catatan && (
                                    <p className="text-[11px] text-slate-400">
                                      {r.catatan}
                                    </p>
                                  )}
                                </div>
                                <p className="tnum font-bold text-emerald-400">
                                  +{formatUang(r.jumlah)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Catatan */}
      {bukaForm && (
        <ModalTambahUtang
          item={editItem}
          onTutup={() => {
            setBukaForm(false);
            setEditItem(null);
          }}
        />
      )}

      {/* Modal Bayar Cicilan */}
      {bayarItem && (
        <ModalBayarCicilan
          item={bayarItem}
          onTutup={() => setBayarItem(null)}
        />
      )}
    </div>
  );
}

// ==========================================================
// MODAL TAMBAH / EDIT UTANG & PIUTANG
// ==========================================================
function ModalTambahUtang({
  item,
  onTutup,
}: {
  item: UtangPiutang | null;
  onTutup: () => void;
}) {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const [tipe, setTipe] = useState<TipeUtangPiutang>(item?.tipe ?? "piutang");
  const [pihak, setPihak] = useState(item?.pihak ?? "");
  const [nominalStr, setNominalStr] = useState(
    item ? formatRibuan(item.totalNominal) : ""
  );
  const [terbayarAwalStr, setTerbayarAwalStr] = useState(
    item && item.terbayar > 0 ? formatRibuan(item.terbayar) : ""
  );
  const [tanggalMulai, setTanggalMulai] = useState(
    item?.tanggalMulai ?? new Date().toISOString().slice(0, 10)
  );
  const [tenggat, setTenggat] = useState(item?.tenggat ?? "");
  const [akunId, setAkunId] = useState(item?.akunId ?? fund.accounts[0]?.id ?? "");
  const [catatan, setCatatan] = useState(item?.catatan ?? "");
  const [galat, setGalat] = useState("");

  const akunTerpilih = fund.accounts.find((a) => a.id === akunId);
  const saldoAkunTerpilih = akunId ? (fund.saldoPerAkun.get(akunId) ?? 0) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalat("");

    const totalNominal = parseRp(nominalStr);
    if (!pihak.trim()) {
      setGalat("Nama orang atau pihak wajib diisi.");
      return;
    }
    if (!totalNominal || totalNominal <= 0) {
      setGalat("Nominal harus lebih besar dari Rp0.");
      return;
    }

    const terbayarAwal = terbayarAwalStr ? parseRp(terbayarAwalStr) : 0;

    if (item) {
      // Edit mode
      await fund.ubahUtang(item.id, {
        tipe,
        pihak: pihak.trim(),
        totalNominal,
        terbayar: terbayarAwal,
        tanggalMulai,
        tenggat: tenggat || undefined,
        akunId: akunId || undefined,
        catatan: catatan.trim() || undefined,
      });
    } else {
      // Tambah mode — saldo akun otomatis disesuaikan (piutang kurangi saldo, utang tambah saldo)
      await fund.tambahUtang({
        tipe,
        pihak: pihak.trim(),
        totalNominal,
        terbayarAwal,
        tanggalMulai,
        tenggat: tenggat || undefined,
        akunId: akunId || undefined,
        catatan: catatan.trim() || undefined,
      });
    }

    onTutup();
  };

  return (
    <Modal
      judul={item ? `Ubah Catatan ${item.pihak}` : "Tambah Utang / Piutang"}
      onTutup={onTutup}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        )}

        {/* Tipe Selector */}
        <Field label="Jenis Catatan">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTipe("piutang")}
              className={`min-h-[44px] rounded-xl border p-2.5 text-xs font-semibold transition-all cursor-pointer ${
                tipe === "piutang"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 font-bold"
                  : "border-white/10 bg-slate-900/40 text-slate-400 hover:border-white/20"
              }`}
            >
              <span className="block font-bold">Piutang (Hak Saya)</span>
              <span className="text-[10px] text-slate-400">Saya pinjamkan uang</span>
            </button>
            <button
              type="button"
              onClick={() => setTipe("utang")}
              className={`min-h-[44px] rounded-xl border p-2.5 text-xs font-semibold transition-all cursor-pointer ${
                tipe === "utang"
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300 font-bold"
                  : "border-white/10 bg-slate-900/40 text-slate-400 hover:border-white/20"
              }`}
            >
              <span className="block font-bold">Utang (Kewajiban)</span>
              <span className="text-[10px] text-slate-400">Saya meminjam uang</span>
            </button>
          </div>
        </Field>

        {/* Nama Pihak */}
        <Field label="Nama Pihak (Orang / Bank / Lembaga)">
          <Input
            value={pihak}
            onChange={(e) => setPihak(e.target.value)}
            placeholder="cth: Budi Santoso, BCA Paylater, Teman Kantor"
            maxLength={60}
          />
        </Field>

        {/* Total Nominal & Terbayar Awal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Total Pinjaman (Rp)">
            <InputRupiah
              value={nominalStr}
              onChange={(e) => setNominalStr(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label="Sudah Terbayar (Rp)">
            <InputRupiah
              value={terbayarAwalStr}
              onChange={(e) => setTerbayarAwalStr(e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>

        {/* Tanggal Mulai & Tenggat */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Tanggal Pinjam / Mulai">
            <Input
              type="date"
              value={tanggalMulai}
              onChange={(e) => setTanggalMulai(e.target.value)}
            />
          </Field>
          <Field label="Tenggat Jatuh Tempo (Opsional)">
            <Input
              type="date"
              value={tenggat}
              onChange={(e) => setTenggat(e.target.value)}
            />
          </Field>
        </div>

        {/* Akun Kas */}
        <Field label="Akun Dompet / Bank Terkait (Opsional)">
          <Select
            value={akunId}
            onChange={(e) => setAkunId(e.target.value)}
          >
            <option value="">-- Tanpa akun khusus --</option>
            {fund.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({fund.saldoPerAkun.get(a.id) ? `Rp ${fund.saldoPerAkun.get(a.id)?.toLocaleString("id-ID")}` : "Rp 0"})
              </option>
            ))}
          </Select>
        </Field>

        {/* Info otomatis potong/tambah saldo kas */}
        {!item && akunId && akunTerpilih && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-3 text-xs leading-relaxed text-slate-300">
            <p className="font-bold text-emerald-300">Saldo otomatis disesuaikan</p>
            <p className="mt-1">
              {tipe === "piutang" ? (
                <>
                  Saldo <span className="font-semibold text-white">{akunTerpilih.name}</span> ({formatUang(saldoAkunTerpilih)}) akan{" "}
                  <span className="font-bold text-rose-300">langsung berkurang</span> sebesar nominal pinjaman karena dicatat sebagai pengeluaran kas.
                </>
              ) : (
                <>
                  Saldo <span className="font-semibold text-white">{akunTerpilih.name}</span> ({formatUang(saldoAkunTerpilih)}) akan{" "}
                  <span className="font-bold text-emerald-300">langsung bertambah</span> sebesar nominal pinjaman karena dicatat sebagai pemasukan kas.
                </>
              )}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Pilih &quot;-- Tanpa akun khusus --&quot; bila tidak ingin mengubah saldo akun mana pun.
            </p>
          </div>
        )}

        {/* Catatan Deskripsi */}
        <Field label="Catatan Tambahan (Opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: Keperluan renovasi rumah, janji bayar akhir bulan"
          />
        </Field>

        <div className="mt-5 flex gap-2 justify-end">
          <Tombol varian="kedua" type="button" onClick={onTutup}>
            Batal
          </Tombol>
          <Tombol type="submit">
            <ICheck size={16} /> Simpan Catatan
          </Tombol>
        </div>
      </form>
    </Modal>
  );
}

// ==========================================================
// MODAL BAYAR / TERIMA CICILAN
// ==========================================================
function ModalBayarCicilan({
  item,
  onTutup,
}: {
  item: UtangPiutang;
  onTutup: () => void;
}) {
  const fund = useFund();
  const { formatUang } = usePrivacy();

  const sisa = Math.max(0, item.totalNominal - item.terbayar);

  const [jumlahStr, setJumlahStr] = useState(formatRibuan(sisa));
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [akunId, setAkunId] = useState(
    item.akunId ?? fund.accounts[0]?.id ?? ""
  );
  const [catatKeTransaksi, setCatatKeTransaksi] = useState(true);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalat("");

    const jumlah = parseRp(jumlahStr);
    if (!jumlah || jumlah <= 0) {
      setGalat("Nominal pembayaran harus lebih dari Rp0.");
      return;
    }

    await fund.bayarCicilanUtang(
      item.id,
      jumlah,
      tanggal,
      akunId || undefined,
      catatan.trim() || undefined,
      catatKeTransaksi && Boolean(akunId)
    );

    onTutup();
  };

  return (
    <Modal
      judul={
        item.tipe === "utang"
          ? `Bayar Cicilan Utang ke ${item.pihak}`
          : `Terima Cicilan Piutang dari ${item.pihak}`
      }
      onTutup={onTutup}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        )}

        {/* Ringkasan Sisa */}
        <div className="rounded-xl border border-white/[0.08] bg-slate-900/50 p-3 flex items-center justify-between text-xs">
          <span className="text-slate-400">Sisa yang belum lunas:</span>
          <span className="font-bold text-white text-sm">{formatUang(sisa)}</span>
        </div>

        {/* Input Jumlah Cicilan */}
        <Field label="Nominal Pembayaran (Rp)">
          <InputRupiah
            value={jumlahStr}
            onChange={(e) => setJumlahStr(e.target.value)}
            placeholder="0"
          />
        </Field>

        {/* Shortcut Tombol Lunasi Semua */}
        {sisa > 0 && (
          <button
            type="button"
            onClick={() => setJumlahStr(formatRibuan(sisa))}
            className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
          >
            Pilih Nominal Lunasi Seluruh Sisa ({formatUang(sisa)})
          </button>
        )}

        {/* Tanggal Pembayaran */}
        <Field label="Tanggal Pembayaran">
          <Input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
          />
        </Field>

        {/* Akun Dompet */}
        <Field label="Akun Kas / Dompet Sumber">
          <Select
            value={akunId}
            onChange={(e) => setAkunId(e.target.value)}
          >
            <option value="">-- Tanpa potong/tambah kas --</option>
            {fund.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({fund.saldoPerAkun.get(a.id) ? `Rp ${fund.saldoPerAkun.get(a.id)?.toLocaleString("id-ID")}` : "Rp 0"})
              </option>
            ))}
          </Select>
        </Field>

        {/* Checkbox auto catat ke transaksi kas */}
        {akunId && (
          <label className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-slate-900/40 p-3 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={catatKeTransaksi}
              onChange={(e) => setCatatKeTransaksi(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
            />
            <span>
              Otomatis catat sebagai mutasi kas (
              {item.tipe === "utang"
                ? "Pengeluaran bayar utang"
                : "Pemasukan terima piutang"}
              )
            </span>
          </label>
        )}

        {/* Catatan Pembayaran */}
        <Field label="Catatan Cicilan (Opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: Cicilan ke-1 via transfer BCA"
          />
        </Field>

        <div className="mt-5 flex gap-2 justify-end">
          <Tombol varian="kedua" type="button" onClick={onTutup}>
            Batal
          </Tombol>
          <Tombol type="submit">
            <ICheck size={16} /> Konfirmasi Pembayaran
          </Tombol>
        </div>
      </form>
    </Modal>
  );
}
