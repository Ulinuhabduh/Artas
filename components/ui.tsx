import { useEffect, useRef, type ReactNode } from "react";
import { IX } from "./icons";
import { formatRibuan } from "@/lib/format";

export function Card({
  children,
  className = "",
  indeks = 0,
}: {
  children: ReactNode;
  className?: string;
  indeks?: number;
}) {
  return (
    <div
      className={`anim-item rounded-2xl border border-white/[0.08] bg-[#192134]/75 p-3.5 shadow-[var(--shadow-card)] backdrop-blur-xl transition-all duration-200 hover:border-white/[0.14] hover:shadow-[var(--shadow-pop)] sm:p-5 text-slate-100 ${className}`}
      style={{ ["--i" as string]: indeks }}
    >
      {children}
    </div>
  );
}

export function JudulHalaman({
  judul,
  sub,
  aksi,
}: {
  judul: string;
  sub?: string;
  aksi?: ReactNode;
}) {
  return (
    <div className="mb-4 sm:mb-6 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-3xl">{judul}</h1>
        {sub ? <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-medium text-slate-400">{sub}</p> : null}
      </div>
      {aksi ? <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">{aksi}</div> : null}
    </div>
  );
}

export function Tombol({
  children,
  onClick,
  type = "button",
  varian = "utama",
  kecil,
  penuh,
  disabled,
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  varian?: "utama" | "kedua" | "bahaya" | "hantu";
  kecil?: boolean;
  penuh?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const base =
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 select-none";
  const uk = kecil ? "min-h-[38px] px-3.5 py-1.5 text-xs" : "min-h-[44px] px-4 py-2.5 text-sm";
  const varianCls =
    varian === "utama"
      ? "bg-gradient-to-r from-emerald-500 to-emerald-600 font-bold text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.25)] hover:from-emerald-400 hover:to-emerald-500 hover:shadow-[0_4px_20px_rgba(16,185,129,0.35)] hover:-translate-y-0.5"
      : varian === "kedua"
        ? "border border-white/10 bg-slate-800/80 text-emerald-300 hover:border-emerald-500/30 hover:bg-slate-700/80 hover:text-emerald-200"
        : varian === "bahaya"
          ? "border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
          : "text-slate-300 hover:bg-white/[0.07] hover:text-white";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${base} ${uk} ${varianCls} ${penuh ? "w-full" : ""}`}
    >
      {children}
    </button>
  );
}

/** Tombol ikon 44px dengan nama aksesibel & touch target sesuai WCAG/Apple HIG. */
export function TombolIkon({
  children,
  label,
  onClick,
  varian = "netral",
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  varian?: "netral" | "bahaya" | "sukses";
}) {
  const cls =
    varian === "bahaya"
      ? "text-rose-400 hover:bg-rose-500/15 hover:text-rose-300"
      : varian === "sukses"
        ? "text-emerald-400 hover:bg-emerald-500/15 hover:text-emerald-300"
        : "text-slate-400 hover:bg-white/[0.07] hover:text-white";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl transition-all duration-200 active:scale-[0.96] ${cls}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  petunjuk,
  error,
}: {
  label: string;
  children: ReactNode;
  petunjuk?: string;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-300">{label}</span>
      {children}
      {petunjuk && !error ? <span className="mt-1.5 block text-xs text-slate-400">{petunjuk}</span> : null}
      {error ? (
        <span role="alert" className="mt-1.5 block text-xs font-semibold text-rose-400">
          {error}
        </span>
      ) : null}
    </label>
  );
}

const inputCls =
  "min-h-[44px] w-full max-w-full min-w-0 appearance-none rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-base text-slate-100 placeholder:text-slate-500 outline-none transition-all duration-200 hover:border-white/20 focus:border-emerald-500 focus:bg-slate-950/90 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

function removeNthDigit(str: string, n: number): string {
  let count = 0;
  let out = "";
  for (let i = 0; i < str.length; i++) {
    if (/\d/.test(str[i])) {
      count++;
      if (count === n) continue;
    }
    out += str[i];
  }
  return out;
}

export function InputRupiah({
  value,
  onChange,
  placeholder = "0",
  className = "",
  error,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const oldVal = value || "";
    const cursor = e.target.selectionStart ?? rawVal.length;

    // Hitung berapa banyak digit angka sebelum kursor
    const digitsBefore = (rawVal.slice(0, cursor).match(/\d/g) || []).length;

    // Deteksi jika user menghapus separator titik dengan backspace
    const isBackspace = rawVal.length < oldVal.length;
    const oldDigits = (oldVal.match(/\d/g) || []).length;
    const newDigits = (rawVal.match(/\d/g) || []).length;

    let targetDigits = digitsBefore;
    let valToFormat = rawVal;

    if (isBackspace && oldDigits === newDigits && digitsBefore > 0) {
      targetDigits = digitsBefore - 1;
      valToFormat = removeNthDigit(rawVal, digitsBefore);
    }

    const formatted = formatRibuan(valToFormat);

    // Kirim event tiruan ke onChange
    const syntheticEvent = {
      ...e,
      target: {
        ...e.target,
        value: formatted,
      },
    } as React.ChangeEvent<HTMLInputElement>;

    onChange(syntheticEvent);

    // Sinkronkan posisi kursor secara presisi setelah formatting
    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      let newCursor = 0;
      let count = 0;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          count++;
          if (count === targetDigits) {
            newCursor = i + 1;
            break;
          }
        }
      }
      if (targetDigits === 0) newCursor = 0;
      if (targetDigits > count) newCursor = formatted.length;
      inputRef.current.setSelectionRange(newCursor, newCursor);
    });
  };

  return (
    <div className="relative flex w-full items-center">
      <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-slate-400 select-none">
        Rp
      </span>
      <input
        ref={inputRef}
        {...props}
        type="text"
        inputMode="numeric"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={`${inputCls} pl-10 tnum font-semibold ${error ? "border-rose-500/50 focus:border-rose-500" : ""} ${className}`}
      />
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputCls} ${props.className ?? ""} cursor-pointer [&>option]:bg-[#192134] [&>option]:text-slate-100`} />
  );
}

export function Progress({ persen, label }: { persen: number; label?: string }) {
  const p = Math.max(0, Math.min(100, persen));
  const warna = p >= 100 ? "bg-rose-500" : p >= 80 ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full border border-white/5 bg-slate-900/80"
      role="progressbar"
      aria-valuenow={Math.round(p)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progres"}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${warna}`}
        style={{ width: `${p}%` }}
      />
    </div>
  );
}

export function Modal({
  judul,
  onTutup,
  children,
}: {
  judul: string;
  onTutup: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [onTutup]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onTutup}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#192134]/95 p-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] text-slate-100 shadow-[var(--shadow-pop)] backdrop-blur-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom sheet drag indicator */}
        <div className="mx-auto -mt-1 mb-3 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" aria-hidden="true" />
        
        <div className="mb-3.5 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-lg">{judul}</h2>
          <TombolIkon label="Tutup dialog" onClick={onTutup}>
            <IX size={20} />
          </TombolIkon>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Kosong({
  ikon,
  teks,
  aksi,
}: {
  ikon?: ReactNode;
  teks: string;
  aksi?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-white/10 bg-slate-900/40 px-4 py-12 text-center">
      {ikon ? <span className="text-emerald-400/80">{ikon}</span> : null}
      <p className="max-w-xs text-sm font-medium text-slate-400">{teks}</p>
      {aksi ? <div className="mt-2">{aksi}</div> : null}
    </div>
  );
}

/** Placeholder saat data lokal dimuat — mencegah layout shift. */
export function SkeletonDasbor() {
  return (
    <div aria-busy="true" aria-label="Memuat data">
      <div className="skeleton mb-6 h-10 w-48" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="skeleton h-28" />
        <div className="skeleton h-28" />
        <div className="skeleton h-28" />
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="skeleton h-72" />
        <div className="skeleton h-72" />
      </div>
    </div>
  );
}
