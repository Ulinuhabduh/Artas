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

function TooltipKartu({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number | string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#192134]/95 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
      {label ? <p className="mb-1 font-bold tracking-tight text-white">{label}</p> : null}
      {payload.map((p) => (
        <p key={p.name} className="tnum flex items-center gap-2 py-0.5 text-slate-300">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color ?? "#10b981" }} />
          <span>{p.name}:</span>
          <b className="font-bold text-white">{formatRp(Number(p.value))}</b>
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
    return <p className="py-10 text-center text-sm font-medium text-slate-400">Belum ada data pengeluaran.</p>;
  const total = data.reduce((s, d) => s + d.nilai, 0);
  return (
    <div>
      <div className="h-56 sm:h-64" role="img" aria-label={`Diagram lingkaran pengeluaran. Total ${formatRp(total)} dalam ${data.length} kategori. Terbesar: ${data[0]?.nama} ${formatRp(data[0]?.nilai ?? 0)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie data={data} dataKey="nilai" nameKey="nama" outerRadius={76} innerRadius={48} paddingAngle={2} strokeWidth={2} stroke="#192134">
              {data.map((d, i) => (
                <Cell key={i} fill={d.warna} />
              ))}
            </Pie>
            <Tooltip content={<TooltipKartu />} />
            <Legend
              wrapperStyle={{ fontSize: 11, color: "#cbd5e1", paddingTop: 4 }}
              formatter={(nama: string, entry?: { payload?: { nilai?: number } }) => (
                <span className="text-slate-300">{`${nama} • ${formatRp(Number(entry?.payload?.nilai ?? 0))}`}</span>
              )}
            />
            <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" className="fill-white" fontSize={12} fontWeight={700}>
              Total
            </text>
            <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-400 font-medium" fontSize={10}>
              {formatRp(total)}
            </text>
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Fallback tabel: makna tidak hanya lewat warna */}
      <ul className="mt-3 grid gap-1.5 text-xs text-slate-400">
        {data.slice(0, 3).map((d) => (
          <li key={d.nama} className="tnum flex items-center justify-between rounded-lg bg-slate-900/40 px-2.5 py-1">
            <span className="font-semibold text-slate-200">{d.nama}</span>
            <span className="font-medium text-slate-300">{formatRp(d.nilai)} ({total ? Math.round((d.nilai / total) * 100) : 0}%)</span>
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
  if (!data.length)
    return <p className="py-10 text-center text-sm font-medium text-slate-400">Belum ada data transaksi.</p>;
  return (
    <div className="h-56 sm:h-64" role="img" aria-label="Diagram batang arus kas enam bulan terakhir.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barCategoryGap="20%" margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
          <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={{ stroke: "rgba(255, 255, 255, 0.1)" }} />
          <YAxis width={40} tick={{ fontSize: 10, fill: "#94a3b8" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
          <Tooltip content={<TooltipKartu />} cursor={{ fill: "rgba(255, 255, 255, 0.04)" }} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "#cbd5e1", paddingTop: 4 }}
            formatter={(nama: string) => <span className="text-slate-300">{nama}</span>}
          />
          <Bar dataKey="masuk" name="Pemasukan" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={30} />
          <Bar dataKey="keluar" name="Pengeluaran" fill="#f43f5e" radius={[5, 5, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
