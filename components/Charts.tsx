"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRp } from "@/lib/format";

/** Angka ringkas untuk sumbu/center chart: 8,5 jt, 850 rb, dst. */
function formatRingkas(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (abs >= 1_000) return `${Math.round(n / 1_000).toLocaleString("id-ID")} rb`;
  return String(Math.round(n));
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
  if (!data.length)
    return <p className="py-10 text-center text-sm text-slate-500">Belum ada data pengeluaran.</p>;
  const total = data.reduce((s, d) => s + d.nilai, 0);
  return (
    <div>
      <div className="h-56 sm:h-64" role="img" aria-label={`Diagram lingkaran pengeluaran. Total ${formatRp(total)} dalam ${data.length} kategori. Terbesar: ${data[0]?.nama} ${formatRp(data[0]?.nilai ?? 0)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie data={data} dataKey="nilai" nameKey="nama" outerRadius={76} innerRadius={48} paddingAngle={2} strokeWidth={2} stroke="#ffffff">
              {data.map((d, i) => (
                <Cell key={i} fill={d.warna} />
              ))}
            </Pie>
            <Tooltip content={<TooltipKartu />} />
            <Legend
              wrapperStyle={{ fontSize: 11, color: "#475569", paddingTop: 4 }}
              formatter={(nama: string, entry?: { payload?: { nilai?: number } }) => (
                <span className="text-slate-600">{`${nama} • ${formatRp(Number(entry?.payload?.nilai ?? 0))}`}</span>
              )}
            />
            <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" style={{ fill: "#0f172a", fontSize: 12, fontWeight: 700 }}>
              Total
            </text>
            <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" style={{ fill: "#64748b", fontSize: 10, fontWeight: 500 }}>
              Rp {formatRingkas(total)}
            </text>
          </PieChart>
        </ResponsiveContainer>
      </div>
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
