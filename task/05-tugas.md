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
| STK-10, PO-12 | 🔄 | Pengajuan langsung dari stok minimum, status per barang dan cabang, cegah pengajuan aktif ganda. stok/index.tsx, StokBarangController, PengadaanController, PengajuanKebutuhanService, InventoryModuleTest. Tidak ada perubahan skema. | TypeScript dan uji pengajuan_stok_minimum_per_cabang lulus (24 assertion). Belum diuji di browser. |
| PO-11 | 🔄 | Filter cabang pemohon khusus pemilik pada tabel dan angka Pengajuan Kebutuhan di resources/js/pages/pembelian/index.tsx. Tidak ada perubahan skema. | TypeScript, Vite dan 5 simulasi filter lulus. Belum diuji di browser. |
| STK-09 | 🔄 | Status transfer ringkas dan dialog catatan di resources/js/pages/stok/index.tsx. Tidak ada perubahan skema. | TypeScript dan transformasi Vite lulus. Belum diuji di browser. |
| STK-08 | 🔄 | Tombol keputusan transfer responsif dan dialog dengan alasan wajib saat menolak di resources/js/pages/stok/index.tsx. Tidak ada perubahan skema. | TypeScript dan transformasi Vite lulus. Tampilan dan interaksi browser belum diuji. |
| AKS-13 | ✅ | Cegah berkas sensitif lokal masuk Git dan hapus sandi bawaan dari kode. Tidak ada perubahan skema. | .gitignore, AkunSeeder.php, public/crud.js. Cadangan login dilepas dari indeks. Simulasi Git, lint PHP/JS dan 8 tes SQLite (252 asersi) lulus. Riwayat Git lama belum dibersihkan. |
| AKS-12 | ✅ | Sesuaikan sandi akun uji lokal tanpa mengubah identitas dan hak akses. Tidak ada perubahan skema. | Tujuh sandi diperbarui, sandi Admin tetap. Delapan sandi cocok dengan hash lokal. |
| AKS-11 | ✅ | Perpendek empat sandi panjang lokal tanpa mengubah username, peran, cabang atau akun lainnya. Tidak ada perubahan skema. | Empat hash baru terverifikasi, empat hash lama dan identitas delapan akun tetap. |
| AKS-10, PO-10 | ✅ | Singkatkan nama login staf dan sesuaikan tampilan mobile bersama, login, pengguna dan pengadaan. Tidak ada perubahan skema. | AkunSeeder, pengujian akun, header, app.css dan halaman terkait. Enam nama login lokal berubah, delapan akun aktif. Lint PHP, TypeScript, build, 17 tes SQLite (535 asersi) dan simulasi Chrome login, pengguna, pengajuan, PO, penerimaan pada 320/390/1366 px lulus. |
| PO-09 | ✅ | Pengajuan beberapa barang sekaligus, persetujuan per barang dan satu PO untuk beberapa barang satu cabang dan supplier. Tidak ada perubahan skema. | PengadaanController.php, pembelian/index.tsx, SrsOperasionalTest.php. Lint PHP, TypeScript, build, 7 tes SQLite (143 asersi), simulasi tambah barang dan total gabungan Chrome 390/1024 px lulus. |
| PO-08 | ✅ | Foto bukti opsional dan keterangan konfirmasi manual. Akses foto mengikuti cabang PO. Tidak ada perubahan skema. | PengadaanController.php, pembelian/index.tsx, web.php, AksesCabang.php, SrsOperasionalTest.php. Lint PHP, TypeScript, build, 8 tes SQLite (361 asersi), simulasi Chrome 390/1024 px lulus. |
| PO-07 | ✅ | Samakan tombol keputusan dan pertahankan kolom aksi pengajuan dan PO saat digulir. Tidak ada perubahan skema. | pembelian/index.tsx. TypeScript, build dan simulasi Chrome 390/1024 px lulus. |
| PO-06 | ✅ | Konfirmasi pesanan supplier sebelum penerimaan pertama, lanjutkan penerimaan parsial. Tidak ada perubahan skema. | PengadaanController.php, pembelian/index.tsx, SrsOperasionalTest.php, InventoryModuleTest.php. Lint PHP, TypeScript, build, 6 tes SQLite (113 asersi termasuk 4 + 2), simulasi Chrome 390/1366 px lulus. 8 tes MySQL dilewati karena basis data uji tidak tersedia. |
| AKS-09 | ✅ | Login tanpa pilihan atau pengiriman peran. Hak akses dan cabang mengikuti akun. Tidak ada perubahan skema. | login.tsx, FortifyServiceProvider.php, AksesPeranCabangTest.php. Lint PHP, 10 tes SQLite (392 asersi), TypeScript, build dan simulasi Chrome (form kosong dan login gagal) lulus. |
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
