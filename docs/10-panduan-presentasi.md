# Alur penggunaan sistem AR Computer

Panduan demonstrasi untuk menjelaskan cara Bantul dan Kotagede berbagi informasi stok, memindahkan barang, serta mencatat penjualan dan servis.

## Pembuka presentasi

“Misalnya, pelanggan datang ke Kotagede untuk membeli mouse, tetapi stok di sana tinggal dua. Petugas bisa melihat stok Bantul dan meminta tambahan barang. Saya akan menunjukkan siapa yang menyetujui, kapan stok berubah, dan bagaimana kita menelusuri pengirimannya.”

## Demonstrasi transfer antarcabang

Contoh simulasi menggunakan 12 mouse di Bantul dan 2 di Kotagede. Kotagede meminta 6 unit. Seluruh barang diasumsikan diterima dalam kondisi baik.

### 1  Periksa stok sebagai gudang Kotagede
Buka Cek Stok Antarcabang dan cari Mouse Logitech Wireless. Bandingkan saldo kedua cabang. Untuk mengetahui letak barang di gudang atau etalase, buka Stok Multi-Lokasi.

### 2  Ajukan permintaan dan tunjukkan persetujuan
Buka Transfer Barang, lalu pilih Permintaan Transfer. Pilih Bantul sebagai asal, Kotagede sebagai tujuan, dan isi 6 unit. Masuk sebagai pemilik untuk meninjau dan menyetujui permintaan. Saldo kedua cabang masih tetap.

### 3  Kirim barang sebagai gudang Bantul
Buka Transfer Barang, pilih permintaan yang disetujui, lalu klik Kirim. Pilih rak asal yang cukup dan kirim 6 unit. Saldo Bantul turun menjadi 6. Kotagede masih memiliki 2 karena barang sedang dalam perjalanan.

### 4  Konfirmasi penerimaan sebagai gudang Kotagede
Klik Konfirmasi Terima pada transfer masuk. Catat 6 unit layak dan 0 rusak atau hilang. Saldo Kotagede menjadi 8. Buka Riwayat Mutasi Stok untuk mencocokkan barang keluar dan masuk.

### 5  Tunjukkan bukti pengiriman
Buka Detail Transfer untuk melihat pengiriman dan mengunduh surat jalan. Klik ikon lonceng untuk melihat pemberitahuan yang diterima akun terkait.

**Hasil akhir**  Bantul 6 unit dan Kotagede 8 unit. Total tetap 14 unit. Perpindahan antar cabang tidak menghasilkan omzet penjualan.

---

## Hubungan fitur dengan lima entitas ERD

### 35  Pengguna
Menyimpan akun, peran, dan cabang kerja. Contohnya, gudang Kotagede meminta barang, pemilik menyetujui, dan gudang Bantul mengirim. Satu toko dapat menjadi cabang kerja banyak pengguna.

### 36  Stok Per Toko
Menyimpan total satu jenis barang di satu cabang. Jika gudang memiliki 5 mouse dan etalase memiliki 3, saldo cabang adalah 8. Satu barang dapat memiliki banyak catatan stok di toko yang berbeda.

### 37  Pengiriman Transfer
Mencatat setiap pengiriman fisik. Jika 6 mouse dikirim dalam dua tahap, yaitu 4 lalu 2, sistem memiliki satu transfer dan dua catatan pengiriman. Satu transfer dapat direalisasikan melalui banyak pengiriman.

### 38  Surat Jalan
Menyimpan nomor dan lokasi file bukti pengiriman atau penerimaan supplier. Setiap pengiriman dapat memiliki satu surat jalan. Jika pengiriman dilakukan dua tahap, masing-masing tahap memiliki bukti tersendiri.

### 39  Notifikasi Operasional
Menyimpan penerima, pesan, waktu pemberitahuan, dan waktu dibaca. Satu pengguna dapat menerima banyak notifikasi. Contohnya, petugas cabang tujuan menerima informasi bahwa barang telah dikirim.

## Alur fitur lainnya

**Pengadaan**  Jika perlu membeli dari supplier, staf membuka Pengajuan Kebutuhan, melihat riwayat penggunaan, lalu mengisi jumlah dan alasan. Pemilik menentukan alokasi. Gudang membuat pesanan pembelian (PO) dan mencatat penerimaan. Hanya barang layak yang menambah stok.

**Penjualan**  Di Kasir Penjualan, pilih atau pindai barang, tentukan rak dan jumlah, lalu proses pembayaran. Pembeli umum boleh tanpa data pelanggan. Jika 1 dari 8 mouse terjual, stok Kotagede menjadi 7.

**Servis**  Di Antrean & Servis, teknisi mencatat keluhan, pemeriksaan, dan estimasi. Setelah pelanggan setuju, teknisi mencatat pemakaian sparepart, tindakan, dan pemeriksaan akhir. Kasir menerima pembayaran, lalu teknisi menyerahkan unit beserta informasi garansi.

**Laporan**  Pemilik memilih cabang dan periode untuk meninjau transaksi. Gunakan laporan stok dan aset untuk memeriksa persediaan, serta laporan penjualan untuk melihat omzet.

## Penutup presentasi

“Dari contoh ini, kita bisa melihat siapa yang memproses transaksi, berapa stok yang berubah, dan dokumen apa yang menjadi buktinya. Jika ada selisih, petugas bisa menelusurinya melalui riwayat mutasi dan surat jalan.”
