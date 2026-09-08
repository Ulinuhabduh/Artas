"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { setupRealtimeSync, syncOnLogin } from "@/lib/sync";

/**
 * Komponen global untuk sinkronisasi otomatis dua arah secara real-time.
 * - Mendengarkan event Supabase Realtime (INSERT, UPDATE, DELETE) dari perangkat lain.
 * - Melakukan sync awal data terbaru dari cloud saat aplikasi dibuka / user login.
 */
export default function RealtimeSync() {
  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let cleanupRealtime: (() => void) | null = null;
    let isMounted = true;

    const startSync = async () => {
      try {
        const {
          data: { session },
        } = await client.auth.getSession();

        if (session?.user && isMounted) {
          // 1. Sinkronisasi data cloud terbaru ke IndexedDB lokal
          await syncOnLogin();
          if (!isMounted) return;

          // 2. Pasang pendengar WebSocket Realtime untuk perubahan live dari perangkat lain
          cleanupRealtime = setupRealtimeSync();
        }
      } catch (err) {
        console.warn("Gagal inisialisasi Realtime Sync:", err);
      }
    };

    void startSync();

    // Dengarkan perubahan login / logout
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;

      if (event === "SIGNED_IN" || (event === "TOKEN_REFRESHED" && session?.user)) {
        if (cleanupRealtime) cleanupRealtime();
        await syncOnLogin();
        if (isMounted) {
          cleanupRealtime = setupRealtimeSync();
        }
      } else if (event === "SIGNED_OUT") {
        if (cleanupRealtime) {
          cleanupRealtime();
          cleanupRealtime = null;
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      if (cleanupRealtime) {
        cleanupRealtime();
      }
    };
  }, []);

  return null;
}
