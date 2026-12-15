"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IEye,
  IEyeOff,
  IGrid,
  IHome,
  IPlus,
  IReceipt,
  IWallet,
} from "./icons";
import { usePrivacy } from "@/lib/privacy";

const MENU_LAINNYA = ["/lainnya", "/anggaran", "/target", "/utang", "/laporan", "/pengaturan"];

export default function Nav() {
  const pathname = usePathname();
  // Static export memakai trailing slash ("/dompet/"), samakan sebelum dibandingkan.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const { privasi, togglePrivasi } = usePrivacy();
  const lainnyaAktif = MENU_LAINNYA.includes(path);

  return (
    <>
      <header className="border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full">
              <Image
                src="/logo-artas.png"
                alt=""
                width={40}
                height={40}
                priority
                className="h-full w-full scale-110 object-cover"
              />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">Artas</span>
          </Link>

          <button
            type="button"
            onClick={togglePrivasi}
            aria-pressed={privasi}
            aria-label={privasi ? "Tampilkan saldo" : "Sembunyikan saldo"}
            title={privasi ? "Tampilkan saldo" : "Sembunyikan saldo"}
            className={`inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border transition-colors ${
              privasi
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            {privasi ? <IEyeOff size={18} /> : <IEye size={18} />}
          </button>
        </div>
      </header>

      {/* Dock navigasi mengambang di tengah bawah */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
      >
        <ul className="grid w-full max-w-[440px] grid-cols-5 items-end rounded-[26px] border border-slate-200 bg-white/95 px-2 py-1.5 shadow-[0_12px_35px_-8px_rgba(15,23,42,0.3)] backdrop-blur-xl">
          <DockItem href="/" label="Dasbor" Ikon={IHome} aktif={path === "/"} />
          <DockItem href="/transaksi" label="Transaksi" Ikon={IReceipt} aktif={path === "/transaksi"} />

          <li>
            <Link
              href="/transaksi#baru"
              aria-label="Catat transaksi baru"
              className="flex min-h-[58px] flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold text-emerald-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-white shadow-sm">
                <IPlus size={22} />
              </span>
              <span>Catat</span>
            </Link>
          </li>

          <DockItem href="/dompet" label="Dompet" Ikon={IWallet} aktif={path === "/dompet"} />
          <DockItem href="/lainnya" label="Lainnya" Ikon={IGrid} aktif={lainnyaAktif} />
        </ul>
      </nav>
    </>
  );
}

function DockItem({
  href,
  label,
  Ikon,
  aktif,
}: {
  href: string;
  label: string;
  Ikon: (p: { size?: number }) => React.JSX.Element;
  aktif: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={aktif ? "page" : undefined}
        className="flex min-h-[58px] flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold"
      >
        <span
          className={`flex h-8 w-11 items-center justify-center rounded-full transition-colors ${
            aktif ? "bg-emerald-50 text-emerald-700" : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
          }`}
        >
          <Ikon size={20} />
        </span>
        <span className={aktif ? "text-emerald-800" : "text-slate-500"}>{label}</span>
      </Link>
    </li>
  );
}
