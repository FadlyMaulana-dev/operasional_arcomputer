# PRD Relasi ERD dan Foreign Key Operasional AR Computer

**Dokumen pendamping** | PRD Database Operasional AR Computer  
**Cakupan** | Pengelolaan Barang, Penjualan, dan Servis  
**Tujuan** | Menghubungkan entitas tambahan ke tabel yang sudah ada dan memberi AI coding spesifikasi FK, kardinalitas, aturan konsistensi, migrasi, dan pengujian.

## Penyesuaian implementasi 15 Desember 2026

- Gunakan [struktur aplikasi](doc.md), [ERD fisik](docs/01-erd.md) dan [kamus atribut](docs/02-kamus-data.md) untuk memeriksa tabel yang sudah diterapkan. Bagian usulan di bawah tetap menjadi acuan desain.
- Sejak `df8aa01`, entitas Supplier mendapat atribut `supplier.email VARCHAR(254) NULL` untuk kontak opsional. Validasi format saat diisi. Tidak ada FK baru. Lihat [riwayat perubahan](docs/03-perubahan.md).
- Pembeli umum boleh tanpa identitas. Penjualan selesai bersifat final. Stok divalidasi per lokasi. Laporan stok fisik dan nilai aset ditampilkan terpisah. Garansi dicatat saat penyerahan tanpa alur klaim. Lihat [aturan bisnis](docs/04-aturan-bisnis.md).
- Untuk pekerjaan baru ikuti [batas kerja](CLAUDE.md) dan [tugas per modul](task/05-tugas.md). Prompt historis bagian 8 tidak menetapkan cakupan tugas saat ini.

## 1. Cara memakai dua PRD

Masukkan PRD Database Operasional AR Computer dan dokumen pendamping ini ke AI coding pada repositori Laravel yang sama. PRD utama menjelaskan kebutuhan data dan aturan bisnis. Dokumen ini menentukan arah relasi dan referensi fisik yang diusulkan. Cocokkan nama, tipe kolom, relasi, dan status dengan kode serta skema aktual sebelum menambah migrasi.

Acuan desain mencakup 34 entitas bisnis, yaitu 18 dari ERD sebelumnya dan 16 usulan tambahan. Angka itu adalah cakupan model logis. Tabel pengguna yang sudah ada dapat ditampilkan sebagai tabel pendukung audit pada ERD fisik. Tabel Laravel seperti cache, jobs, sessions, dan passkeys mengikuti cakupan infrastrukturnya. Jika satu entitas logis sudah diwakili tabel produksi yang setara, gunakan tabel itu; bila dua entitas logis dipetakan ke satu tabel, dokumentasikan bagaimana atribut, relasi, dan riwayatnya ditampung.

### Notasi dan aturan fisik

- A **1 → 0..N** B berarti satu A bisa memiliki nol hingga banyak B. FK berada pada B. Tanda **opsional** berarti FK pada B boleh kosong untuk skenario yang disebut.
- A **1 → 0..1** B berarti FK B harus **UNIQUE** selain menunjuk ke A.
- Nama **cabang** di bawah adalah nama logis. Jika isi tabel toko memang merepresentasikan cabang, FK bernama id_cabang_* dapat merujuk ke toko.id_toko, atau gunakan nama fisik yang setara sesuai repositori.
- Untuk referensi transaksi baru, samakan tipe, panjang, tanda bilangan, charset dan collation FK dengan PK tujuan. Gunakan indeks pada FK dan UNIQUE untuk kunci bisnis. Jaga riwayat master/transaksi dengan kebijakan RESTRICT/NO ACTION atau penonaktifan data master. Penghapusan fisik detail draf mengikuti perilaku aplikasi. Dokumen final dan mutasi harus tetap dapat ditelusuri.
- Pegawai, Pemilik, Teknisi, dan Kasir memakai FK audit ke pengguna.id_pengguna jika peran aplikasi terverifikasi memakai tabel itu. Periksa pemetaan autentikasi terlebih dahulu. Snapshot menunjukkan pembelian, penjualan dan servis merujuk pengguna, sementara passkeys merujuk users.
- Rujukan opsional untuk data lama yang belum terpetakan tetap kosong sepanjang diizinkan. Jalur penulisan data baru tetap menerapkan kewajiban bisnis yang berlaku.

## 2. Relasi yang sudah ada dan menjadi dasar

| Induk | Anak dan FK | Kardinalitas dan tindakan |
|---|---|---|
| kategori | barang.id_kategori | 1 → 0..N. Pertahankan FK dan sifat opsional sesuai skema serta fitur. |
| supplier, pengguna | pembelian.id_supplier, pembelian.id_pengguna | Masing-masing 1 → 0..N. Satu pembelian baru memiliki supplier sesuai aturan pengadaan. |
| pembelian, barang | detail_pembelian.id_pembelian, detail_pembelian.id_barang | Masing-masing 1 → 0..N. Detail pesanan baru harus memiliki induk dan barang. |
| penjualan, barang | detail_penjualan.id_penjualan, detail_penjualan.id_barang | Masing-masing 1 → 0..N. Detail transaksi baru harus memiliki induk dan barang. |
| pelanggan, pengguna | penjualan.id_pelanggan, penjualan.id_pengguna | Masing-masing 1 → 0..N. FK pelanggan boleh kosong untuk pembelian biasa. |
| pelanggan, pengguna | servis.id_pelanggan, servis.id_pengguna | Masing-masing 1 → 0..N. Verifikasi apakah id_pengguna berarti penerima atau Teknisi penanggung jawab sebelum menambah FK untuk peran lain. |
| barang | mutasi_stok.id_barang | 1 → 0..N. Pertahankan FK dan tambah penelusuran lokasi/sumber. |
| barang, toko | stok_per_toko.id_barang, stok_per_toko.id_toko | Secara logis masing-masing 1 → 0..N; pasangan sudah menjadi PK gabungan. Di snapshot FK-nya belum terlihat. Pasang setelah memeriksa data yatim dan makna setiap baris toko. |

## 3. Pengelolaan Barang dan lokasi persediaan

| Induk | Anak dan FK usulan | Kardinalitas dan aturan |
|---|---|---|
| **Cabang** | **Lokasi Penyimpanan**.id_cabang | 1 → 0..N. UNIQUE (id_cabang, kode_lokasi). Jika toko sudah merepresentasikan lokasi fisik, gunakan pemetaan cabang–lokasi yang tervalidasi terlebih dahulu. |
| **Barang**, **Lokasi Penyimpanan** | **Persediaan per Lokasi**.id_barang, .id_lokasi | Masing-masing 1 → 0..N. UNIQUE (id_barang, id_lokasi). Cabang diperoleh lewat lokasi. Tetapkan sumber saldo utama sebelum menyalin stok lama. |
| Barang, Cabang | Batas Minimum Stok.id_barang, .id_cabang | Masing-masing 1 → 0..N. UNIQUE (id_barang, id_cabang) apabila kebijakan minimum berlaku per cabang. |
| Cabang | Pengajuan Kebutuhan.id_cabang_pemohon; Pembelian.id_cabang_penerima | Masing-masing 1 → 0..N. Isi referensi cabang dari data sumber yang bisa dibuktikan. |
| **Pengajuan Kebutuhan**, **Barang** | **Detail Pengajuan Kebutuhan**.id_pengajuan, .id_barang | Masing-masing 1 → 0..N. Saat diajukan, dokumen memiliki minimal satu detail. Alokasi, alasan dan keputusan mengikuti baris barang. Satu pengajuan lama dapat dimigrasikan menjadi satu induk dan satu detail dengan rujukan silang tetap terlacak. |
| Detail Pengajuan Kebutuhan | Detail Pembelian.id_baris_pengajuan; Transfer Barang.id_baris_pengajuan | Masing-masing 1 → 0..N, FK opsional untuk transaksi yang asalnya berbeda atau belum terpetakan. Seluruh pemenuhan terhubung dibatasi oleh alokasi pembelian dan transfer yang sudah disetujui. Jangan membuat kewajiban FK balik dari induk pengajuan ke pembelian/transfer. |
| Detail Pembelian | Penerimaan Barang.id_detail_pembelian | 1 → 0..N untuk mendukung kedatangan bertahap. Baris pesanan menjadi sumber barang dan induk pembelian. Kolom id_barang dan id_pembelian pada penerimaan lama dapat dipertahankan selama pemetaan dan harus cocok dengan baris pesanan bila keduanya terisi. |
| Barang, Cabang | Transfer Barang.id_barang, .id_cabang_asal, .id_cabang_tujuan | Masing-masing 1 → 0..N. Asal dan tujuan berbeda untuk transfer antarcabang. Pencatatan pembaruan stok mengikuti pengiriman dan penerimaan terkonfirmasi. |
| Lokasi Penyimpanan | Transfer Barang.id_lokasi_asal dan .id_lokasi_tujuan; Mutasi Stok.id_lokasi_asal dan .id_lokasi_tujuan | Setiap peran lokasi 1 → 0..N. Atribut lokasi pada transfer opsional sesuai tahap. Lokasi harus cocok dengan cabangnya. Untuk mutasi masuk/keluar, hanya sisi yang relevan yang wajib terisi. |
| Barang, Lokasi Penyimpanan | Stock Opname.id_barang, .id_lokasi | Masing-masing 1 → 0..N. Satu hasil hitung terikat ke satu pasangan barang/lokasi, dengan waktu dan periode pemeriksaan. |
| Stock Opname | Koreksi Persediaan.id_opname | 1 → 0..N bila koreksi perlu riwayat pengajuan tersendiri. Setiap penerapan koreksi harus tunggal dan dapat diaudit. Jika proses yang disetujui menyimpan keputusan dan penerapan langsung di stock_opname, dokumentasikan pemetaan tersebut. |

### Lokasi standar Bantul dan Kotagede

**Master lokasi penyimpanan menetapkan 10 lokasi standar** untuk dua cabang. Masing-masing memiliki satu gudang dan empat rak (R01–R04). Migrasi `2026_12_13_000003_add_etalase_and_operational_notifications.php` menambahkan satu etalase (ETL) per cabang. Jadi terdapat 10 lokasi standar + 2 etalase = **12 lokasi aktif** pada pemeriksaan 15 Desember 2026. Semua merupakan baris pada `lokasi_penyimpanan`. Petugas memilih lokasi fisik yang benar saat transaksi.

| Fungsi lokasi | Bantul | Kotagede | Contoh penggunaan |
|---|---|---|---|
| Gudang Utama / Gudang Cabang | BTL-GDG | KTG-GDG | Penerimaan supplier dan stok cadangan |
| Rak Komputer & Laptop | BTL-R01 | KTG-R01 | PC dan laptop |
| Rak Aksesoris | BTL-R02 | KTG-R02 | Mouse, keyboard dan kabel |
| Rak Elektronik & Jaringan | BTL-R03 | KTG-R03 | Printer, scanner dan router |
| Rak Sparepart Servis | BTL-R04 | KTG-R04 | RAM, SSD dan komponen servis |
| Etalase Penjualan | BTL-ETL | KTG-ETL | Barang siap jual di toko |

Migrasi `2026_12_13_000002_standardize_storage_locations.php` mempertahankan `id_lokasi` lama. GDG-UTAMA menjadi BTL-GDG, RAK-03KAKA (aman) menjadi BTL-R01 dan RAK-TOKO menjadi KTG-GDG. Tujuh lokasi baru mulai dengan saldo nol. Perubahan nama tidak mencatat mutasi dan tidak mengubah saldo atau isi dokumen historis.

### Distribusi internal dan transfer antarcabang

Saldo fisik tersimpan pada `persediaan_lokasi.jumlah_stok`. Kunci unik `(id_barang, id_lokasi)` memastikan satu saldo per pasangan barang dan lokasi. Cabang mengikuti `lokasi_penyimpanan.id_cabang`. Jumlahkan saldo lokasi satu barang dalam cabang tersebut untuk mendapatkan total cabang. Gunakan `stok_per_toko` sebagai rekap pembanding agar saldo tidak dihitung dua kali.

Pemilik dan Gudang membuka **Persediaan → Distribusi Internal** untuk memindahkan barang dari gudang ke rak, dari rak ke gudang, atau antarrak dalam satu cabang. Petugas memilih cabang, barang, asal, tujuan dan jumlah, lalu memeriksa pratinjau saldo. Kedua lokasi harus aktif dan berbeda. Jumlah wajib positif dan tidak boleh melebihi saldo asal.

Satu permintaan `POST /stok/distribusi` memperbarui dua saldo `persediaan_lokasi` dan menghasilkan dua baris `mutasi_stok` dalam satu transaksi database. Distribusi Keluar bernilai negatif dan Distribusi Masuk bernilai positif. Kedua baris memiliki barang, `id_lokasi_asal`, `id_lokasi_tujuan` dan `rujukan_transaksi` yang sama (DIS-UUID). Akhiran -OUT dan -IN pada `kunci_idempotensi` membedakan kedua sisi dan mencegah pencatatan ulang. Jika satu sisi gagal, seluruh perubahan dibatalkan. Riwayat distribusi menampilkan sisi keluar satu kali per pemindahan.

**Dampak pada ERD.** Distribusi internal memakai relasi Barang, Lokasi Penyimpanan, Persediaan per Lokasi dan Mutasi Stok yang sudah ada. Tidak ada entitas distribusi tambahan. Total stok barang, saldo cabang, dan nilai aset tetap. Distribusi internal tidak menghasilkan surat jalan atau angka masuk dan keluar eksternal di dashboard.

Untuk cabang berbeda gunakan **Transfer Barang**. Satu `transfer_barang` dapat memiliki beberapa `pengiriman_transfer` melalui `id_transfer`. Setiap tahap mencatat jumlah aktual dan kurir serta memiliki paling banyak satu `surat_jalan` melalui `pengiriman_id`. Penerimaan supplier terhubung ke satu surat jalan opsional melalui `surat_jalan.id_penerimaan`. Penghapusan surat jalan tidak menghapus transaksi sumber.

Transfer mendukung **Bantul → Kotagede** dan **Kotagede → Bantul**. Pilih rak asal dan tujuan di cabang berbeda. Simpan rujukan `id_lokasi_asal` dan `id_lokasi_tujuan` sesuai cabang masing-masing. Gudang asal mencatat pengiriman, gudang tujuan mencatat penerimaan. Hanya unit layak menambah saldo tujuan. Pengiriman balik dicatat sebagai transfer tersendiri.

### Dampak pada fitur lain

- **Ketentuan stok awal yang diminta** — saldo awal barang masuk ke gudang pusat. **Implementasi saat ini** — `BarangController@store` memilih gudang cabang akun bila `id_cabang` terisi dan gudang pusat bila kosong. Penerapan aturan pusat untuk semua akun masih terbuka. Lihat [catatan STK-01](task/CATATAN.md#stk-01).
- Penerimaan supplier menambah stok layak di gudang cabang penerima PO. Gunakan Distribusi Internal untuk menata stok setelah penerimaan.
- Etalase mulai dengan saldo nol. Pemilik atau Gudang dapat mengisi etalase melalui Distribusi Internal dari gudang atau rak di cabang yang sama. Barang dari etalase juga bisa dipindahkan kembali. Kasir memprioritaskan etalase yang memiliki stok barang tersebut, lalu rak penjualan dan gudang. Teknisi memprioritaskan R04 di cabang servis bila tersedia. Lokasi yang dipilih menentukan saldo yang dikurangi.
- Riwayat transfer dipisahkan berdasarkan cabang asal. Tabel Bantul memuat pengiriman dari Bantul dan tabel Kotagede memuat pengiriman dari Kotagede. Setiap nomor tampil sekali. Pengiriman, penerimaan dan surat jalan tetap terhubung ke transaksi yang sama.
- Stock opname memeriksa pasangan barang dan lokasi. Mutasi pada rak lain yang tidak terkait tidak membatalkan acuan hitung. Lokasi dengan stok positif harus dikosongkan sebelum dinonaktifkan.
- Peringatan minimum muncul saat total stok satu barang di cabang kurang dari atau sama dengan batas minimum cabang. Laporan menyajikan dua tabel terpisah. Tabel stok menampilkan saldo lokasi, total cabang dan batas minimum. Tabel aset menghitung nilai tiap lokasi dari jumlah stok dikali harga beli. Total cabang yang berulang di beberapa baris tidak boleh dijumlahkan kembali.

Lihat [matriks aturan per fitur](docs/04-aturan-bisnis.md#persediaan-per-lokasi) dan [skenario verifikasi](TESTING.md#uji-lokasi-fisik).

### Akun dan cabang kerja

Migrasi `2026_12_14_000001_cabang_pengguna.php` menghubungkan `pengguna.id_cabang` ke `toko.id_toko` (1 ke 0..N staf). Pemilik memiliki nilai kosong dan dapat memilih gabungan atau satu cabang pada dashboard dan laporan. Staf wajib memiliki satu cabang aktif. Pemilik mengatur penugasan di Data Pengguna. Perubahan peran atau cabang menghapus salinan notifikasi akun tersebut. Migrasi `2026_12_14_000002_remember_pengguna.php` menambahkan `remember_token` untuk opsi ingat akun.

| Peran | Bantul (pusat) | Kotagede |
| --- | --- | --- |
| Gudang | gudang_atox | gudang_kotagede |
| Kasir | kasir_penjualan | kasir_kotagede |
| Teknisi | teknisi_servis | servis_kotagede |

Admin menggunakan akun admin_ar dan Pemilik menggunakan pemilik_ar. Login memeriksa peran dan mengambil cabang dari akun. Katalog barang, kategori, supplier, pelanggan, perangkat pelanggan dan ketentuan diskon dipakai bersama. Saldo, mutasi, penghitungan fisik, penjualan, pekerjaan servis, PO dan penerimaan mengikuti cabang transaksi. Pemilik menetapkan batas minimum, memutuskan pengajuan dan transfer serta menyetujui koreksi stok. Lihat [penyesuaian per FR](docs/09-penyesuaian-srs.md).

Gudang tujuan meminta transfer. Gudang asal mengirim dan mengelola surat jalan per pengiriman. Gudang tujuan mengonfirmasi penerimaan. Aturan berlaku dua arah. Untuk perpindahan dalam satu cabang gunakan distribusi internal. Kasir membuat atau melunasi tagihan servis cabangnya. Teknisi memproses servis dan menyerahkan unit.

### Riwayat keputusan Pemilik

Dashboard dan menu Pemilik menyediakan pengaturan batas stok, diskon, pengguna serta laporan penjualan, pembelian, servis dan persediaan. Hanya Pemilik dapat membuka [riwayat keputusan](docs/02-kamus-data.md#riwayat_keputusan_pemilik). Setiap keputusan berhasil dicatat bersama transaksi sumber. Pemilik dapat menelusuri nomor dokumen, jenis dan hasil keputusan. Arsip lama ditandai terpisah karena tanggal, pelaku atau alasan mungkin tidak tersedia.

### Cek stok antarcabang dan pengajuan kebutuhan servis

**Status** — Menu baca Cek Stok Antarcabang tersedia untuk empat peran. Form kebutuhan servis menampilkan saldo per cabang dan jumlah kekurangan. Penyesuaian dashboard masih direncanakan. Lihat [struktur sistem](doc.md) dan [panduan testing](TESTING.md). Hak baca lintas cabang hanya berlaku untuk ringkasan ketersediaan. Cabang kerja staf tetap mengikuti akun.

| Hak akses | Pemilik | Gudang | Teknisi | Kasir |
|---|---|---|---|---|
| Melihat jumlah stok setiap cabang | Ya | Ya | Ya | Ya |
| Melihat nilai aset seluruh cabang | Ya | Tidak | Tidak | Tidak |
| Mengubah stok di luar cabang kerja | Melalui transaksi resmi | Tidak | Tidak | Tidak |
| Mengajukan kebutuhan servis | Ya | Cabang sendiri | Cabang sendiri | Tidak |
| Meminta transfer | Ya | Sebagai gudang tujuan | Tidak | Tidak |
| Menyetujui PO | Ya | Tidak | Tidak | Tidak |

Gudang cabang bertanggung jawab atas pemenuhan kebutuhan setempat. Pemilik memeriksa pengajuan kedua cabang. Pemeriksaan pengajuan tidak mengubah saldo.

#### Tampilan dan keputusan pemenuhan

- **Dashboard cabang** menampilkan jumlah jenis barang habis dan menipis di cabang kerja. Barang habis memiliki saldo nol. Barang menipis memiliki saldo positif hingga batas minimum cabang. Kedua kelompok tidak tumpang tindih.
- **Persediaan → Cek Stok Antarcabang** menyediakan pencarian berdasarkan kode, nama atau spesifikasi. Tampilkan identitas barang dan jumlah tersedia di Bantul dan Kotagede. Respons pencarian tidak memuat harga modal, nilai aset, rincian rak atau riwayat mutasi. Halaman ini hanya untuk membaca data.
- **Form pengajuan kebutuhan servis** menampilkan saldo kedua cabang saat barang dipilih. Perbarui saran ketika jumlah berubah. Gunakan cabang servis sebagai tujuan. Pemilik memilih cabang bila pengajuan tidak terikat servis.

| Kondisi | Tindakan |
|---|---|
| Stok lokal cukup | Teknisi memakai stok lokal melalui transaksi servis. |
| Stok lokal kurang, cabang lain punya stok | Ajukan kekurangan ke Gudang setempat. Gudang tujuan meminta transfer setelah memastikan jumlah yang dapat dikirim dengan Gudang asal. |
| Masih ada kekurangan setelah konfirmasi atau kedua cabang kosong | Pemilik menentukan alokasi pembelian. Gudang cabang penerima membuat draf PO sesuai alokasi dan mengonfirmasi pemesanan. |

Melihat stok dan mengajukan kebutuhan tidak mencadangkan atau mengurangi saldo. Periksa ulang ketersediaan sebelum pemakaian dan pengiriman. Barang dalam perjalanan baru tersedia di tujuan setelah penerimaan terkonfirmasi.

#### Kriteria penerimaan

1. Keempat peran dapat mencari barang dan melihat saldo kedua cabang. Uji dari Bantul dan Kotagede. Staf tidak dapat mengambil rincian terbatas cabang lain dengan mengganti parameter permintaan.
2. Kasir ditolak saat mengirim pengajuan kebutuhan servis. Teknisi dapat mengajukan kebutuhan cabangnya, tetapi tidak dapat membuat transfer langsung. Server menolak pemalsuan cabang pemohon.
3. Untuk kebutuhan 5 unit dengan 2 unit lokal dan 1 unit yang dikonfirmasi untuk transfer, saran pembelian hanya 2 unit. Jika saldo berubah, petugas melihat kekurangan terbaru sebelum melanjutkan.
4. Pencarian tidak membuat mutasi atau notifikasi. Pengajuan memberi tahu Gudang setempat dan Gudang pusat. Pengiriman dan penerimaan mengikuti aturan transfer yang berlaku.

### Notifikasi operasional lintas cabang

Migrasi `2026_12_13_000003_add_etalase_and_operational_notifications.php` menambahkan dua etalase dan tabel `notifikasi_operasional`. Relasi penerima adalah `pengguna.id_pengguna` 1 ke 0..N `notifikasi_operasional.id_pengguna`. Setiap akun menerima baris sendiri dengan `id`, `modul`, `pelaku` (nama akun saat kejadian), `pesan`, `created_at` dan `dibaca_at` yang kosong sampai dibaca. Penghapusan akun menghapus salinan milik akun tersebut.

Pemilik menerima semua ringkasan. Barang dan kategori diberitahukan ke semua akun. Transfer diberitahukan kepada kedua cabang. Distribusi internal hanya masuk ke cabang terkait dan Pemilik. Penjualan memberi tahu kasir dan gudang setempat, servis memberi tahu teknisi dan kasir setempat. Pengajuan kebutuhan juga masuk ke gudang pusat. Contohnya penambahan barang, distribusi ke etalase, permintaan transfer, tiap pengiriman, penerimaan, koreksi stok, pengadaan, transaksi kasir, tahap servis dan pengelolaan surat jalan. Aktivitas melihat halaman, mengunduh dokumen dan validasi yang gagal tidak mengirim notifikasi.

Migrasi `2026_12_13_000004_notify_transfers_in_transit.php` memberi ringkasan awal untuk transfer yang masih dalam pengiriman dan belum memiliki notifikasi bagi penerima.

Lonceng di header menampilkan jumlah yang belum dibaca. Panel mengambil 15 notifikasi terbaru dan dapat diperluas sampai 100. Halaman aktif memeriksa pembaruan setiap 15 detik, setelah navigasi berhasil dan saat tab kembali aktif. `GET /notifikasi` dan `POST /notifikasi/baca` hanya mengakses salinan akun yang sedang masuk. Menandai satu atau semua pesan sebagai dibaca tidak mengubah status akun lain.

### Sumber Mutasi Stok

Gunakan FK sumber sesuai jenis mutasi jika skema mendukung. Referensi eksplisit yang disarankan adalah id_penerimaan, id_transfer, id_detail_penjualan, id_pemakaian_sparepart, dan id_koreksi pada mutasi_stok. Setiap sumber dapat menghasilkan 0..N baris mutasi, misalnya penerimaan yang dibagi ke beberapa rak atau transfer yang mencatat sisi keluar dan masuk. Satu baris mutasi merujuk satu peristiwa sumber yang sesuai dengan jenisnya. Bila repositori tetap memakai pasangan jenis sumber/rujukan_transaksi, validasi keberadaan dan kecocokan sumber di service transaksi. Simpan referensi lama selama fase migrasi.

Untuk mencegah mutasi rangkap, gunakan identitas unik per peristiwa yang mencakup tahap dan alokasi lokasi ketika peristiwa menghasilkan beberapa baris. Nomor transfer saja tidak cukup sebagai kunci unik karena satu transfer bisa menghasilkan mutasi keluar dan masuk. Untuk transfer, pengurangan terjadi saat pengiriman terkonfirmasi, dan penambahan hanya sejumlah barang layak setelah penerimaan terkonfirmasi.

## 4. Penjualan, diskon, tagihan, dan pembayaran

| Induk | Anak dan FK usulan | Kardinalitas dan aturan |
|---|---|---|
| Cabang | Penjualan.id_cabang | 1 → 0..N. Cabang transaksi menjadi dasar validasi stok. |
| **Ketentuan Diskon** | Penjualan.id_diskon atau Detail Penjualan.id_diskon | 1 → 0..N, FK opsional. Gunakan FK pada tingkat yang sesuai dengan kebijakan yang diverifikasi: transaksi atau baris barang. Simpan nominal diskon terapan dan total pada transaksi final agar perubahan aturan tidak mengubah hasil transaksi lama. |
| Lokasi Penyimpanan | Detail Penjualan.id_lokasi_asal | 1 → 0..N jika satu baris diambil dari satu lokasi. Jika beberapa lokasi, pakai mutasi keluar per lokasi yang merujuk detail penjualan. |
| Servis | **Tagihan Servis**.id_servis | Usulan dasar 1 → 0..1 untuk satu tagihan final per servis, dengan UNIQUE id_servis pada tagihan. Gunakan riwayat verifikasi untuk perubahan biaya sebelum finalisasi. Jika aplikasi atau aturan yang disetujui memerlukan beberapa versi tagihan tersendiri, ubah menjadi 1 → 0..N dengan aturan maksimal satu tagihan aktif dan pengujian penagihan rangkap. |
| Estimasi Servis | **Tagihan Servis**.id_estimasi_disetujui | 1 → 0..N secara relasi FK, bersifat opsional untuk kondisi yang sah. Bila diisi, versi estimasi harus disetujui dan berasal dari servis yang sama. |
| **Tagihan Servis** | **Pembayaran Servis**.id_tagihan_servis | Usulan dasar 1 → 0..1 pembayaran final per tagihan, dengan UNIQUE id_tagihan_servis. Gunakan 1 → 0..N hanya jika percobaan pembayaran perlu disimpan sesuai kebutuhan. Model itu tetap harus menegakkan finalisasi lunas satu kali. |
| Pengguna/Kasir | tagihan_servis.id_konfirmasi_biaya; pembayaran_servis.id_kasir | Masing-masing 1 → 0..N. Simpan petugas dan waktu konfirmasi melalui identitas aplikasi yang sudah digunakan. |

Pembayaran barang tetap dapat memakai atribut pada penjualan untuk skenario satu pembayaran final. Penjualan barang tetap dapat diselesaikan tanpa memilih pelanggan. Pembayaran servis merujuk tagihan dan servis terkait. Pengeluaran sparepart hanya terjadi pada pencatatan pemakaian aktual.

## 5. Hubungan rincian Servis

| Induk | Anak dan FK usulan | Kardinalitas dan aturan |
|---|---|---|
| Pelanggan | **Perangkat Pelanggan**.id_pelanggan | 1 → 0..N. Satu pelanggan dapat mendaftarkan beberapa perangkat. Nomor seri opsional. |
| Perangkat Pelanggan, Cabang | servis.id_perangkat, servis.id_cabang | Masing-masing 1 → 0..N. Satu perangkat dapat memiliki beberapa nomor servis. Data servis lama tanpa identitas perangkat yang jelas memerlukan pemetaan sebelum FK diwajibkan. |
| Servis | **Pemeriksaan Servis**.id_servis | 1 → 0..N. Satu servis bisa memiliki pemeriksaan awal dan temuan tambahan. |
| Pemeriksaan Servis | **Rekomendasi Perbaikan**.id_pemeriksaan | 1 → 0..N. Simpan pilihan pelanggan per rekomendasi. |
| Servis | **Estimasi Servis**.id_servis | 1 → 0..N. UNIQUE (id_servis, nomor_versi). Pertahankan versi lama setelah revisi. |
| Estimasi Servis | **Detail Estimasi Servis**.id_estimasi | 1 → 0..N. Estimasi yang diajukan untuk persetujuan punya rincian sesuai SRS. |
| Rekomendasi Perbaikan, Barang | Detail Estimasi Servis.id_rekomendasi, .id_barang | Masing-masing 1 → 0..N dengan FK opsional sesuai jenis biaya. Jika rekomendasi diisi, pastikan berasal dari servis yang sama. Simpan harga satuan historis pada detail. |
| Servis, Barang | **Kebutuhan Sparepart Servis**.id_servis, .id_barang | Masing-masing 1 → 0..N. Simpan jumlah kebutuhan, jumlah disetujui dan status pemenuhan. |
| Rekomendasi Perbaikan atau Detail Estimasi Servis | Kebutuhan Sparepart Servis.id_rekomendasi atau .id_detail_estimasi | 1 → 0..N pada rujukan yang dipakai. Tetapkan rujukan yang menjadi dasar kebutuhan dan persetujuan jumlah. Jika keduanya dipertahankan, validasi bahwa keduanya berasal dari servis dan rincian barang yang sama. |
| Transfer Barang, Detail Pengajuan Kebutuhan | Kebutuhan Sparepart Servis.id_transfer, .id_baris_pengajuan | Masing-masing 1 → 0..N, FK opsional. Usulan ini berlaku saat satu kebutuhan punya maksimal satu rujukan per jenis. Jika ada pemenuhan bertahap dari beberapa sumber, gunakan tabel alokasi pemenuhan yang merujuk kebutuhan dan baris sumber, serta menyimpan jumlah alokasi. Teknisi menyampaikan kebutuhan, sedangkan pengajuan transfer mengikuti kewenangan SRS. |
| Kebutuhan Sparepart Servis, Lokasi Penyimpanan | **Pemakaian Sparepart Servis**.id_kebutuhan_sparepart, .id_lokasi_asal | Masing-masing 1 → 0..N. Setiap pengambilan aktual memiliki lokasi asal. Konfirmasi penggunaan menghasilkan mutasi yang merujuk pemakaian itu. Validasi jumlah kumulatif terhadap kebutuhan disetujui dan saldo. |
| Servis, Rekomendasi Perbaikan | **Tindakan Perbaikan**.id_servis, .id_rekomendasi | Masing-masing 1 → 0..N. FK rekomendasi opsional apabila ada tindakan yang dicatat tanpa rujukan tersebut sesuai alur yang sah. Bila diisi, pastikan berasal dari servis yang sama. |
| Servis | **Pemeriksaan Akhir Servis**.id_servis | 1 → 0..N untuk menyimpan setiap pemeriksaan dan uji ulang. |
| Servis, Estimasi Servis | **Riwayat Verifikasi Biaya Servis**.id_servis, .id_estimasi | Masing-masing 1 → 0..N. FK estimasi opsional jika peristiwanya tidak merujuk suatu versi. Simpan pengiriman nota, koreksi, pengiriman ulang, dan konfirmasi sebagai peristiwa terpisah. |
| Servis | **Penyerahan Unit**.id_servis | Usulan dasar 1 → 0..1 penyerahan final, dengan UNIQUE id_servis. Validasi pembayaran lunas bila ada tagihan. Servis dengan keterangan Tidak Ada Tagihan mengikuti SRS. Garansi opsional, dengan tanggal mulai mengikuti penyerahan. |

Identitas Teknisi/petugas dapat ditautkan ke pengguna, dengan 1 → 0..N untuk masing-masing peran dalam pemeriksaan, estimasi, pemakaian, tindakan, verifikasi, dan penyerahan. Validasi kecocokan cabang dan kewenangan melalui aplikasi. Jika dua rujukan mengarah ke pekerjaan yang sama, uji kasus silang, misalnya versi estimasi dari servis A dipakai dalam tagihan servis B.

## 6. Pemeriksaan 16 usulan entitas tambahan

| Modul | Entitas tambahan yang harus terpetakan |
|---|---|
| Barang dan pengadaan | Persediaan per Lokasi → Barang/Lokasi. Detail Pengajuan → Pengajuan/Barang dan menjadi rujukan Detail Pembelian atau Transfer. |
| Penjualan dan pembayaran | Ketentuan Diskon → Penjualan/Detail. Tagihan Servis → Servis/Estimasi. Pembayaran Servis → Tagihan. |
| Servis | Perangkat Pelanggan → Pelanggan/Servis. Pemeriksaan Servis → Servis. Rekomendasi Perbaikan → Pemeriksaan. Estimasi Servis → Servis. Detail Estimasi → Estimasi/Rekomendasi/Barang. Kebutuhan Sparepart → Servis/Barang/sumber pemenuhan. Pemakaian Sparepart → Kebutuhan/Lokasi/Mutasi. Tindakan Perbaikan → Servis/Rekomendasi. Pemeriksaan Akhir → Servis. Riwayat Verifikasi Biaya → Servis/Estimasi. Penyerahan Unit → Servis. |

## 7. Migrasi dan kriteria penerimaan relasi

1. Keluarkan matriks **entitas logis → tabel fisik saat ini → perubahan → FK dan indeks → aturan pengisian data lama**. Periksa tabel toko, stok_per_toko, migrasi, dan model sebelum memilih pemetaan Cabang/Lokasi.
2. Gunakan migrasi maju. Tambahkan struktur referensi dan kolom, lakukan backfill terverifikasi, cek data yatim dan duplikasi, kemudian pasang constraint. Laporkan pasangan lokasi/cabang yang belum bisa dipetakan. Gunakan database uji atau salinan untuk pengujian.
3. Tambahkan relasi Eloquent yang sesuai dengan FK fisik dan kardinalitas. Uji bahwa FK menolak induk yang tidak valid, relasi opsional menerima NULL pada skenario sah, dan aturan UNIQUE menolak duplikasi saldo barang/lokasi, versi estimasi, pembayaran final, atau penyerahan final sesuai pilihan skema.
4. Uji jejak pengadaan dari detail pengajuan ke detail pembelian dan beberapa penerimaan, serta dari jalur transfer ke mutasi keluar/masuk. Buktikan bahwa transaksi lama tetap bisa ditemukan.
5. Uji jejak servis dari pelanggan/perangkat ke pekerjaan, versi estimasi, kebutuhan dan pemakaian, mutasi, tagihan, pembayaran, dan penyerahan. Uji transaksi yang mencoba mencampur referensi dua servis atau dua cabang.
6. Uji penjualan tanpa pelanggan, penjualan dengan diskon, pembaruan saldo berdasarkan lokasi asal, dan finalisasi yang aman diulang. Simpan hasil pengujian migrasi dan aturan transaksi bersama daftar file yang diubah.
7. Catat keputusan desain yang berbeda dari usulan, khususnya jika tagihan/pembayaran perlu beberapa versi, kebutuhan sparepart perlu beberapa sumber, koreksi digabung ke opname, atau Cabang dipetakan ke toko. Laporkan bagian yang masih bergantung pada data bisnis yang belum terverifikasi.

## 8. Prompt untuk Antigravity

> Gunakan PRD Database Operasional AR Computer sebagai spesifikasi utama dan PRD Relasi ERD ini sebagai spesifikasi hubungan datanya. Audit tabel, migrasi, FK dan model yang sudah ada, lalu implementasikan hubungan entitas tambahan ke struktur yang tersedia. Buat matriks pemetaan, migrasi maju, backfill terverifikasi, relasi Eloquent, integrasi service, dan tes kardinalitas serta integritas transaksi pada database uji. Gunakan tabel yang sudah setara. Sebelum memetakan saldo, verifikasi makna data toko dan stok_per_toko. Pertahankan riwayat transaksi lama dan laporkan pemetaan yang ambigu. Terapkan ke database aktif hanya setelah ada persetujuan.
