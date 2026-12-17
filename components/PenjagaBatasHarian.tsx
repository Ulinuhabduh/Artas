"use client";

import { useEffect, useMemo } from "react";
import { useFund } from "@/hooks/useFund";
import { useDompetHarian } from "@/hooks/useDompetHarian";
import {
  bacaBatasHarian,
  simpanBatasHarian,
  tanggalLokalKeDate,
  useBatasHarianHariIni,
  type BatasHarianTersimpan,
} from "@/hooks/useBatasHarian";
import { hitungBatasHarian } from "@/lib/dompetHarian";

/**
 * Mengunci batas pengeluaran harian sekali per hari.
 * Saldo dihitung dari dompet harian yang dipilih saat tanggal berganti;
 * transaksi pada hari yang sama tidak mengubah batas tersebut.
 */
export default function PenjagaBatasHarian() {
  const fund = useFund();
  const { ids: idDompetHarian } = useDompetHarian();
  const { tanggal, batas } = useBatasHarianHariIni();

  const { saldoHarian, adaDompetHarian } = useMemo(() => {
    const ids = new Set(idDompetHarian);
    if (ids.size === 0) return { saldoHarian: 0, adaDompetHarian: false };
    let ada = false;
    let saldo = 0;
    for (const akun of fund.accounts) {
      if (!ids.has(akun.id)) continue;
      ada = true;
      saldo += fund.saldoPerAkun.get(akun.id) ?? 0;
    }
    return { saldoHarian: saldo, adaDompetHarian: ada };
  }, [fund.accounts, fund.saldoPerAkun, idDompetHarian]);

  useEffect(() => {
    if (!fund.siap || !adaDompetHarian || batas || bacaBatasHarian(tanggal)) return;

    const baru: BatasHarianTersimpan = {
      tanggal,
      saldoDasar: saldoHarian,
      ...hitungBatasHarian(saldoHarian, tanggalLokalKeDate(tanggal)),
    };
    simpanBatasHarian(baru);
  }, [tanggal, fund.siap, adaDompetHarian, batas, saldoHarian]);

  return null;
}
