import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import RealtimeSync from "@/components/RealtimeSync";
import { PrivacyProvider } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Artas — Keuangan Personal Lokal",
  description:
    "Catat pemasukan, pengeluaran, anggaran, dan target tabungan. Data tersimpan di perangkatmu, bisa diunduh sebagai file.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-[#0f172a] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <RealtimeSync />
        <PrivacyProvider>
          {/* Ambient luminous glow background for Glassmorphism depth */}
          <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-emerald-600/15 blur-[120px]" />
            <div className="absolute -right-20 top-1/4 h-[420px] w-[420px] rounded-full bg-blue-600/12 blur-[140px]" />
            <div className="absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-teal-500/10 blur-[120px]" />
          </div>

          <a
            href="#konten"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-emerald-500 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-slate-950 focus:shadow-xl focus:ring-2 focus:ring-white"
          >
            Lewati ke konten utama
          </a>

          <div className="mx-auto flex min-h-screen max-w-6xl flex-col lg:flex-row lg:gap-6">
            <Nav />
            <main id="konten" className="w-full min-w-0 flex-1 px-3.5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-4 lg:pb-12 lg:pt-6">
              {children}
              <footer className="mt-12 border-t border-white/[0.08] pt-6 text-center text-xs text-slate-400">
                <p className="flex flex-wrap items-center justify-center gap-2">
                  <span className="font-semibold text-slate-300">Artas</span>
                  <span>•</span>
                  <span>Data pribadi 100% tersimpan lokal di perangkat ini</span>
                  <span>•</span>
                  <span>Format Rupiah (IDR)</span>
                </p>
              </footer>
            </main>
          </div>
        </PrivacyProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `if(typeof window!=='undefined'){if('caches' in window){caches.keys().then(function(k){k.forEach(function(n){if(n!=='artas-v1')caches.delete(n);});});}if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(s){s.update();});});window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').then(function(r){r.update();}).catch(function(){});});}}`,
          }}
        />
      </body>
    </html>
  );
}
