"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type LabelProps,
} from "recharts";
import { formatRp } from "@/lib/format";

/** Angka ringkas untuk sumbu chart: 8,5 jt, 850 rb, dst. */
function formatRingkas(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (abs >= 1_000) return `${Math.round(n / 1_000).toLocaleString("id-ID")} rb`;
  return String(Math.round(n));
}

interface ItemDonat {
  nama: string;
  nilai: number;
  warna: string;
}

interface LabelDonatLayout {
  nama: string;
  persen: number;
  warna: string;
  sisi: 1 | -1;
  cos: number;
  sx: number;
  sy: number;
  mx: number;
  my: number;
  x: number;
  y: number;
}

interface TataLetakDonat {
  radiusLuar: number;
  radiusDalam: number;
  labels: LabelDonatLayout[];
}

const SUDUT_AWAL = 90;
const RADIUS_MAKS = 88;
const JARAK_ANTAR_LABEL = 34;

/**
 * Hitung tata letak donat & semua labelnya sekaligus.
 * Label ditempatkan di kolom kiri/kanan yang sejajar, lalu disebar vertikal
 * agar tidak bertumpuk; label di dekat garis vertikal boleh pindah sisi
 * supaya kolom kiri dan kanan seimbang.
 */
function tataLetakDonat(
  data: ItemDonat[],
  total: number,
  lebar: number,
  tinggi: number
): TataLetakDonat {
  const batasNama = lebar >= 440 ? 22 : lebar >= 300 ? 13 : 10;
  const panjangTerpanjang = data.reduce((maks, d) => Math.max(maks, d.nama.length), 0);
  const lebarMaksNama = Math.min(panjangTerpanjang, batasNama) * 6.4;
  const cx = lebar / 2;
  const cy = tinggi / 2;
  const radiusLuar = Math.max(
    42,
    Math.min(RADIUS_MAKS, tinggi / 2 - 24, lebar / 2 - lebarMaksNama - 22)
  );
  const radiusDalam = Math.round(radiusLuar * 0.66);

  const tepi = 4;
  const jarakTeks = 4;
  const tepiDot = tepi + lebarMaksNama + jarakTeks;
  const dotKiri = Math.max(tepiDot, cx - radiusLuar - 26);
  const dotKanan = Math.min(lebar - tepiDot, cx + radiusLuar + 26);

  let sudut = SUDUT_AWAL;
  const labels = data.map((d) => {
    const persen = total > 0 ? d.nilai / total : 0;
    const mid = sudut - (persen * 360) / 2;
    sudut -= persen * 360;

    const rad = (mid * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const nama = d.nama.length > batasNama ? `${d.nama.slice(0, batasNama - 1)}…` : d.nama;

    return {
      nama,
      persen,
      warna: d.warna,
      sisi: (cos >= 0 ? 1 : -1) as 1 | -1,
      cos,
      sx: cx + (radiusLuar + 2) * cos,
      sy: cy - (radiusLuar + 2) * sin,
      mx: cx + (radiusLuar + 13) * cos,
      my: cy - (radiusLuar + 13) * sin,
      x: 0,
      y: cy - (radiusLuar + 18) * sin,
    };
  });

  // Pindahkan label yang paling dekat garis vertikal jika kolom tidak seimbang.
  const batasSisi = Math.ceil(labels.length / 2);
  for (let putaran = 0; putaran < labels.length; putaran++) {
    const kiri = labels.filter((l) => l.sisi === -1).length;
    const kanan = labels.length - kiri;
    if (kiri <= batasSisi && kanan <= batasSisi) break;
    const dari: 1 | -1 = kiri > kanan ? -1 : 1;
    const kandidat = labels
      .filter((l) => l.sisi === dari && Math.abs(l.cos) < 0.4)
      .sort((a, b) => Math.abs(a.cos) - Math.abs(b.cos))[0];
    if (!kandidat) break;
    kandidat.sisi = dari === 1 ? -1 : 1;
  }

  for (const l of labels) l.x = l.sisi === 1 ? dotKanan : dotKiri;

  // Sebar label per kolom secara vertikal agar tidak bertumpuk.
  const minY = 18;
  const maxY = tinggi - 18;
  for (const sisi of [1, -1] as const) {
    const kolom = labels.filter((l) => l.sisi === sisi).sort((a, b) => a.y - b.y);
    if (!kolom.length) continue;
    const jarak = Math.min(JARAK_ANTAR_LABEL, (maxY - minY) / Math.max(1, kolom.length - 1));
    let batas = minY - jarak;
    for (const l of kolom) {
      l.y = Math.max(l.y, batas + jarak);
      batas = l.y;
    }
    const bawah = kolom[kolom.length - 1];
    if (bawah.y > maxY) {
      bawah.y = maxY;
      for (let i = kolom.length - 2; i >= 0; i--) {
        kolom[i].y = Math.min(kolom[i].y, kolom[i + 1].y - jarak);
      }
      if (kolom[0].y < minY) {
        const langkah = (maxY - minY) / Math.max(1, kolom.length - 1);
        kolom.forEach((l, i) => {
          l.y = minY + i * langkah;
        });
      }
    }
  }

  return { radiusLuar, radiusDalam, labels };
}

/** Label nama + persentase di kolom kiri/kanan donat. */
function LabelDonat({ label }: { label?: LabelDonatLayout }) {
  if (!label) return null;
  const textAnchor: "start" | "end" = label.sisi === 1 ? "start" : "end";
  const textX = label.x + label.sisi * 4;
  const persen = (label.persen * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 });

  return (
    <g style={{ pointerEvents: "none" }}>
      <path
        d={`M${label.sx},${label.sy}L${label.mx},${label.my}L${label.x},${label.my}L${label.x},${label.y}`}
        stroke={label.warna}
        strokeWidth={1}
        strokeOpacity={0.8}
        fill="none"
      />
      <circle cx={label.x} cy={label.y} r={2} fill={label.warna} />
      <text
        x={textX}
        y={label.y - 2}
        textAnchor={textAnchor}
        style={{ fontSize: 11, fontWeight: 600, fill: "#334155" }}
      >
        {label.nama}
      </text>
      <text
        x={textX}
        y={label.y + 11}
        textAnchor={textAnchor}
        style={{ fontSize: 10, fontWeight: 500, fill: "#64748b" }}
      >
        {persen}%
      </text>
    </g>
  );
}

function TooltipKartu({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number | string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      {label ? <p className="mb-1 font-bold tracking-tight text-slate-900">{label}</p> : null}
      {payload.map((p) => (
        <p key={p.name} className="tnum flex items-center gap-2 py-0.5 text-slate-600">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color ?? "#059669" }} />
          <span>{p.name}:</span>
          <b className="font-bold text-slate-900">{formatRp(Number(p.value))}</b>
        </p>
      ))}
    </div>
  );
}

export function GrafikDonat({
  data,
}: {
  data: { nama: string; nilai: number; warna: string }[];
}) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const [ukuran, setUkuran] = useState({ lebar: 0, tinggi: 0 });

  useEffect(() => {
    const el = wadahRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const lebar = entry.contentRect.width;
      const tinggi = entry.contentRect.height;
      setUkuran((prev) =>
        prev.lebar === lebar && prev.tinggi === tinggi ? prev : { lebar, tinggi }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [data.length]);

  if (!data.length)
    return <p className="py-10 text-center text-sm text-slate-500">Belum ada data pengeluaran.</p>;
  const total = data.reduce((s, d) => s + d.nilai, 0);
  const terbesar = data.reduce((a, b) => (b.nilai > a.nilai ? b : a), data[0]);
  const geometri =
    ukuran.lebar > 0
      ? tataLetakDonat(data, total, ukuran.lebar, ukuran.tinggi)
      : { radiusLuar: 66, radiusDalam: 42, labels: [] as LabelDonatLayout[] };

  return (
    <div>
      <div
        ref={wadahRef}
        className="relative -mx-2 h-64 sm:h-72"
        role="img"
        aria-label={`Diagram lingkaran pengeluaran. Total ${formatRp(total)} dalam ${data.length} kategori. Terbesar: ${terbesar.nama} ${formatRp(terbesar.nilai)}.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <Pie
              data={data}
              dataKey="nilai"
              nameKey="nama"
              outerRadius={geometri.radiusLuar}
              innerRadius={geometri.radiusDalam}
              startAngle={SUDUT_AWAL}
              endAngle={SUDUT_AWAL - 360}
              paddingAngle={2}
              strokeWidth={2}
              stroke="#ffffff"
              animationDuration={600}
            >
              {data.map((d, i) => (
                <Cell key={i} fill={d.warna} />
              ))}
              <LabelList
                dataKey="nilai"
                content={(props: LabelProps) => (
                  <LabelDonat label={geometri.labels[props.index ?? -1]} />
                )}
              />
            </Pie>
            <Tooltip content={<TooltipKartu />} />
          </PieChart>
        </ResponsiveContainer>
        {/* Teks tengah pakai lapisan HTML agar tidak terpotong potongan donat. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-tight">
          <span className="text-[11px] font-bold text-slate-900">Total</span>
          <span className="tnum text-[10px] font-medium text-slate-500">{formatRp(total)}</span>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-600 sm:text-xs">
        {data.map((d, i) => (
          <li key={`${d.nama}-${i}`} className="flex min-w-0 items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ background: d.warna }}
              aria-hidden="true"
            />
            <span className="flex min-w-0 flex-1 items-center gap-1">
              <span className="min-w-0 truncate" title={d.nama}>
                {d.nama}
              </span>
              <span className="shrink-0 text-slate-400" aria-hidden="true">
                •
              </span>
              <span className="tnum shrink-0 font-medium text-slate-700">{formatRp(d.nilai)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GrafikBar({
  data,
}: {
  data: { bulan: string; masuk: number; keluar: number }[];
}) {
  if (!data.length || !data.some((d) => d.masuk > 0 || d.keluar > 0))
    return <p className="py-10 text-center text-sm text-slate-500">Belum ada data transaksi.</p>;
  return (
    <div className="h-56 sm:h-64" role="img" aria-label="Diagram batang arus kas enam bulan terakhir.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barCategoryGap="20%" margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
          <YAxis width={52} tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} tickFormatter={(v) => formatRingkas(Number(v))} />
          <Tooltip content={<TooltipKartu />} cursor={{ fill: "rgba(15, 23, 42, 0.03)" }} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "#475569", paddingTop: 4 }}
            formatter={(nama: string) => <span className="text-slate-600">{nama}</span>}
          />
          <Bar dataKey="masuk" name="Pemasukan" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={30} />
          <Bar dataKey="keluar" name="Pengeluaran" fill="#fb7185" radius={[5, 5, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
