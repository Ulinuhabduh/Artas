# Artas Design System

**Project:** Artas — keuangan personal lokal
**Arah desain:** bersih, cerah, tenang, mudah dipindai.

Dokumen ini adalah sumber kebenaran untuk tampilan aplikasi. Jaga konsistensi
warna, tipografi, jarak, dan komponen saat menambah halaman baru.

---

## 1. Prinsip

1. **Satu aksi utama per layar.** Tombol utama selalu jelas; aksi lain memakai
   gaya sekunder.
2. **Permukaan terang, bukan kaca.** Kartu putih di atas kanvas abu-biru muda.
   Hindari glassmorphism, glow, dan gradient gelap.
3. **Hierarki lewat ukuran dan warna, bukan dekorasi.** Angka penting besar;
   label kecil dan tenang.
4. **Navigasi ringkas.** Satu dock mengambang di tengah bawah untuk semua
   ukuran layar: Dasbor, Transaksi, Catat, Dompet, Lainnya. Fitur rencana dan
   analisis ada di halaman Lainnya.
5. **Satu tempat untuk satu tugas.** Dompet dikelola di halaman Dompet;
   pengaturan tidak menduplikasi form yang sama.

---

## 2. Palet

| Peran | Hex | Pemakaian |
|-------|-----|-----------|
| Kanvas | `#F6F8FB` | Latar halaman |
| Permukaan | `#FFFFFF` | Kartu, input, modal |
| Garis | `#E5EAF1` / `slate-200` | Border kartu dan pemisah |
| Teks utama | `#0F172A` / `slate-900` | Judul, angka saldo |
| Teks isi | `#334155` / `slate-700` | Isi kartu, label aktif |
| Teks redup | `#64748B` / `slate-500` | Keterangan, placeholder |
| Brand | `#047857` / `emerald-700` | Tombol utama, tautan, fokus |
| Brand lembut | `#ECFDF5` / `emerald-50` | Sorotan, state aktif |
| Pemasukan | `#047857` | Angka masuk |
| Pengeluaran | `#E11D48` / `rose-600` | Angka keluar, peringatan |
| Peringatan | `#B45309` / `amber-700` | Batas anggaran, tagihan |
| Informasi | `#2563EB` / `blue-600` | Transfer, status netral |

**Kontras:** teks isi minimal `slate-500` di atas putih. Jangan memakai
`slate-400` untuk teks yang perlu dibaca. Ikon dekoratif boleh lebih redup.

---

## 3. Tipografi

- **Heading:** Lexend (`--font-display`)
- **Body:** Source Sans 3 (`--font-sans`)
- Judul halaman: 24px mobile / 30px desktop, bold, `tracking-tight`.
- Judul kartu: 16px bold.
- Isi: 14–16px. Label kecil: 10–12px semibold, uppercase hanya untuk label
  pendek (mis. “TOTAL SALDO”).
- Angka uang: gunakan kelas `.tnum` (tabular numbers).

---

## 4. Spacing & Radius

- Kelipatan 4px. Padding kartu: 16px mobile, 20px desktop.
- Jarak antar kartu: 16px; antar section: 20–24px.
- Radius: kartu `rounded-2xl` (16px), input/tombol `rounded-xl` (12px).
- Shadow kartu: `0 1px 2px rgba(15,23,42,.04), 0 1px 3px rgba(15,23,42,.03)`.
- Efek hover: perubahan warna/border 150–200ms. Hindari translate/scale yang
  menggeser layout.

---

## 5. Komponen

### Kartu
```html
<div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
```
Kartu berwarna hanya untuk status (emerald/rose/amber) dan memakai border serta
latar lembut. Jangan memakai gradient gelap.

### Tombol
- **Utama:** `bg-emerald-700 text-white hover:bg-emerald-800`.
- **Sekunder:** `border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`.
- **Bahaya:** `border border-rose-200 bg-rose-50 text-rose-700`.
- **Hantu:** teks `slate-600`, hover `bg-slate-100`.
- Tinggi minimal 44px (38px untuk tombol kecil). Semua clickable memakai
  `cursor-pointer` dan state fokus yang terlihat.

### Input
```html
<input class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5
              text-slate-900 placeholder:text-slate-500
              focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15">
```

### Modal
- Overlay `bg-slate-900/40 backdrop-blur-sm`.
- Panel putih `rounded-2xl`, bottom sheet di mobile, maksimal 90dvh.
- Escape menutup; fokus awal di dalam dialog.

### Progress
- Track `bg-slate-100`, tinggi 8px, rounded-full.
- Isi: emerald (<80%), amber (80–99%), rose (≥100%).
- Selalu beri `aria-label` dan nilai sekarang.

### Navigasi
- Header atas hanya berisi logo dan tombol privasi.
- Dock mengambang `fixed bottom-0` di tengah, lebar maksimal 440px, lima slot:
  Dasbor, Transaksi, Catat, Dompet, Lainnya.
- Item aktif: latar `emerald-50`, teks/ikon `emerald-700`. Halaman sekunder
  (Anggaran, Target, Utang, Laporan, Pengaturan) mengaktifkan “Lainnya”.
- Sisa ruang bawah halaman minimal 7.5rem agar dock tidak menutupi konten.

---

## 6. Pola Halaman

- **Dasbor:** total saldo + uang harian dari dompet yang dicentang beserta
  batas maksimal keluar hari ini (saldo harian ÷ sisa hari sampai gajian
  tanggal 5 terdekat—diundur ke Senin jika tanggal 5 jatuh Sabtu/Minggu—termasuk
  hari ini). Batas dikunci sekali saat tanggal berganti dan disimpan per
  perangkat, jadi transaksi hari itu tidak mengubahnya; tampilkan juga total
  terpakai hari ini dan peringatan bila melebihinya. Lalu ringkasan bulan,
  anggaran, transaksi terbaru, dan pengingat utang. Tidak menampilkan chart
  atau daftar dompet penuh.
- **Transaksi:** satu tombol catat; pencarian selalu terlihat; pilihan radio
  “Tampilkan berdasarkan” kategori/tanggal selalu terlihat untuk mengelompokkan
  riwayat; filter kategori/dompet di balik tombol Filter; kategori tampil
  sebagai kartu dalam grid 2 kolom di layar lebar (1 kolom di mobile), lengkap
  dengan jumlah dan total tiap kategori.
- **Dompet:** total saldo + rincian jenis, lalu daftar dompet yang ringkas.
  Tiap dompet punya centang “Harian” (boleh lebih dari satu) untuk menentukan
  sisa uang yang tampil di Dasbor. Mutasi lengkap ada di halaman Transaksi.
- **Lainnya:** hub untuk Anggaran, Target, Utang, Laporan, Pengaturan.
- **Pengaturan:** unduh/pulihkan cadangan, kategori, dan sinkronisasi cloud
  opsional yang bisa dilipat. Pengelolaan dompet ada di halamannya sendiri.

---

## 7. Anti-Pola

- ❌ Glassmorphism gelap, glow neon, gradient berat.
- ❌ Emoji sebagai ikon; gunakan SVG dari `components/icons.tsx`.
- ❌ Teks `slate-400` untuk informasi penting di atas putih.
- ❌ Form duplikat untuk tugas yang sama di dua halaman.
- ❌ Empat mekanisme navigasi yang saling tumpang tindih.
- ❌ Animasi/transisi yang menggeser layout atau mengabaikan
  `prefers-reduced-motion`.
- ❌ Konten tertutup bottom nav; selalu sisakan padding bawah.

---

## 8. Checklist Sebelum Rilis

- [ ] Aksi utama jelas dan hanya satu per layar.
- [ ] Tidak ada horizontal scroll di 375px.
- [ ] Kontras teks minimal 4.5:1.
- [ ] Fokus keyboard terlihat di semua kontrol.
- [ ] Bottom nav tidak menutupi konten terakhir.
- [ ] Tombol dan tautan memiliki `cursor-pointer`.
- [ ] Ikon konsisten (SVG, ukuran 16–20px).
- [ ] `prefers-reduced-motion` dihormati.
- [ ] `npm run lint` dan `npm run build` lulus.
