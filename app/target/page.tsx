"use client";

import { useState } from "react";
import { useFund } from "@/hooks/useFund";
import { Card, Field, Input, InputRupiah, JudulHalaman, Kosong, Modal, Progress, Tombol, TombolIkon } from "@/components/ui";
import { IPencil, IPlus, ITarget, ITrash } from "@/components/icons";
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
        judul="Target"
        sub="Dana darurat, liburan, atau impianmu — pantau progresnya"
        aksi={
          <Tombol onClick={() => { setEditId(null); setBuka(true); }}>
            <IPlus size={18} /> Target baru
          </Tombol>
        }
      />

      {fund.goals.length === 0 ? (
        <Kosong
          ikon={<ITarget size={30} />}
          teks="Belum ada target menabung. Buat target pertamamu."
          aksi={<Tombol kecil onClick={() => setBuka(true)}><IPlus size={16} /> Buat target</Tombol>}
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fund.goals.map((g, i) => {
            const persen = g.target > 0 ? (g.terkumpul / g.target) * 100 : 0;
            return (
              <Card key={g.id} indeks={i}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-slate-900">{g.nama}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {g.tenggat ? `Tenggat ${formatTanggal(g.tenggat)}` : "Tanpa tenggat"}
                      {g.catatan ? ` • ${g.catatan}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <TombolIkon label={`Ubah target ${g.nama}`} varian="sukses" onClick={() => { setEditId(g.id); setBuka(true); }}>
                      <IPencil size={17} />
                    </TombolIkon>
                    <TombolIkon label={`Hapus target ${g.nama}`} varian="bahaya" onClick={() => confirm("Hapus target ini?") && fund.hapusTarget(g.id)}>
                      <ITrash size={17} />
                    </TombolIkon>
                  </div>
                </div>

                <p className="tnum mt-3 text-sm text-slate-500">
                  <b className="text-base font-bold text-slate-900">{formatUang(g.terkumpul)}</b>{" "}
                  dari {formatUang(g.target)}
                </p>
                <div className="mt-2.5">
                  <Progress persen={persen} label={`Progres ${g.nama}`} />
                </div>
                <p className="tnum mt-1.5 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-700">{Math.round(Math.min(100, persen))}% tercapai</span>
                  {" • "}
                  <span>sisa <b className="font-semibold text-slate-700">{formatUang(Math.max(0, g.target - g.terkumpul))}</b></span>
                </p>

                <div className="mt-4">
                  <Tombol kecil varian="kedua" penuh onClick={() => setNabungId(g.id)}>
                    <IPlus size={16} /> Setor / tarik tabungan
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
    <Modal judul={lama ? "Ubah target" : "Target baru"} onTutup={onTutup}>
      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <Field label="Nama target" error={galat && !nama.trim() ? galat : undefined}>
          <Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="cth: Dana darurat, DP rumah, liburan" maxLength={60} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target (Rp)">
            <InputRupiah value={targetStr} onChange={(e) => setTargetStr(e.target.value)} placeholder="10.000.000" required />
          </Field>
          <Field label="Sudah terkumpul (Rp)">
            <InputRupiah value={terkumpulStr} onChange={(e) => setTerkumpulStr(e.target.value)} placeholder="0" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tenggat (opsional)">
            <Input type="date" value={tenggat} onChange={(e) => setTenggat(e.target.value)} />
          </Field>
          <Field label="Catatan (opsional)">
            <Input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="cth: target 6 bulan" maxLength={120} />
          </Field>
        </div>
        {galat && nama.trim() ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {galat}
          </div>
        ) : null}
        <Tombol type="submit" penuh>Simpan target</Tombol>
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
    <Modal judul={`Setor / tarik: ${goal.nama}`} onTutup={onTutup}>
      <div className="mb-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <p className="tnum">
          Terkumpul: <b className="font-bold text-emerald-700">{formatUang(goal.terkumpul)}</b>
          {" • "}
          <span>Target: {formatUang(goal.target)}</span>
        </p>
      </div>
      <form onSubmit={kirim} className="grid gap-3.5" noValidate>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="tablist" aria-label="Aksi tabungan">
          <button
            type="button"
            role="tab"
            aria-selected={arah === "tambah"}
            onClick={() => setArah("tambah")}
            className={`min-h-[44px] cursor-pointer rounded-lg py-2 transition-colors ${
              arah === "tambah" ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Setor tabungan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={arah === "tarik"}
            onClick={() => setArah("tarik")}
            className={`min-h-[44px] cursor-pointer rounded-lg py-2 transition-colors ${
              arah === "tarik" ? "bg-white text-rose-700 shadow-sm ring-1 ring-rose-100" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Tarik tabungan
          </button>
        </div>
        <Field label="Nominal (Rp)" error={galat}>
          <InputRupiah value={jumStr} onChange={(e) => setJumStr(e.target.value)} placeholder="200.000" required />
        </Field>
        <Tombol type="submit" penuh>{arah === "tambah" ? "Tambahkan ke tabungan" : "Tarik dari tabungan"}</Tombol>
      </form>
    </Modal>
  );
}
