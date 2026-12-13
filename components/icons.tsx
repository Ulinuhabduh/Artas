import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IHome = (p: P) => (
  <Svg {...p}><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></Svg>
);
export const IReceipt = (p: P) => (
  <Svg {...p}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" /><path d="M8 7h8M8 11h8M8 15h5" /></Svg>
);
export const IPie = (p: P) => (
  <Svg {...p}><path d="M21.2 15.9A10 10 0 1 1 8 2.8" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></Svg>
);
export const ITarget = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></Svg>
);
export const IBar = (p: P) => (
  <Svg {...p}><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M7 16v-5M12 16V8M17 16v-8" /></Svg>
);
export const IDatabase = (p: P) => (
  <Svg {...p}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></Svg>
);
export const IGear = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Svg>
);
export const IPlus = (p: P) => (
  <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
);
export const ISearch = (p: P) => (
  <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Svg>
);
export const IX = (p: P) => (
  <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>
);
export const IPencil = (p: P) => (
  <Svg {...p}><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" /></Svg>
);
export const ITrash = (p: P) => (
  <Svg {...p}><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></Svg>
);
export const IDownload = (p: P) => (
  <Svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></Svg>
);
export const IUpload = (p: P) => (
  <Svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></Svg>
);
export const IWallet = (p: P) => (
  <Svg {...p}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16V7" /><path d="M18 12a1 1 0 0 0 0 2h0a1 1 0 0 0 0-2z" /></Svg>
);
export const IAlert = (p: P) => (
  <Svg {...p}><path d="m12 3 10 18H2z" /><path d="M12 10v4M12 17.5h0" /></Svg>
);
export const ICheck = (p: P) => (
  <Svg {...p}><path d="M20 6 9 17l-5-5" /></Svg>
);
export const IChevron = (p: P) => (
  <Svg {...p}><path d="m9 18 6-6-6-6" /></Svg>
);
export const IBrief = (p: P) => (
  <Svg {...p}><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></Svg>
);
export const IStore = (p: P) => (
  <Svg {...p}><path d="m3 9 1.7-5h14.6L21 9M3 9h18M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9" /><path d="M9 21v-6h6v6" /></Svg>
);
export const IBowl = (p: P) => (
  <Svg {...p}><path d="M4 12h16a8 8 0 0 1-16 0z" /><path d="M9 12V7M12 12V5M15 12V7M12 20v1" /></Svg>
);
export const IBike = (p: P) => (
  <Svg {...p}><circle cx="6" cy="17" r="4" /><circle cx="18" cy="17" r="4" /><path d="M6 17 9 9h4l4 8M9 9 7 5h3" /></Svg>
);
export const ICart = (p: P) => (
  <Svg {...p}><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /><path d="M2 3h3l2.6 12.5a1 1 0 0 0 1 .5h8.7a1 1 0 0 0 1-.8L21 8H6" /></Svg>
);
export const IBolt = (p: P) => (
  <Svg {...p}><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></Svg>
);
export const IHeart = (p: P) => (
  <Svg {...p}><path d="M19 14c1.5-1.5 2-3 2-4.5A4.5 4.5 0 0 0 16.5 5c-1.7 0-3.2.9-4.5 2.5C10.7 5.9 9.2 5 7.5 5A4.5 4.5 0 0 0 3 9.5c0 1.5.5 3 2 4.5l7 7z" /></Svg>
);
export const IFilm = (p: P) => (
  <Svg {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5" /></Svg>
);
export const IBook = (p: P) => (
  <Svg {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></Svg>
);
export const IPlane = (p: P) => (
  <Svg {...p}><path d="M17.8 19.2 16 11l3.5-3.5c1-1 1-2.5 0-3.5s-2.5-1-3.5 0L12.5 7.5 4.2 5.7c-.5-.1-1 .1-1.2.6l-.2.4c-.2.5 0 1 .5 1.2L9 10l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 2.1 5.7c.2.5.7.7 1.2.5l.4-.2c.5-.2.7-.7.6-1.2z" /></Svg>
);
export const IGift = (p: P) => (
  <Svg {...p}><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v9h14v-9M12 8s-1.5-5-4.5-5S5 8 12 8zM12 8s1.5-5 4.5-5S19 8 12 8z" /></Svg>
);
export const IBox = (p: P) => (
  <Svg {...p}><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></Svg>
);
export const IBanknote = (p: P) => (
  <Svg {...p}><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h0M18 12h0" /></Svg>
);
export const ISwap = (p: P) => (
  <Svg {...p}><path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" /></Svg>
);
export const IShield = (p: P) => (
  <Svg {...p}><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></Svg>
);
export const ICloud = (p: P) => (
  <Svg {...p}><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></Svg>
);
export const IUser = (p: P) => (
  <Svg {...p}><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 1 0-16 0" /></Svg>
);
export const ILogOut = (p: P) => (
  <Svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Svg>
);
export const IRefresh = (p: P) => (
  <Svg {...p}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 21h5v-5" /></Svg>
);
export const IEye = (p: P) => (
  <Svg {...p}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Svg>
);
export const IEyeOff = (p: P) => (
  <Svg {...p}><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></Svg>
);
export const IRepeat = (p: P) => (
  <Svg {...p}><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></Svg>
);
export const IHandCoins = (p: P) => (
  <Svg {...p}><path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" /><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" /><path d="m2 16 6 6" /><circle cx="16" cy="8" r="2.5" /></Svg>
);
export const IBell = (p: P) => (
  <Svg {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></Svg>
);
export const ICalendar = (p: P) => (
  <Svg {...p}><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></Svg>
);
export const ICard = (p: P) => (
  <Svg {...p}><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></Svg>
);
export const ISmartphone = (p: P) => (
  <Svg {...p}><rect width="14" height="20" x="5" y="2" rx="2" /><path d="M12 18h.01" /></Svg>
);
export const IBank = (p: P) => (
  <Svg {...p}><path d="m2 9 10-6 10 6" /><path d="M4 10v9" /><path d="M10 10v9" /><path d="M14 10v9" /><path d="M20 10v9" /><path d="M2 19h20" /><path d="M2 22h20" /></Svg>
);
export const IGrid = (p: P) => (
  <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Svg>
);
export const IFilter = (p: P) => (
  <Svg {...p}><path d="M4 5h16l-6 7v6l-4 2v-8z" /></Svg>
);

/** Kunci ikon kategori -> komponen. Fallback ke IBox bila kunci lama (emoji) terbaca dari backup. */
const PETA_KAT: Record<string, (p: P) => React.JSX.Element> = {
  gaji: IBrief,
  usaha: IStore,
  masuk: IBanknote,
  makan: IBowl,
  transport: IBike,
  belanja: ICart,
  tagihan: IBolt,
  sehat: IHeart,
  hiburan: IFilm,
  edukasi: IBook,
  liburan: IPlane,
  kado: IGift,
  rumah: IHome,
  keluar: IBox,
};

export const DAFTAR_IKON_KAT = Object.keys(PETA_KAT);

export function KatIcon({ name, size = 20 }: { name: string; size?: number }) {
  const C = PETA_KAT[name] ?? IBox;
  return <C size={size} />;
}
