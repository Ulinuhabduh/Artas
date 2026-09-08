"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IBar,
  IDatabase,
  IHome,
  IPie,
  IReceipt,
  ITarget,
  IGear,
} from "./icons";

const MENU = [
  { href: "/", label: "Dasbor", Ikon: IHome },
  { href: "/transaksi", label: "Transaksi", Ikon: IReceipt },
  { href: "/anggaran", label: "Anggaran", Ikon: IPie },
  { href: "/target", label: "Target", Ikon: ITarget },
  { href: "/laporan", label: "Laporan", Ikon: IBar },
  { href: "/pengaturan", label: "Data", Ikon: IDatabase },
];

/** Mobile hanya 5 item (aturan nav), "Data" pindah ke gear header. */
const MENU_MOBILE = MENU.slice(0, 5);

export default function Nav() {
  const path = usePathname();
  const dataAktif = path === "/pengaturan";
  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 flex-col gap-1 border-r border-white/[0.08] bg-[#192134]/60 p-5 backdrop-blur-2xl lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <span className="font-display flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-xl font-black text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.35)]">
            A
          </span>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-white">Artas</p>
            <p className="text-xs text-slate-400">Keuangan personal lokal</p>
          </div>
        </div>
        <nav aria-label="Navigasi utama">
          <ul className="flex flex-col gap-1.5">
            {MENU.map((m) => {
              const aktif = path === m.href;
              return (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    aria-current={aktif ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                      aktif
                        ? "bg-gradient-to-r from-emerald-500 to-emerald-600 font-bold text-slate-950 shadow-[0_4px_16px_rgba(16,185,129,0.3)]"
                        : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <m.Ikon size={20} className={aktif ? "text-slate-950" : "text-slate-400"} />
                    <span>{m.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-auto rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 text-xs leading-relaxed text-slate-400">
          <p className="font-medium text-slate-300">Penyimpanan Lokal</p>
          <p className="mt-1">Data aman di browser ini. Simpan cadangan JSON secara berkala.</p>
        </div>
      </aside>

      {/* Header mobile */}
      <header className="sticky top-0 z-30 flex w-full items-center justify-between border-b border-white/[0.08] bg-[#0f172a]/90 px-4 pb-3 pt-[max(env(safe-area-inset-top),0.75rem)] backdrop-blur-xl lg:hidden">
        <Link href="/" className="flex items-center gap-2.5 transition-opacity active:opacity-75">
          <span className="font-display flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-lg font-black text-slate-950 shadow-sm shadow-emerald-500/20">
            A
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="font-display text-base font-bold leading-tight text-white">Artas</p>
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" title="Data lokal aktif" />
            </div>
            <p className="text-[11px] font-medium text-slate-400">Keuangan Personal</p>
          </div>
        </Link>
        <Link
          href="/pengaturan"
          aria-label="Data dan pengaturan"
          aria-current={dataAktif ? "page" : undefined}
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-all duration-200 active:scale-95 ${
            dataAktif
              ? "bg-emerald-500 font-bold text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              : "border border-white/10 bg-slate-900/60 text-slate-300 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <IGear size={21} />
        </Link>
      </header>

      {/* Bottom nav mobile: maksimal 5 item */}
      <nav aria-label="Navigasi seluler" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#121b2f]/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1 backdrop-blur-2xl shadow-[0_-4px_24px_rgba(0,0,0,0.5)] lg:hidden">
        <ul className="grid grid-cols-5">
          {MENU_MOBILE.map((m) => {
            const aktif = path === m.href;
            return (
              <li key={m.href}>
                <Link
                  href={m.href}
                  aria-current={aktif ? "page" : undefined}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-1 text-[10px] sm:text-[11px] font-semibold tracking-tight transition-all duration-150 active:scale-95 select-none ${
                    aktif ? "text-emerald-400 font-bold" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span className={`flex h-7 w-11 items-center justify-center rounded-full transition-all duration-200 ${
                    aktif ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/35 shadow-[0_0_10px_rgba(16,185,129,0.25)]" : "text-slate-400"
                  }`}>
                    <m.Ikon size={19} />
                  </span>
                  <span className="truncate max-w-[62px] text-center">{m.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
