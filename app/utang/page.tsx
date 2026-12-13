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
import { ICheck, IChevron, IHandCoins, IPencil, IPlus, ITrash } from "@/components/icons";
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

    return {
      totalPiutang,
      sisaPiutang,
      totalUtang,
      sisaUtang,
      netSisa: sisaPiutang - sisaUtang,
      belumLunasCount,
    };
  }, [fund.debts]);

  const daftarTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return fund.debts.filter((d) => {
      if (tab === "piutang" && d.tipe !== "piutang") return false;
      if (tab === "utang" && d.tipe !== "utang") return false;
      if (tab === "belum_lunas" && d.status !== "belum_lunas") return false;
      if (tab === "lunas" && d.status !== "lunas") return false;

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

  const filterTabs = [
    { id: "semua", label: "Semua", count: fund.debts.length },
    { id: "piutang", label: "Piutang", count: fund.debts.filter((d) => d.tipe === "piutang").length },
    { id: "utang", label: "Utang", count: fund.debts.filter((d) => d.tipe === "utang").length },
    { id: "belum_lunas", label: "Belum lunas", count: fund.debts.filter((d) => d.status === "belum_lunas").length },
    { id: "lunas", label: "Lunas", count: fund.debts.filter((d) => d.status === "lunas").length },
  ] as const;

  return (
    <div className="space-y-5">
      <JudulHalaman
        judul="Utang & Piutang"
        sub="Catat pinjaman, cicilan, dan pelunasan"
        aksi={
          <Tombol
            onClick={() => {
              setEditItem(null);
              setBukaForm(true);
            }}
          >
            <IPlus size={18} /> Tambah catatan
          </Tombol>
        }
      />

      <Card indeks={0}>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="rounded-xl bg-emerald-50 p-3 sm:p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 sm:text-xs">Piutang</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-emerald-800 sm:text-2xl">{formatUang(ringkasan.sisaPiutang)}</p>
            <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">dari {formatUang(ringkasan.totalPiutang)}</p>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 sm:p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-rose-700 sm:text-xs">Utang</p>
            <p className="tnum mt-1 truncate font-display text-base font-bold text-rose-700 sm:text-2xl">{formatUang(ringkasan.sisaUtang)}</p>
            <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">dari {formatUang(ringkasan.totalUtang)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 sm:p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">Posisi bersih</p>
            <p className={`tnum mt-1 truncate font-display text-base font-bold sm:text-2xl ${ringkasan.netSisa >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
              {ringkasan.netSisa >= 0 ? "+" : ""}{formatUang(ringkasan.netSisa)}
            </p>
            <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">{ringkasan.belumLunasCount} belum lunas</p>
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              }`}
            >
              {t.label}
              <span className={`ml-1.5 text-[10px] ${tab === t.id ? "text-emerald-700" : "text-slate-400"}`}>{t.count}</span>
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <Input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama atau catatan…"
            className="text-sm"
          />
        </div>
      </div>

      {fund.debts.length === 0 ? (
        <Kosong
          ikon={<IHandCoins size={32} />}
          teks="Belum ada catatan utang atau piutang."
          aksi={
            <Tombol kecil onClick={() => { setEditItem(null); setBukaForm(true); }}>
              <IPlus size={16} /> Buat catatan pertama
            </Tombol>
          }
        />
      ) : daftarTersaring.length === 0 ? (
        <Kosong ikon={<IHandCoins size={30} />} teks="Tidak ada catatan yang cocok dengan filter atau pencarian." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {daftarTersaring.map((d, i) => {
            const sisa = Math.max(0, d.totalNominal - d.terbayar);
            const persen = d.totalNominal > 0 ? (d.terbayar / d.totalNominal) * 100 : 0;
            const isLunas = d.status === "lunas" || sisa === 0;
            const isJatuhTempoLewat = !isLunas && d.tenggat && d.tenggat < todayStr;
            const akunNama = d.akunId ? fund.petaAkun.get(d.akunId)?.name : null;
            const bukaRiwayat = Boolean(riwayatTerbuka[d.id]);

            return (
              <Card key={d.id} indeks={i} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${d.tipe === "piutang" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                          {d.tipe === "piutang" ? "Piutang" : "Utang"}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isLunas ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {isLunas ? "Lunas" : "Belum lunas"}
                        </span>
                        {isJatuhTempoLewat ? (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Lewat tempo
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 truncate text-base font-semibold text-slate-900">{d.pihak}</h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        Mulai {formatTanggal(d.tanggalMulai)}
                        {d.tenggat ? ` • tempo ${formatTanggal(d.tenggat)}` : ""}
                        {akunNama ? ` • ${akunNama}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <TombolIkon label={`Ubah catatan ${d.pihak}`} varian="sukses" onClick={() => { setEditItem(d); setBukaForm(true); }}>
                        <IPencil size={17} />
                      </TombolIkon>
                      <TombolIkon
                        label={`Hapus catatan ${d.pihak}`}
                        varian="bahaya"
                        onClick={() => {
                          if (confirm(`Hapus catatan ${d.tipe} pihak "${d.pihak}"?`)) {
                            fund.hapusUtang(d.id);
                          }
                        }}
                      >
                        <ITrash size={17} />
                      </TombolIkon>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Progres pelunasan</span>
                      <span className="font-semibold text-slate-700">{Math.round(persen)}%</span>
                    </div>
                    <div className="mt-2">
                      <Progress persen={persen} label={`Progres pelunasan ${d.pihak}`} />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500">Total</p>
                        <p className="tnum mt-0.5 truncate font-semibold text-slate-700">{formatUang(d.totalNominal)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Terbayar</p>
                        <p className="tnum mt-0.5 truncate font-semibold text-emerald-700">{formatUang(d.terbayar)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Sisa</p>
                        <p className={`tnum mt-0.5 truncate font-semibold ${sisa > 0 ? "text-rose-600" : "text-emerald-700"}`}>{formatUang(sisa)}</p>
                      </div>
                    </div>
                  </div>

                  {d.catatan ? <p className="mt-2.5 text-xs italic text-slate-500">&quot;{d.catatan}&quot;</p> : null}

                  {d.akunId && !kasSudahTercatat(d) ? (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed">
                      <p className="font-semibold text-amber-800">Saldo {akunNama ?? "dompet"} belum disesuaikan.</p>
                      <p className="mt-1 text-slate-600">
                        Catatan ini dibuat sebelum fitur potong otomatis. Sesuaikan saldo sebesar{" "}
                        <span className="font-semibold text-slate-900">{formatUang(d.totalNominal)}</span>.
                      </p>
                      <div className="mt-2">
                        <Tombol kecil onClick={() => handleSesuaikan(d)} disabled={sesuaikanBusy === d.id}>
                          <IHandCoins size={15} /> {sesuaikanBusy === d.id ? "Memproses…" : "Sesuaikan saldo sekarang"}
                        </Tombol>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRiwayat(d.id)}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800"
                      aria-expanded={bukaRiwayat}
                    >
                      Riwayat cicilan ({d.riwayat ? d.riwayat.length : 0})
                      <IChevron size={14} className={`transition-transform ${bukaRiwayat ? "rotate-90" : ""}`} />
                    </button>

                    {!isLunas ? (
                      <Tombol kecil onClick={() => setBayarItem(d)}>
                        <IHandCoins size={15} /> {d.tipe === "utang" ? "Bayar cicilan" : "Terima bayaran"}
                      </Tombol>
                    ) : null}
                  </div>

                  {bukaRiwayat ? (
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      {!d.riwayat || d.riwayat.length === 0 ? (
                        <p className="py-1 text-center text-xs text-slate-500">Belum ada riwayat pembayaran.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {d.riwayat.map((r) => {
                            const rAkun = r.akunId ? fund.petaAkun.get(r.akunId)?.name : null;
                            return (
                              <div key={r.id} className="flex items-center justify-between py-2 text-xs">
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-700">
                                    {formatTanggal(r.tanggal)}
                                    {rAkun ? <span className="font-normal text-slate-500"> via {rAkun}</span> : null}
                                  </p>
                                  {r.catatan ? <p className="truncate text-[11px] text-slate-500">{r.catatan}</p> : null}
                                </div>
                                <p className="tnum shrink-0 font-semibold text-emerald-700">+{formatUang(r.jumlah)}</p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {bukaForm ? (
        <ModalTambahUtang
          item={editItem}
          onTutup={() => {
            setBukaForm(false);
            setEditItem(null);
          }}
        />
      ) : null}

      {bayarItem ? (
        <ModalBayarCicilan item={bayarItem} onTutup={() => setBayarItem(null)} />
      ) : null}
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
  const [nominalStr, setNominalStr] = useState(item ? formatRibuan(item.totalNominal) : "");
  const [terbayarAwalStr, setTerbayarAwalStr] = useState(item && item.terbayar > 0 ? formatRibuan(item.terbayar) : "");
  const [tanggalMulai, setTanggalMulai] = useState(item?.tanggalMulai ?? new Date().toISOString().slice(0, 10));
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
    <Modal judul={item ? `Ubah catatan ${item.pihak}` : "Tambah utang / piutang"} onTutup={onTutup}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{galat}</div>
        ) : null}

        <Field label="Jenis catatan">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTipe("piutang")}
              className={`min-h-[52px] cursor-pointer rounded-xl border p-2.5 text-xs transition-colors ${
                tipe === "piutang"
                  ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="block font-semibold">Piutang</span>
              <span className="text-[10px] text-slate-500">Saya meminjamkan uang</span>
            </button>
            <button
              type="button"
              onClick={() => setTipe("utang")}
              className={`min-h-[52px] cursor-pointer rounded-xl border p-2.5 text-xs transition-colors ${
                tipe === "utang"
                  ? "border-rose-200 bg-rose-50 font-semibold text-rose-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="block font-semibold">Utang</span>
              <span className="text-[10px] text-slate-500">Saya meminjam uang</span>
            </button>
          </div>
        </Field>

        <Field label="Nama pihak">
          <Input
            value={pihak}
            onChange={(e) => setPihak(e.target.value)}
            placeholder="cth: Budi, BCA Paylater, teman kantor"
            maxLength={60}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Total pinjaman (Rp)">
            <InputRupiah value={nominalStr} onChange={(e) => setNominalStr(e.target.value)} placeholder="0" />
          </Field>
          <Field label="Sudah terbayar (Rp)">
            <InputRupiah value={terbayarAwalStr} onChange={(e) => setTerbayarAwalStr(e.target.value)} placeholder="0" />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Tanggal mulai">
            <Input type="date" value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} />
          </Field>
          <Field label="Jatuh tempo (opsional)">
            <Input type="date" value={tenggat} onChange={(e) => setTenggat(e.target.value)} />
          </Field>
        </div>

        <Field label="Dompet terkait (opsional)">
          <Select value={akunId} onChange={(e) => setAkunId(e.target.value)}>
            <option value="">Tanpa dompet khusus</option>
            {fund.accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})</option>
            ))}
          </Select>
        </Field>

        {!item && akunId && akunTerpilih ? (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-emerald-800">Saldo otomatis disesuaikan</p>
            <p className="mt-1">
              Saldo <span className="font-semibold text-slate-800">{akunTerpilih.name}</span> ({formatUang(saldoAkunTerpilih)}) akan{" "}
              {tipe === "piutang" ? (
                <span className="font-semibold text-rose-700">berkurang</span>
              ) : (
                <span className="font-semibold text-emerald-700">bertambah</span>
              )}{" "}
              sebesar nominal pinjaman.
            </p>
          </div>
        ) : null}

        <Field label="Catatan (opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: keperluan renovasi, janji bayar akhir bulan"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Tombol varian="kedua" type="button" onClick={onTutup}>Batal</Tombol>
          <Tombol type="submit"><ICheck size={16} /> Simpan catatan</Tombol>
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
  const [akunId, setAkunId] = useState(item.akunId ?? fund.accounts[0]?.id ?? "");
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
      judul={item.tipe === "utang" ? `Bayar cicilan ke ${item.pihak}` : `Terima cicilan dari ${item.pihak}`}
      onTutup={onTutup}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {galat ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{galat}</div>
        ) : null}

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
          <span className="text-slate-500">Sisa belum lunas</span>
          <span className="text-sm font-bold text-slate-900">{formatUang(sisa)}</span>
        </div>

        <Field label="Nominal pembayaran (Rp)">
          <InputRupiah value={jumlahStr} onChange={(e) => setJumlahStr(e.target.value)} placeholder="0" />
        </Field>

        {sisa > 0 ? (
          <button
            type="button"
            onClick={() => setJumlahStr(formatRibuan(sisa))}
            className="cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
          >
            Lunasi seluruh sisa ({formatUang(sisa)})
          </button>
        ) : null}

        <Field label="Tanggal pembayaran">
          <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>

        <Field label="Dompet sumber">
          <Select value={akunId} onChange={(e) => setAkunId(e.target.value)}>
            <option value="">Tanpa potong / tambah saldo</option>
            {fund.accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({formatUang(fund.saldoPerAkun.get(a.id) ?? 0)})</option>
            ))}
          </Select>
        </Field>

        {akunId ? (
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={catatKeTransaksi}
              onChange={(e) => setCatatKeTransaksi(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded accent-emerald-600"
            />
            <span>
              Catat otomatis sebagai mutasi ({item.tipe === "utang" ? "pengeluaran" : "pemasukan"})
            </span>
          </label>
        ) : null}

        <Field label="Catatan (opsional)">
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth: cicilan pertama via transfer"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Tombol varian="kedua" type="button" onClick={onTutup}>Batal</Tombol>
          <Tombol type="submit"><ICheck size={16} /> Konfirmasi pembayaran</Tombol>
        </div>
      </form>
    </Modal>
  );
}
