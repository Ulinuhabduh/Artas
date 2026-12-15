# Artas — Keuangan Personal Lokal 🇮🇩

*Artas* (bahasa Jawa kawi/ngoko dari **Uang**) adalah website pencatatan keuangan personal **tanpa server, tanpa database cloud**.
Seluruh data tersimpan secara privat di browser (IndexedDB) dan bisa **diunduh sebagai file JSON/CSV**.

## Fitur
- 📝 Transaksi pemasukan / pengeluaran + transfer antar akun
- 👛 Akun / dompet (Tunai, Bank, E-Wallet) + kategori custom, dengan centang
  dompet harian yang sisa uangnya tampil di Dasbor
- 📊 Anggaran bulanan per kategori + peringatan 80%/100%
- 🎯 Target tabungan (nabung / tarik + progres)
- 📈 Laporan (donat kategori, bar 6 bulan, tabel rincian, wawasan)
- 💾 Backup JSON (timpa/gabung), Impor JSON bervalidasi, Export CSV
- 📴 PWA: bisa di-install & dibuka offline
- 🎨 Tampilan terang yang ringkas dengan dock navigasi mengambang di tengah bawah

## Jalankan lokal
```bash
npm install
npm run dev      # buka http://localhost:3000
npm run build    # hasil statis di folder out/
```

## Deploy
Hasil `npm run build` adalah situs statis (`out/`). Upload ke GitHub Pages,
Netlify, Vercel static, atau hosting file biasa. Tidak butuh backend.

## Format backup (`artas-backup-YYYY-MM-DD.json`)
```json
{
  "app": "Artas",
  "version": 1,
  "exportedAt": "...",
  "accounts": [], "categories": [],
  "transactions": [], "budgets": [], "goals": []
}
```

## Privasi
File backup **tanpa password** (sesuai kesepakatan). Simpan di tempat aman.
Hapus data browser = data hilang jika belum backup — unduh JSON berkala!
