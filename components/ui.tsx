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
      className={`anim-item rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-[var(--shadow-card)] sm:p-5 ${className}`}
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
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{judul}</h1>
        {sub ? <p className="mt-1 text-sm text-slate-500">{sub}</p> : null}
      </div>
      {aksi ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{aksi}</div> : null}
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
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 select-none";
  const uk = kecil ? "min-h-[38px] px-3 py-1.5 text-xs" : "min-h-[44px] px-4 py-2.5 text-sm";
  const varianCls =
    varian === "utama"
      ? "bg-emerald-700 text-white shadow-sm hover:bg-emerald-800"
      : varian === "kedua"
        ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
        : varian === "bahaya"
          ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900";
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
      ? "text-slate-400 hover:bg-rose-50 hover:text-rose-600"
      : varian === "sukses"
        ? "text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"
        : "text-slate-400 hover:bg-slate-100 hover:text-slate-700";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl transition-colors duration-200 ${cls}`}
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
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
      {petunjuk && !error ? <span className="mt-1.5 block text-xs text-slate-500">{petunjuk}</span> : null}
      {error ? (
        <span role="alert" className="mt-1.5 block text-xs font-semibold text-rose-600">
          {error}
        </span>
      ) : null}
    </label>
  );
}

const inputCls =
  "min-h-[44px] w-full max-w-full min-w-0 appearance-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-500 outline-none transition-colors duration-200 hover:border-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 sm:text-sm";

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
      <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-slate-500 select-none">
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
        className={`${inputCls} pl-10 tnum font-semibold ${error ? "border-rose-400 focus:border-rose-500" : ""} ${className}`}
      />
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} cursor-pointer ${props.className ?? ""}`} />;
}

export function Progress({ persen, label }: { persen: number; label?: string }) {
  const p = Math.max(0, Math.min(100, persen));
  const warna = p >= 100 ? "bg-rose-500" : p >= 80 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onTutup}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] text-slate-900 shadow-[var(--shadow-pop)] sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom sheet drag indicator */}
        <div className="mx-auto -mt-1 mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">{judul}</h2>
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
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
      {ikon ? <span className="text-emerald-600">{ikon}</span> : null}
      <p className="max-w-xs text-sm text-slate-500">{teks}</p>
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
