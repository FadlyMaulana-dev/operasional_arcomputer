# Daftar tugas dan konteks modul

[Aturan root](../CLAUDE.md) · [Usulan](CATATAN.md) · [Hasil pengujian](../docs/06-hasil-uji.md)

Gunakan awalan modul dan nomor berurutan, misalnya POS-01. Untuk pekerjaan lintas modul, catat semua modul yang disetujui. Tabel ini mencatat pekerjaan yang ditugaskan sejak panduan dibuat. Riwayat fitur sebelumnya ada di [catatan perubahan](../docs/03-perubahan.md).

| Awalan | Modul dan petunjuk | Fokus verifikasi |
|---|---|---|
| MST | [Data master](master/CLAUDE.md) | Uji barcode, duplikasi dan format kontak. Pastikan pembeli umum tetap bisa bertransaksi. |
| STK | [Persediaan dan transfer](persediaan/CLAUDE.md) | Uji stok per rak, transfer parsial, selisih dan persetujuan opname. Pastikan satu koreksi hanya satu mutasi. |
| PO | [Pengadaan dan pembelian](pengadaan/CLAUDE.md) | Uji pengajuan, kewenangan pusat, persetujuan pemilik dan penerimaan 4 + 2 dari pesanan 6. |
| POS | [Kasir penjualan](penjualan/CLAUDE.md) | Uji pembeli umum, stok kurang, pembayaran, struk dan transaksi final. |
| SRV | [Layanan servis](servis/CLAUDE.md) | Uji versi estimasi lama dan terbaru, pengajuan, pemakaian, QC, tagihan, penyerahan serta garansi. |
| LAP | [Dashboard dan laporan](laporan/CLAUDE.md) | Cocokkan hasil dengan rincian transaksi. Periksa filter, data kosong dan nilai aset per rak. |
| AKS | [Pengguna, akses dan notifikasi](akses/CLAUDE.md) | Uji peran sah dan tidak sah, cabang nonaktif, pengalihan login dan pembatasan objek lintas cabang. |

## Pelacakan pekerjaan

⬜ Belum mulai · 🔄 Berjalan · ⏸ Menunggu keputusan · ✅ Selesai

| ID | Status | Cakupan dan kriteria selesai | Bukti |
|---|---|---|---|
| PO-01, MST-01, AKS-01 | ✅ | Kontak supplier, penggunaan per periode, pembatasan minimum, alokasi dan PO tunggal | SupplierValidationTest, AksesPeranCabangTest, SrsOperasionalTest |
| STK-02, POS-01, SRV-01, LAP-01 | 🔄 | Transfer, opname, penempatan per rak, harga, PDF, koreksi dan analisis QC | TypeScript dan build lulus. EstimasiVersiTest dan SrsOperasionalTest lulus. [Uji browser dan dampak ERD](../docs/09-penyesuaian-srs.md) |
| DOC-01 | ✅ | Pisahkan arsitektur, ERD, kamus, aturan dan panduan tiap modul. Cocokkan dengan MySQL dan periksa tautan. | [Indeks](../doc.md), 50 tabel, 514 kolom dan 102 FK |
| DOC-02 | ✅ | Petakan atribut, nama hubungan dan kardinalitas untuk tiap cakupan ERD. | [Entitas](../docs/07-entitas.md) dan [relasi](../docs/08-relasi.md) dicocokkan dengan 514 kolom dan 102 FK MySQL. |
| AKS-08, LAP-06, STK-07, PO-05, POS-05, SRV-04, MST-04 | ✅ | Stabilisasi lintas modul, garansi, otorisasi, ESLint dan tampilan mobile. Tidak ada perubahan skema. | 79 tes, 1.418 asersi, build, lint, TypeScript dan 156 kunjungan Chrome. [Bukti](../docs/06-hasil-uji.md#pengujian-ulang-18-desember-2026). |
| AKS-07, LAP-05, STK-06, PO-04, POS-04 | ✅ | Akses pengaturan dan laporan dari dashboard Pemilik, riwayat keputusan bertanggal beserta alasan. | Controller stok, pengadaan dan riwayat, model, rute, menu dan halaman Pemilik. [Migrasi](../docs/03-perubahan.md) dan 9 arsip lokal. 7 tes SQLite, 301 asersi, build, TypeScript, Chrome 360/390/1366 px. |
| LAP-04 | ✅ | Dashboard Pemilik menampilkan tren, perbandingan penjualan, pelanggan, produk, persediaan dan servis tanpa daftar transaksi. | DashboardPemilikController.php, dashboard-pemilik.tsx dan DashboardPemilikTest.php. Omzet cocok dengan MySQL lokal. 3 tes SQLite, 255 asersi, PHP lint, TypeScript, build dan Chrome simulasi 360/390/1366 px lulus. Tidak ada perubahan skema. |
| AKS-06, LAP-03, STK-05, PO-03, POS-03, SRV-03, MST-03 | ✅ | Pisahkan admin operasional dan pemilik dengan ringkasan serta persetujuan khusus pemilik. Delapan akun, lima peran. Tidak ada perubahan skema. | Login, menu, dashboard, middleware, akun, stok dan pengadaan. PHP lint, TypeScript, build, 11 tes SQLite (464 asersi), Chrome simulasi 360/390/1366 px. Delapan akun lokal diverifikasi. |
| AKS-05 | ✅ | Adaptasi halaman welcome.tsx dengan dashboard-demo.png, navigasi dan pita fitur. Tidak ada perubahan skema. | TypeScript, build dan Chrome 360, 390, 1366 px lulus dengan simulasi tamu. |
| AKS-04 | ✅ | Perbarui halaman sambutan welcome.tsx dan ilustrasi operasional.svg. Pertahankan tautan masuk dan dashboard. Tidak ada perubahan skema. | TypeScript dan build lulus. Chrome 360, 390 dan 1366 px dengan sesi simulasi. |
| AKS-03, LAP-02, MST-02, STK-04, PO-02, POS-02, SRV-02 | ✅ | Layout, navigasi dan halaman operasional responsif untuk empat peran pada 360 dan 390 px. Tidak ada perubahan skema. | TypeScript dan build lulus. Chrome simulasi 360 dan 390 px, masing-masing 33 tampilan pemilik, 18 gudang, 11 kasir dan 13 teknisi. Menu, geser tabel dan 30 pembukaan modal per lebar diperiksa. Tanpa transaksi. |
| AKS-02 | ✅ | Logo SVG AR Computer pada komponen logo, sidebar, login dan ikon tab. Tidak ada perubahan skema. | SVG digambar ulang. XML, TypeScript dan build lulus. Belum diuji di browser. |
| STK-03 | ✅ | Dropdown cabang di `resources/js/pages/stok/index.tsx` menampilkan satu tabel pada stok, minimum, transfer dan opname. Tidak ada perubahan skema. | TypeScript, build dan simulasi render empat tab lulus (ganti cabang, satu dan nol cabang). Belum diuji di browser. |
| STK-01 | ✅ | Dokumentasikan lokasi standar, distribusi, transfer, saldo dan dampak lintas fitur. | 12 kode lokasi dan 13 [aturan fitur](../docs/04-aturan-bisnis.md#persediaan-per-lokasi) diperiksa. Perbedaan implementasi tercatat di [catatan stok awal](CATATAN.md#stk-01). |

Untuk tugas baru, tambahkan baris dengan ID, status, cakupan, kriteria dan bukti. Tulis “belum diuji” bila pemeriksaan belum dilakukan.
