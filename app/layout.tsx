import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import RealtimeSync from "@/components/RealtimeSync";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import PenjagaBatasHarian from "@/components/PenjagaBatasHarian";
import { PrivacyProvider } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Artas",
  description:
    "Catat pemasukan, pengeluaran, anggaran, dan target tabungan. Data tersimpan di perangkatmu, bisa diunduh sebagai file.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f8fb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-[#f6f8fb] text-slate-900 antialiased">
        <RealtimeSync />
        <PenjagaBatasHarian />
        <PrivacyProvider>
          <a
            href="#konten"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-emerald-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
          >
            Lewati ke konten utama
          </a>

          <div className="flex min-h-screen w-full flex-col">
            <Nav />
            <main
              id="konten"
              className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-28 lg:pt-8"
            >
              {children}
              <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
                <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-700">Artas</span>
                  <span aria-hidden="true">•</span>
                  <span>Data tersimpan lokal di perangkat ini</span>
                  <span aria-hidden="true">•</span>
                  <span>Format Rupiah (IDR)</span>
                </p>
              </footer>
            </main>
          </div>
        </PrivacyProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
