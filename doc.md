# Struktur rancangan sistem operasional AR Computer

Dokumen ini menjadi indeks dan peta arsitektur aplikasi Bantul (pusat) dan Kotagede. Panduan tiap topik disimpan terpisah.

| Kebutuhan | Dokumen |
|---|---|
| Kalimat revisi per FR, ilustrasi dan dampak ERD | [Penyesuaian SRS](docs/09-penyesuaian-srs.md) |
| Kebutuhan dan model logis | [PRD relasi](PRD-Relasi-ERD-Operasional-AR-Computer.md) |
| Diagram hubungan per modul | [ERD fisik](docs/01-erd.md) |
| Nama entitas, PK, FK dan atribut lainnya | [Daftar entitas](docs/07-entitas.md) |
| Kata kerja dan kardinalitas dua arah | [Nama hubungan](docs/08-relasi.md) |
| Tipe data, NULL, PK, FK dan kunci unik | [Kamus atribut](docs/02-kamus-data.md) |
| Atribut baru dan dampak migrasi | [Catatan perubahan](docs/03-perubahan.md) |
| Wewenang dan keputusan bisnis | [Aturan bisnis](docs/04-aturan-bisnis.md) |
| Batas implementasi | [CLAUDE.md](CLAUDE.md) · [Aturan coding](docs/05-aturan-coding.md) |
| Konteks setiap modul dan ID tugas | [Daftar tugas](task/05-tugas.md) · [Catatan lintas modul](task/CATATAN.md) |
| Pengujian | [Panduan](TESTING.md) · [Hasil](docs/06-hasil-uji.md) |
| Deployment VPS | [Panduan deploy VPS](docs/11-panduan-deploy-vps.md) |

## Alur aplikasi

```mermaid
flowchart LR
    UI[React dan Inertia] --> WEB[routes/web.php]
    WEB --> AUTH[Autentikasi dan AksesCabang]
    AUTH --> CTRL[Controller web]
    CTRL --> SVC[Layanan operasional]
    SVC --> DB[(MySQL)]
    CTRL --> DB
    CTRL --> UI
    API[routes/api.php] --> ROLE[CheckRole pada grup terkait]
    ROLE --> LEGACY[Controller API]
    LEGACY --> DB
```

Modul berbagi satu aplikasi dan database. Jalur web menjalankan operasional cabang. API lama memiliki pembatasan tersendiri. Periksa kedua jalur saat mengubah aturan transaksi. Panduan modul dalam folder `task/` memetakan lokasi kode yang tersebar di Laravel dan React.

## Struktur aplikasi saat ini

| Lapisan | Lokasi di repositori | Fungsi |
|---|---|---|
| Antarmuka React dan TypeScript | `resources/js/pages`, `components` dan `layouts` di bawah `resources/js` | Halaman operasional, komponen bersama dan navigasi |
| Penghubung halaman | Inertia, `resources/js/app.tsx` | Menampilkan halaman dengan data dari Laravel |
| Rute dan kontroler | `routes/web.php`, `app/Http/Controllers` | Menerima permintaan, memvalidasi masukan dan menjalankan alur modul |
| Layanan | `app/Services/InventoryService.php`, `app/Services/PengajuanKebutuhanService.php`, `app/Services/SuratJalanWord.php` | Perubahan saldo, pengajuan kebutuhan dan dokumen surat jalan |
| Data | `app/Models`, kueri database, `database/migrations` | Model, akses data dan perubahan skema |
| Pengujian | `tests` | Pengujian perilaku aplikasi |

## Modul dan tanggung jawab

| Modul | Lingkup kerja |
|---|---|
| Pengguna dan master data | Pemilik menetapkan peran dan cabang staf. Kedua cabang berbagi katalog barang, kategori, pelanggan dan supplier. |
| Persediaan | Gudang mengelola saldo per lokasi, distribusi internal, transfer, surat jalan dan penghitungan fisik. Pemilik menyetujui koreksi. |
| Servis | Teknisi mencatat pekerjaan, estimasi, kebutuhan dan pemakaian sparepart hingga penyerahan unit. |
| Pengadaan | Pemilik memutuskan alokasi. Gudang cabang penerima menyiapkan PO dan mencatat barang masuk. |
| Penjualan dan tagihan | Kasir menangani penjualan dan pembayaran servis di cabang kerja. |
| Dashboard, laporan dan notifikasi | Staf memantau cabang kerja dan transaksi yang melibatkannya. Pemilik dapat melihat satu cabang atau gabungan. |

## Struktur persediaan fisik

Master berisi 10 lokasi standar di dua cabang dan 2 etalase tambahan. Jalur data dimulai dari `toko` → `lokasi_penyimpanan` → `persediaan_lokasi`. Setiap saldo merujuk satu `barang`. Perubahan saldo dicatat pada `mutasi_stok`.

| Alur | Titik masuk | Dampak |
|---|---|---|
| Distribusi internal | `POST /stok/distribusi` | Dua mutasi berpasangan dalam satu cabang. Tidak membutuhkan tabel baru. |
| Transfer dua arah | `POST /stok/transfer` | Rak asal dan tujuan berada di cabang berbeda. Pengiriman dan penerimaan dicatat terpisah. |
| Opname fisik | `POST /stok/opname` | Selisih dihitung per barang dan lokasi. Keputusan pemilik mendahului koreksi. |

Lihat [kode lokasi di PRD](PRD-Relasi-ERD-Operasional-AR-Computer.md#lokasi-standar-bantul-dan-kotagede), [aturan per fitur](docs/04-aturan-bisnis.md#persediaan-per-lokasi) dan [perbedaan aturan stok awal](task/CATATAN.md#stk-01).

## Cek stok antarcabang

Halaman baca `GET /stok-antarcabang` sudah tersedia melalui `StokAntarcabangController` dan `resources/js/pages/stok/antarcabang.tsx`. Pemilik dan Gudang membukanya dari Persediaan, Kasir dari Transaksi Kasir, dan Teknisi dari Layanan Servis. Halaman memperbarui data setiap 30 detik saat aktif. Ikuti [panduan testing](TESTING.md) untuk memeriksa hasilnya.

### Pengajuan dari tab Sparepart

Teknisi memilih rincian estimasi terbaru yang disetujui. Jika stok kurang, **Catat & Ajukan Kekurangan** mencatat kebutuhan dan pengajuan dalam satu transaksi. Nomor servis di alasan pengajuan membantu menemukan permintaan manual yang masih aktif untuk barang dan cabang yang sama. **Catat Kebutuhan Sparepart** menyimpan rujukan ke baris permintaan tersebut. Gudang pusat mengalokasikan transfer atau pembelian. Pencatatan kebutuhan tidak mengurangi stok. Setelah penerimaan, muat ulang halaman servis untuk memeriksa saldo dan mencatat pemakaian.

### Rancangan integrasi lanjutan

Gunakan satu fungsi pembacaan ketersediaan di sisi server untuk dashboard, menu Cek Stok Antarcabang dan form kebutuhan. Menu dan form menampilkan dua cabang. Dashboard staf hanya merangkum cabang kerja.

~~~mermaid
flowchart TD
    A[Pilih barang dan jumlah untuk servis] --> B{Stok lokal cukup?}
    B -->|Ya| C[Pakai stok melalui transaksi servis]
    B -->|Tidak| D[Ajukan kekurangan ke Gudang setempat]
    D --> E{Ada stok yang bisa ditransfer?}
    E -->|Ya| F[Gudang tujuan meminta transfer]
    F --> L[Pemilik menyetujui transfer]
    L --> G[Gudang asal mengirim]
    G --> H[Gudang tujuan menerima]
    E -->|Tidak| I[Pemilik memeriksa kebutuhan pembelian]
    F -->|Masih kurang setelah konfirmasi| I
    I -->|Disetujui| J[Gudang membuat PO dan mengonfirmasi pesanan]
    J --> K[Gudang menerima barang dari supplier]
    H --> B
    K --> B
~~~

Jika pemenuhan datang bertahap, periksa pengajuan yang masih berjalan sebelum membuat permintaan tambahan. Barang yang sudah dijanjikan untuk transfer atau dipesan dapat mengurangi kebutuhan pembelian baru. Teknisi baru dapat memakainya setelah barang diterima.

### Sumber data dan batas akses

1. Hubungkan `persediaan_lokasi` ke `lokasi_penyimpanan` melalui `id_lokasi`. Kelompokkan saldo layak pakai menurut `id_barang` dan `id_cabang`. Gunakan satu sumber saldo agar angka dari `stok_per_toko` tidak ikut dijumlahkan.
2. Cocokkan hasil dengan katalog dan cabang aktif. Tampilkan nol bila barang belum memiliki baris saldo di cabang tersebut. Jika pembacaan gagal, tampilkan pesan gagal dan sediakan percobaan ulang agar gangguan tidak memicu saran pembelian.
3. Kirim hanya kode, nama, spesifikasi, identitas cabang dan jumlah tersedia ke tampilan lintas cabang. Batasi data di server sebelum dikirim ke peramban. Periksa izin kembali pada setiap transaksi.
4. Gunakan `pengguna.id_cabang` untuk staf dan cocokkan dengan cabang servis. Pemilik dapat memilih cabang sesuai konteks transaksi. Gudang tujuan menangani permintaan transfer dan Gudang asal mengonfirmasi jumlah kirim.

### Titik integrasi yang sudah ada

| Operasi | Rute | Kontroler |
|---|---|---|
| Halaman persediaan | `GET /stok` | `StokBarangController@index` |
| Catat kebutuhan servis | `POST /servis/{servis}/kebutuhan-sparepart` | `ServisController@storeKebutuhanSparepart` |
| Buat pengajuan | `POST /pengadaan/pengajuan` | `PengadaanController@simpanPengajuan` |
| Periksa pengajuan | `POST /pengadaan/pengajuan/{pengajuan}/periksa` | `PengadaanController@periksaPengajuan` |
| Minta transfer | `POST /stok/transfer` | `StokBarangController@transferRequest` |
| Kirim dan terima | `POST /stok/transfer/{transfer}/kirim` dan `POST /stok/transfer/{transfer}/terima` | `StokBarangController` |
| Catat pemakaian | `POST /servis/kebutuhan-sparepart/{kebutuhan}/pakai` | `ServisController@pakaiSparepart` |

Untuk transfer dari pengajuan, teruskan `detail_pengajuan_kebutuhan.id_baris_pengajuan` ke permintaan transfer. Pertahankan hubungan antara kebutuhan servis, baris pengajuan dan realisasi agar petugas dapat menelusuri sisa jumlah per pekerjaan. Ringkasan ketersediaan tidak memerlukan tabel saldo baru.

## Verifikasi rancangan

Gunakan matriks peran dan kriteria penerimaan pada bagian **Cek stok antarcabang dan pengajuan kebutuhan servis** di PRD. Uji juga pengiriman sebagian, penerimaan bertahap, pengajuan berulang dan perubahan saldo akibat penjualan saat form masih terbuka. Pastikan rekomendasi diperbarui tanpa membuat transaksi otomatis.
