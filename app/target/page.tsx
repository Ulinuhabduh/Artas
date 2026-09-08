"use client";

import { useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, Input, InputRupiah, JudulHalaman, Kosong, Modal, Progress, Tombol, TombolIkon } from "@/components/ui";
import { IPlus, IPencil, ITrash, ITarget } from "@/components/icons";
import { formatRibuan, formatTanggal, parseRp } from "@/lib/format";
import { usePrivacy } from "@/lib/privacy";

export default function TargetPage() {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const [buka, setBuka] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [nabungId, setNabungId] = useState<string | null>(null);

  return (
    <div>
      <JudulHalaman
        judul="Target Tabungan"
        sub="Dana darurat, liburan, DP rumah — pantau progresnya"
        aksi={<Tombol onClick={() => { setEditId(null); setBuka(true); }}><IPlus size={18} /> Target baru</Tombol>}
      />

      {fund.goals.length === 0 ? (
        <Kosong ikon={<ITarget size={32} />} teks="Belum ada target menabung. Buat target impian pertamamu yuk." aksi={<Tombol kecil onClick={() => setBuka(true)}><IPlus size={16} /> Buat target</Tombol>} />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fund.goals.map((g, i) => {
            const persen = g.target > 0 ? (g.terkumpul / g.target) * 100 : 0;
            return (
              <Card key={g.id} indeks={i}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-bold tracking-tight text-white">{g.nama}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {g.tenggat ? `Tenggat: ${formatTanggal(g.tenggat)}` : "Tanpa tenggat waktu"}
                      {g.catatan ? ` • ${g.catatan}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <TombolIkon label={`Ubah target ${g.nama}`} varian="sukses" onClick={() => { setEditId(g.id); setBuka(true); }}><IPencil size={18} /></TombolIkon>
                    <TombolIkon label={`Hapus target ${g.nama}`} varian="bahaya" onClick={() => confirm("Hapus target ini?") && fund.hapusTarget(g.id)}><ITrash size={18} /></TombolIkon>
                  </div>
                </div>
                <p className="tnum mt-3 text-sm text-slate-200">
                  <b className="font-bold text-white">{formatUang(g.terkumpul)}</b>{" "}
                  <span className="text-slate-400">dari target {formatUang(g.target)}</span>
                </p>
                <div className="mt-2.5">
                  <Progress persen={persen} label={`Progres ${g.nama}`} />
                </div>
                <p className="tnum mt-1.5 text-xs text-slate-400">
                  <span className="font-bold text-emerald-400">{Math.round(Math.min(100, persen))}% tercapai</span>
                  {" • "}
                  <span>sisa <b className="font-semibold text-slate-200">{formatUang(Math.max(0, g.target - g.terkumpul))}</b></span>
                </p>
                <div className="mt-4 flex flex-col sm:flex-row gap-2">
                  <Tombol kecil varian="kedua" penuh onClick={() => setNabungId(g.id)}>
                    <IPlus size={16} /> Nabung / Tarik Saldo
                  </Tombol>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {buka ? (
        <FormTarget editId={editId} onTutup={() => { setBuka(false); setEditId(null); }} />
      ) : null}

      {nabungId ? (
        <FormNabung goalId={nabungId} onTutup={() => setNabungId(null)} />
      ) : null}
    </div>
  );
}

function FormTarget({ editId, onTutup }: { editId: string | null; onTutup: () => void }) {
  const fund = useFund();
  const lama = editId ? fund.goals.find((g) => g.id === editId) ?? null : null;
  const [nama, setNama] = useState(lama?.nama ?? "");
  const [targetStr, setTargetStr] = useState(lama ? formatRibuan(lama.target) : "");
  const [terkumpulStr, setTerkumpulStr] = useState(lama && lama.terkumpul > 0 ? formatRibuan(lama.terkumpul) : "");
  const [tenggat, setTenggat] = useState(lama?.tenggat ?? "");
  const [catatan, setCatatan] = useState(lama?.catatan ?? "");
  const [galat, setGalat] = useState("");

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const target = parseRp(targetStr);
    const terkumpul = parseRp(terkumpulStr);
    if (!nama.trim()) { setGalat("Nama target wajib diisi."); return; }
    if (!target || target <= 0) { setGalat("Nominal target harus lebih dari Rp0."); return; }
    const d = { nama: nama.trim(), target, terkumpul, tenggat: tenggat || undefined, catatan: catatan || undefined };
    if (lama) await fund.ubahTarget(lama.id, d);
    else await fund.tambahTarget(d);
    onTutup();
  }

  return (
    <Modal judul={lama ? "Ubah target tabungan" : "Target tabungan baru"} onTutup={onTutup}>
      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <Field label="Nama target impian" error={galat && !nama.trim() ? galat : undefined}>
          <Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="cth: Dana Darurat, DP Rumah, Liburan" maxLength={60} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sasaran target (Rp)">
            <InputRupiah value={targetStr} onChange={(e) => setTargetStr(e.target.value)} placeholder="10.000.000" required />
          </Field>
          <Field label="Sudah terkumpul (Rp)">
            <InputRupiah value={terkumpulStr} onChange={(e) => setTerkumpulStr(e.target.value)} placeholder="0" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tenggat waktu (opsional)">
            <Input type="date" value={tenggat} onChange={(e) => setTenggat(e.target.value)} />
          </Field>
          <Field label="Catatan (opsional)">
            <Input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Target 6 bulan" maxLength={120} />
          </Field>
        </div>
        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
            {galat}
          </div>
        ) : null}
        <Tombol type="submit" penuh>Simpan Target</Tombol>
      </form>
    </Modal>
  );
}

function FormNabung({ goalId, onTutup }: { goalId: string; onTutup: () => void }) {
  const fund = useFund();
  const { formatUang } = usePrivacy();
  const g = fund.goals.find((x) => x.id === goalId);
  const [jumStr, setJumStr] = useState("");
  const [arah, setArah] = useState<"tambah" | "tarik">("tambah");
  const [galat, setGalat] = useState("");

  if (!g) return null;
  const goal = g;

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    const j = parseRp(jumStr);
    if (!j || j <= 0) { setGalat("Nominal harus lebih dari Rp0."); return; }
    await fund.nabungTarget(goal.id, arah === "tambah" ? j : -j);
    onTutup();
  }

  return (
    <Modal judul={`Nabung: ${goal.nama}`} onTutup={onTutup}>
      <div className="mb-4 rounded-xl border border-white/[0.06] bg-slate-900/50 p-3 text-xs leading-relaxed text-slate-300">
        <p className="tnum">
          Terkumpul saat ini: <b className="font-bold text-emerald-400">{formatUang(goal.terkumpul)}</b>
          {" • "}
          <span className="text-slate-400">Target: {formatUang(goal.target)}</span>
        </p>
      </div>
      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-slate-950/70 p-1 text-sm font-bold" role="tablist" aria-label="Aksi tabungan">
          <button
            type="button"
            role="tab"
            aria-selected={arah === "tambah"}
            onClick={() => setArah("tambah")}
            className={`min-h-[44px] cursor-pointer rounded-lg py-2 transition-all duration-200 ${
              arah === "tambah" ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30 shadow-sm" : "text-slate-400 hover:text-white"
            }`}
          >
            + Setor Tabungan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={arah === "tarik"}
            onClick={() => setArah("tarik")}
            className={`min-h-[44px] cursor-pointer rounded-lg py-2 transition-all duration-200 ${
              arah === "tarik" ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30 shadow-sm" : "text-slate-400 hover:text-white"
            }`}
          >
            − Tarik Tabungan
          </button>
        </div>
        <Field label="Nominal (Rp)" error={galat}>
          <InputRupiah value={jumStr} onChange={(e) => setJumStr(e.target.value)} placeholder="200.000" required />
        </Field>
        <Tombol type="submit" penuh>{arah === "tambah" ? "Tambahkan ke Tabungan" : "Tarik dari Tabungan"}</Tombol>
      </form>
    </Modal>
  );
}
