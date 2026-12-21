# Panduan uji operasional AR Computer

Lihat [hasil pengujian akhir](docs/06-hasil-uji.md) untuk bukti dan batas pengujian sebelumnya. Nomor pada panduan ini mengikuti urutan penggunaan aplikasi.

Gunakan database uji terpisah untuk semua transaksi. Jika hanya ingin melihat fitur baru tanpa mengubah data, ikuti tahap 1 dan 2 dengan barang yang sudah ada. Gunakan profil browser berbeda untuk dua akun yang dibuka bersamaan.

Catat tanggal, akun, nomor transaksi, saldo aktual Bantul dan Kotagede, serta hasil lulus atau gagal di setiap tahap. Jika saldo berbeda, klik **Perbarui**, periksa Riwayat Mutasi Stok dan hentikan transaksi berikutnya sampai penyebabnya jelas.

## Pengujian otomatis

Jalankan `php artisan test` dari direktori proyek. Tes fitur memakai SQLite dalam memori. Tes operasional di [OperationalTestCase](tests/OperationalTestCase.php) memakai MySQL db_operasional_arcomputer_test dengan migrasi lengkap, data contoh Bantul dan Kotagede, serta transaksi yang dibatalkan setelah setiap tes. Periksa jumlah tes yang dilewati jika koneksi MySQL tidak tersedia.

Tes Fortify memakai kolom email dan autentikasi dua faktor khusus SQLite. Hasilnya hanya memverifikasi perilaku pustaka dengan data simulasi. Akun operasional menggunakan username. Passkey terkait tabel users lama tidak ditampilkan untuk akun pengguna.

## 1. Login dan hak akses

1. Masuk sebagai Pemilik dengan akun `pemilik_ar`. Buka **Persediaan → Cek Stok Antarcabang**. Pastikan ada kolom kedua cabang dan total.
2. Ulangi dengan Gudang Bantul `gudang_atox` dan Gudang Kotagede `gudang_kotagede`. Periksa label **Cabang Anda** sesuai akun.
3. Masuk sebagai Kasir `kasir_penjualan` atau `kasir_kotagede`. Cari menu yang sama di **Transaksi Kasir**. Untuk Teknisi `teknisi_servis` atau `servis_kotagede`, lihat **Layanan Servis**.
4. Pastikan halaman hanya menampilkan ketersediaan. Tidak ada harga modal, nilai aset, riwayat mutasi atau tombol transaksi. Keluar dari akun dan buka `/stok-antarcabang`. Aplikasi harus meminta login.

## 2. Pencarian dan filter

1. Pilih barang yang saldonya diketahui dari **Stok Multi-Lokasi** milik Pemilik. Jumlahkan saldo lokasi per cabang. Cocokkan dengan halaman baru.
2. Cari berdasarkan kode, barcode, nama, merek dan spesifikasi secara bergantian. Coba kata yang tidak cocok lalu hapus pencarian.
3. Pilih kategori, lalu satu cabang. Pastikan hanya kolom cabang pilihan yang terlihat. Kembalikan ke semua cabang untuk melihat total.
4. Uji **Habis** (nol), **Menipis** (positif hingga minimum) dan **Tersedia** (di atas minimum). Saat semua cabang tampil, cukup satu cabang cocok agar barang muncul.
5. Biarkan halaman Teknisi Kotagede terbuka di tab aktif selama tahap berikutnya. Periksa pembaruan dalam sekitar 30 detik setelah transaksi atau tekan **Perbarui**. Filter harus tetap sama.

## 3. Master data dan pengadaan

1. Sebagai Pemilik, siapkan kategori, supplier uji, pelanggan uji dan barang aktif **SSD-UJI 256GB** dengan saldo awal nol di kedua cabang. Atur minimum 2 per cabang. Hapus filter lama di halaman pemantauan.
2. Sebagai Gudang Bantul, buka **Pengadaan → Pengajuan Kebutuhan**. Ajukan 20 unit untuk Bantul. Pilih status diajukan.
3. Sebagai Gudang pusat, periksa pengajuan. Alokasikan 20 unit untuk pembelian, pilih supplier dan isi harga uji. Catat nomor PO yang dihasilkan agar tidak membuat PO ganda.
4. Sebagai Pemilik, buka **Persetujuan Pembelian** dan setujui PO. Saldo harus tetap 0 dan 0.
5. Sebagai Gudang Bantul, buka **Penerimaan Barang**. Pilih PO tadi dan gudang Bantul. Konfirmasi 20 datang, 20 layak dan 0 ditolak. Cek saldo 20 dan 0.

### Uji barcode barang dan kasir

1. Kosongkan Kode Barcode saat menambah barang uji. Cocokkan pratinjau Code 128 dengan ID barang lalu simpan. Uji juga kode pabrik dengan nol di depan pada barang uji lain.
2. Coba memakai barcode yang sama pada barang kedua. Simpan harus ditolak. Pastikan mengedit barang tanpa mengubah barcode tetap berhasil.
3. Klik ikon printer di tabel barang. Pilih satu label, lebar 60 mm dan opsi harga. Gunakan Cetak / Simpan PDF. Periksa kode, nama, harga dan tepi label.
4. Di Penjualan Kasir buka transaksi baru, klik Scan dan izinkan kamera. Gunakan localhost atau HTTPS. Pindai label cetak atau tampilkan PDF di layar lain. Satu scan harus menambah satu unit. Tutup pemindai dan periksa indikator kamera mati.
5. Kosongkan keranjang lalu coba scanner USB pada kolom pencarian. Kode yang tidak cocok persis tidak boleh menambah barang saat Enter ditekan. Batalkan transaksi uji agar saldo tidak berubah.

## 4. Distribusi internal dan transfer

1. Gudang Bantul membuka **Distribusi Internal**. Dari gudang, pindahkan 4 unit ke rak penjualan, 3 ke rak servis dan 3 ke etalase. Sisa gudang 10. Total Bantul tetap 20.
2. Gudang Kotagede membuka **Transfer Barang**. Minta 5 unit dari gudang Bantul ke gudang Kotagede. Permintaan belum mengubah saldo.
3. Gudang Bantul mengirim 5 unit dan memeriksa surat jalan. Saat dalam perjalanan, saldo Bantul 15 dan Kotagede 0.
4. Gudang Kotagede mengonfirmasi 5 unit layak. Saldo menjadi 15 dan 5. Cocokkan nomor transfer pada kedua akun.
5. Gudang Kotagede memindahkan 1 unit ke etalase dan 1 ke rak servis. Saldo cabang tetap 5.

## 5. Penjualan dan servis

1. Kasir Bantul menjual 2 unit melalui **Penjualan Kasir** dan menyelesaikan pembayaran. Periksa nota dan saldo 13 dan 5.
2. Kasir Kotagede menjual 1 unit. Periksa saldo 13 dan 4.
3. Teknisi Kotagede membuka **Antrean & Servis**. Daftarkan pelanggan dan perangkat uji, isi diagnosis, buat estimasi dan catat persetujuan pelanggan uji.
4. Tambahkan kebutuhan 1 SSD. Periksa saldo tetap 4 di Kotagede. Catat pemakaian sekali dari rak servis. Saldo Kotagede menjadi 3. Selesaikan pekerjaan.
5. Kasir Kotagede membuka **Tagihan Servis**, membuat tagihan dan mencatat pelunasan. Teknisi menyerahkan unit. Pastikan saldo tidak berkurang lagi.

## 6. Rekonsiliasi dan skenario gagal

1. Gudang masing-masing cabang menjalankan **Stock Opname** per lokasi dengan hasil hitung sesuai sistem. Tanpa selisih, saldo tetap 13 dan 3.
2. Pemilik membuka **Lap. Stok & Aset**, laporan pembelian, penjualan dan servis. Cocokkan 20 diterima, 3 terjual dan 1 dipakai servis. Sisa gabungan **16 unit**. Perpindahan internal dan transfer selesai tidak mengurangi total gabungan.
3. Periksa notifikasi kedua Gudang untuk transfer dan Pemilik untuk pengadaan. Membuka halaman stok saja tidak membuat notifikasi baru.
4. Setelah mencatat saldo akhir, coba menjual 4 unit di Kotagede, menerima ulang pengiriman yang selesai dan melunasi ulang tagihan. Sistem harus mencegah transaksi berlebih atau duplikat. Pastikan saldo tetap 16.
5. Untuk uji koreksi terpisah, simulasikan selisih kurang 1 di satu rak berisi stok. Catat pengajuan koreksi dan minta Pemilik mengonfirmasi. Periksa saldo akhir 15 dan satu koreksi pada riwayat.

## Uji lokasi fisik

Gunakan data uji terpisah. Skenario berikut adalah daftar verifikasi, bukan hasil pengujian yang telah dijalankan. Catat saldo awal, nomor rujukan dan hasil aktual setiap langkah.

1. Cocokkan GDG dan R01–R04 di Bantul dan Kotagede (10 lokasi standar). Pastikan BTL-ETL dan KTG-ETL menambah dua etalase sehingga ada 12 lokasi aktif pada konfigurasi awal.
2. Buat barang uji bersaldo awal sebagai pemilik tanpa cabang. Pastikan saldo masuk ke gudang pusat. Ulangi dengan barang berbeda sebagai gudang cabang dan catat perbedaan [STK-01](task/CATATAN.md#stk-01). Untuk PO Kotagede, pastikan hanya unit layak masuk ke KTG-GDG.
3. Catat nilai dashboard. Dari gudang berisi 11 unit, distribusikan 3 ke etalase yang berisi 2. Periksa saldo 8 dan 5, satu pasangan mutasi −3 dan +3 dengan rujukan sama, serta angka pergerakan eksternal yang tetap.
4. Periksa total cabang 13 di laporan. Dengan batas 5, barang tidak kritis. Dengan batas 13, barang kritis. Pastikan nilai aset dua lokasi berjumlah 13 kali harga beli. Coba nonaktifkan lokasi berstok melalui edit dan tombol status. Keduanya harus ditolak.
5. Dengan stok tersedia di beberapa lokasi, periksa pilihan awal kasir ETL dan teknisi R04. Ulangi dengan ETL kosong dan stok tersedia di R01–R03. Pastikan kasir memilih rak penjualan berstok.
6. Gunakan barang uji yang tersedia di rak asal. Uji BTL-R02 → KTG-R02 dan transaksi baru KTG-R02 → BTL-R02. Periksa asal berkurang saat dikirim, tujuan bertambah saat diterima layak dan setiap transaksi mempunyai rujukan sendiri.
7. Hitung satu barang di satu rak menggunakan Stock Opname. Pastikan stok sistem mengacu ke rak itu. Sesudah koreksi disetujui, periksa saldo rak lain tetap dan total cabang berubah sebesar selisih.

## Uji otomatis khusus halaman baru

Jalankan `php artisan test --filter=StokAntarcabangTest` dengan konfigurasi SQLite di memori dari `phpunit.xml`. Uji ini memeriksa akses dan respons server. Interaksi browser dan rangkaian transaksi di atas tetap perlu diuji manual.
