# Daftar entitas dan atribut AR Computer

[Hubungan dan kardinalitas](08-relasi.md) · [Kamus tipe dan kunci](02-kamus-data.md) · [Diagram](01-erd.md)

## Cara memilih cakupan ERD

| Cakupan kumulatif | Tabel | Kolom fisik | FK di dalam cakupan |
|---|---:|---:|---:|
| Model bisnis PRD, pemetaan yang diusulkan | 34 | 414 | 66 |
| Aplikasi lengkap termasuk pendukung operasional | 39 | 450 | 101 |
| Seluruh skema lokal pada 15 Desember 2026 | 50 | 514 | 102 |

PRD bagian 6 merinci 16 entitas tambahan, sedangkan daftar 18 awal tidak ditandai satu per satu. Pengelompokan di bawah merupakan rekonstruksi dari PRD dan database. Kolom mencakup atribut audit, PK dan FK ke tabel di luar kelompok. Hitungan FK hanya mencakup relasi dengan kedua ujung di dalam cakupan. Angka 414 adalah jumlah kolom fisik dari 34 tabel terpilih, bukan jumlah atribut konseptual wajib.

Untuk ERD operasional gunakan nomor 1–39. Cabang dipetakan ke `toko`, akun staf ke `pengguna`. `users` berelasi dengan `passkeys`. Nama tabel mengikuti MySQL. Label “tambahan PRD” merujuk pada usulan historis, bukan tabel yang baru dibuat dalam pekerjaan dokumentasi. Sejak pembanding `df8aa01`, kolom baru yang diidentifikasi adalah [supplier.email](03-perubahan.md).

**Keterangan** — PK adalah kunci primer, FK adalah kunci asing. Kolom dengan kedua fungsi muncul pada kedua daftar. Klik nama tabel untuk tipe, NULL dan indeks unik.

## Master dan cabang (6)

### 1. [toko](02-kamus-data.md#toko)

Inti · 7 kolom

- **PK** — `id_toko`
- **FK** — —
- **Atribut lain** — `kode_cabang`, `nama_toko`, `jenis_lokasi`, `is_pusat`, `alamat`, `is_active`

### 2. [lokasi_penyimpanan](02-kamus-data.md#lokasi_penyimpanan)

Inti · 9 kolom

- **PK** — `id_lokasi`
- **FK** — `id_cabang`
- **Atribut lain** — `kode_lokasi`, `nama_lokasi`, `jenis_lokasi`, `area_rak`, `is_active`, `created_at`, `updated_at`

### 3. [kategori](02-kamus-data.md#kategori)

Inti · 3 kolom

- **PK** — `id_kategori`
- **FK** — —
- **Atribut lain** — `nama_kategori`, `deskripsi`

### 4. [barang](02-kamus-data.md#barang)

Inti · 15 kolom

- **PK** — `id_barang`
- **FK** — `id_kategori`
- **Atribut lain** — `barcode`, `nama_barang`, `is_active`, `merek`, `tipe`, `satuan`, `spesifikasi`, `harga_beli`, `harga_jual`, `stok_gudang`, `stok_toko`, `total_stok`, `stok_minimum`

### 5. [supplier](02-kamus-data.md#supplier)

Inti · 6 kolom

- **PK** — `id_supplier`
- **FK** — —
- **Atribut lain** — `nama_supplier`, `is_active`, `alamat`, `no_hp`, `email`

### 6. [pelanggan](02-kamus-data.md#pelanggan)

Inti · 5 kolom

- **PK** — `id_pelanggan`
- **FK** — —
- **Atribut lain** — `nama_pelanggan`, `no_hp`, `email`, `alamat`

## Persediaan dan transfer (6)

### 7. [batas_minimum_stok](02-kamus-data.md#batas_minimum_stok)

Inti · 8 kolom

- **PK** — `id_batas_minimum`
- **FK** — `ditetapkan_oleh`, `id_barang`, `id_cabang`
- **Atribut lain** — `jumlah_minimum`, `waktu_penetapan`, `created_at`, `updated_at`

### 8. [persediaan_lokasi](02-kamus-data.md#persediaan_lokasi)

Tambahan PRD · 6 kolom

- **PK** — `id_persediaan`
- **FK** — `id_barang`, `id_lokasi`
- **Atribut lain** — `jumlah_stok`, `created_at`, `updated_at`

### 9. [mutasi_stok](02-kamus-data.md#mutasi_stok)

Inti · 24 kolom

- **PK** — `id_mutasi`
- **FK** — `id_barang`, `id_detail_penjualan`, `id_koreksi`, `id_lokasi_asal`, `id_lokasi_tujuan`, `id_pemakaian_sparepart`, `id_penerimaan`, `id_pengguna`, `id_transfer`
- **Atribut lain** — `rujukan_transaksi`, `kunci_idempotensi`, `tanggal_mutasi`, `waktu_mutasi`, `jenis_mutasi`, `jumlah`, `stok_sebelum`, `stok_sesudah`, `lokasi_asal`, `lokasi_tujuan`, `lokasi`, `keterangan`, `created_at`, `updated_at`

### 10. [transfer_barang](02-kamus-data.md#transfer_barang)

Inti · 37 kolom

- **PK** — `id_transfer`
- **FK** — `id_barang`, `id_baris_pengajuan`, `id_cabang_asal`, `id_cabang_tujuan`, `id_lokasi_asal`, `id_lokasi_tujuan`, `id_pemutus_selisih`, `id_petugas_penerima`, `id_petugas_pengirim`
- **Atribut lain** — `nomor_transfer`, `lokasi_asal`, `lokasi_tujuan`, `alasan`, `jumlah_minta`, `jumlah_disetujui`, `jumlah_kirim`, `jumlah_terima`, `jumlah_terima_layak`, `jumlah_rusak`, `jumlah_kurang`, `selisih`, `status_selisih`, `catatan_keputusan`, `penyelesaian_selisih`, `diselesaikan_oleh`, `tanggal_selesai_selisih`, `status`, `catatan`, `id_pengguna`, `tanggal_kirim`, `tanggal_terima`, `waktu_permintaan`, `waktu_kirim`, `waktu_terima`, `created_at`, `updated_at`

### 11. [stock_opname](02-kamus-data.md#stock_opname)

Inti · 19 kolom

- **PK** — `id_opname`
- **FK** — `id_barang`, `id_lokasi`, `id_petugas`
- **Atribut lain** — `nomor_opname`, `lokasi`, `periode`, `stok_sistem`, `stok_fisik`, `selisih`, `hasil_penelusuran`, `alasan`, `status`, `dikonfirmasi_oleh`, `tanggal_opname`, `waktu_hitung`, `tanggal_konfirmasi`, `created_at`, `updated_at`

### 12. [koreksi_persediaan](02-kamus-data.md#koreksi_persediaan)

Inti · 13 kolom

- **PK** — `id_koreksi`
- **FK** — `id_opname`, `id_pemutus`, `id_pengaju`
- **Atribut lain** — `jumlah_koreksi`, `alasan`, `status`, `catatan_keputusan`, `waktu_pengajuan`, `waktu_keputusan`, `waktu_penerapan`, `created_at`, `updated_at`

## Pengadaan dan penerimaan (5)

### 13. [pengajuan_kebutuhan](02-kamus-data.md#pengajuan_kebutuhan)

Inti · 21 kolom

- **PK** — `id_pengajuan`
- **FK** — `id_cabang_pemohon`, `id_pengaju`
- **Atribut lain** — `nomor_pengajuan`, `versi_pengajuan`, `id_barang`, `jumlah`, `jumlah_transfer`, `jumlah_pembelian`, `lokasi_pemohon`, `alasan`, `id_pengguna`, `tanggal_pengajuan`, `waktu_pengajuan`, `status`, `hasil_pemeriksaan`, `tindakan_arah`, `id_transfer`, `id_pembelian`, `created_at`, `updated_at`

### 14. [detail_pengajuan_kebutuhan](02-kamus-data.md#detail_pengajuan_kebutuhan)

Tambahan PRD · 14 kolom

- **PK** — `id_baris_pengajuan`
- **FK** — `id_barang`, `id_pemutus`, `id_pengajuan`
- **Atribut lain** — `jumlah_diminta`, `alasan`, `jumlah_disetujui`, `jumlah_untuk_pembelian`, `jumlah_untuk_transfer`, `status_keputusan`, `catatan_keputusan`, `waktu_keputusan`, `created_at`, `updated_at`

### 15. [pembelian](02-kamus-data.md#pembelian)

Inti · 11 kolom

- **PK** — `id_pembelian`
- **FK** — `id_cabang_penerima`, `id_pengguna`, `id_petugas`, `id_supplier`
- **Atribut lain** — `nomor_pesanan`, `tanggal_pembelian`, `total_pembelian`, `status`, `status_pesanan`, `catatan`

### 16. [detail_pembelian](02-kamus-data.md#detail_pembelian)

Inti · 7 kolom

- **PK** — `id_detail_pembelian`
- **FK** — `id_barang`, `id_baris_pengajuan`, `id_pembelian`
- **Atribut lain** — `jumlah`, `harga_beli`, `subtotal`

### 17. [penerimaan_barang](02-kamus-data.md#penerimaan_barang)

Inti · 20 kolom

- **PK** — `id_penerimaan`
- **FK** — `id_barang`, `id_detail_pembelian`, `id_pembelian`, `id_petugas`
- **Atribut lain** — `jumlah_dipesan`, `jumlah_diterima`, `jumlah_layak`, `jumlah_ditolak`, `kondisi_barang`, `lokasi_penerimaan`, `catatan`, `catatan_pemeriksaan`, `diterima_oleh`, `tanggal_terima`, `waktu_terima`, `waktu_konfirmasi`, `status_penerimaan`, `created_at`, `updated_at`

## Penjualan dan diskon (3)

### 18. [ketentuan_diskon](02-kamus-data.md#ketentuan_diskon)

Tambahan PRD · 9 kolom

- **PK** — `id_diskon`
- **FK** — `ditetapkan_oleh`
- **Atribut lain** — `nama_diskon`, `jenis_diskon`, `nilai_diskon`, `is_active`, `waktu_penetapan`, `created_at`, `updated_at`

### 19. [penjualan](02-kamus-data.md#penjualan)

Inti · 18 kolom

- **PK** — `id_penjualan`
- **FK** — `id_cabang`, `id_diskon`, `id_kasir`, `id_pelanggan`, `id_pengguna`
- **Atribut lain** — `nomor_transaksi`, `tanggal_penjualan`, `total_sebelum_diskon`, `nominal_diskon`, `metode_pembayaran`, `jumlah_diterima`, `kembalian`, `status_pembayaran`, `status_transaksi`, `total_bayar`, `created_at`, `updated_at`

### 20. [detail_penjualan](02-kamus-data.md#detail_penjualan)

Inti · 7 kolom

- **PK** — `id_detail_penjualan`
- **FK** — `id_barang`, `id_lokasi_asal`, `id_penjualan`
- **Atribut lain** — `jumlah`, `harga`, `subtotal`

## Servis dan estimasi (6)

### 21. [perangkat_pelanggan](02-kamus-data.md#perangkat_pelanggan)

Tambahan PRD · 8 kolom

- **PK** — `id_perangkat`
- **FK** — `id_pelanggan`
- **Atribut lain** — `jenis_perangkat`, `merek`, `tipe`, `nomor_seri`, `created_at`, `updated_at`

### 22. [servis](02-kamus-data.md#servis)

Inti · 16 kolom

- **PK** — `id_servis`
- **FK** — `id_cabang`, `id_pelanggan`, `id_pengguna`, `id_perangkat`, `id_teknisi_penerima`
- **Atribut lain** — `nomor_servis`, `tanggal_servis`, `waktu_pendaftaran`, `keluhan`, `diagnosis`, `tindakan`, `status_servis`, `biaya_jasa`, `created_at`, `updated_at`

### 23. [pemeriksaan_servis](02-kamus-data.md#pemeriksaan_servis)

Tambahan PRD · 13 kolom

- **PK** — `id_pemeriksaan`
- **FK** — `id_servis`, `id_teknisi`
- **Atribut lain** — `jenis_pemeriksaan`, `komponen`, `kondisi_awal`, `kelengkapan`, `hasil_pemeriksaan`, `diagnosis`, `rujukan_foto`, `waktu_pemeriksaan`, `created_at`, `updated_at`

### 24. [rekomendasi_perbaikan](02-kamus-data.md#rekomendasi_perbaikan)

Tambahan PRD · 8 kolom

- **PK** — `id_rekomendasi`
- **FK** — `id_pemeriksaan`
- **Atribut lain** — `uraian_rekomendasi`, `pilihan_pelanggan`, `waktu_pilihan`, `catatan`, `created_at`, `updated_at`

### 25. [estimasi_servis](02-kamus-data.md#estimasi_servis)

Tambahan PRD · 11 kolom

- **PK** — `id_estimasi`
- **FK** — `id_servis`, `id_teknisi`
- **Atribut lain** — `nomor_versi`, `estimasi_waktu`, `total_estimasi`, `status_estimasi`, `keputusan_pelanggan`, `waktu_keputusan`, `created_at`, `updated_at`

### 26. [detail_estimasi_servis](02-kamus-data.md#detail_estimasi_servis)

Tambahan PRD · 11 kolom

- **PK** — `id_detail_estimasi`
- **FK** — `id_barang`, `id_estimasi`, `id_rekomendasi`
- **Atribut lain** — `jenis_biaya`, `uraian`, `jumlah`, `harga_satuan`, `subtotal`, `created_at`, `updated_at`

## Pengerjaan hingga penyerahan (8)

### 27. [kebutuhan_sparepart_servis](02-kamus-data.md#kebutuhan_sparepart_servis)

Tambahan PRD · 13 kolom

- **PK** — `id_kebutuhan_sparepart`
- **FK** — `id_barang`, `id_baris_pengajuan`, `id_detail_estimasi`, `id_servis`, `id_teknisi`, `id_transfer`
- **Atribut lain** — `jumlah_dibutuhkan`, `jumlah_disetujui`, `status_pemenuhan`, `waktu_pencatatan`, `created_at`, `updated_at`

### 28. [pemakaian_sparepart_servis](02-kamus-data.md#pemakaian_sparepart_servis)

Tambahan PRD · 8 kolom

- **PK** — `id_pemakaian`
- **FK** — `id_kebutuhan_sparepart`, `id_lokasi_asal`, `id_teknisi`
- **Atribut lain** — `jumlah_dipakai`, `waktu_konfirmasi`, `created_at`, `updated_at`

### 29. [tindakan_perbaikan](02-kamus-data.md#tindakan_perbaikan)

Tambahan PRD · 11 kolom

- **PK** — `id_tindakan`
- **FK** — `id_rekomendasi`, `id_servis`, `id_teknisi`
- **Atribut lain** — `jenis_tindakan`, `uraian_tindakan`, `kendala`, `hasil_tindakan`, `waktu_pencatatan`, `created_at`, `updated_at`

### 30. [pemeriksaan_akhir_servis](02-kamus-data.md#pemeriksaan_akhir_servis)

Tambahan PRD · 9 kolom

- **PK** — `id_pemeriksaan_akhir`
- **FK** — `id_servis`, `id_teknisi`
- **Atribut lain** — `hasil_pengujian`, `status_kelulusan`, `catatan`, `waktu_pemeriksaan`, `created_at`, `updated_at`

### 31. [riwayat_verifikasi_biaya_servis](02-kamus-data.md#riwayat_verifikasi_biaya_servis)

Tambahan PRD · 10 kolom

- **PK** — `id_verifikasi`
- **FK** — `id_estimasi`, `id_petugas`, `id_servis`
- **Atribut lain** — `jenis_peristiwa`, `catatan_koreksi`, `biaya_akhir`, `waktu_peristiwa`, `created_at`, `updated_at`

### 32. [tagihan_servis](02-kamus-data.md#tagihan_servis)

Tambahan PRD · 11 kolom

- **PK** — `id_tagihan_servis`
- **FK** — `id_estimasi_disetujui`, `id_petugas_konfirmasi`, `id_servis`
- **Atribut lain** — `biaya_jasa`, `biaya_sparepart`, `total_tagihan`, `status_tagihan`, `waktu_konfirmasi_biaya`, `created_at`, `updated_at`

### 33. [pembayaran_servis](02-kamus-data.md#pembayaran_servis)

Tambahan PRD · 13 kolom

- **PK** — `id_pembayaran_servis`
- **FK** — `id_kasir`, `id_tagihan_servis`
- **Atribut lain** — `nomor_bukti`, `metode_pembayaran`, `nominal_pembayaran`, `jumlah_diterima`, `kembalian`, `status_pembayaran`, `waktu_bayar`, `rujukan_bukti`, `created_at`, `updated_at`

### 34. [penyerahan_unit](02-kamus-data.md#penyerahan_unit)

Tambahan PRD · 13 kolom

- **PK** — `id_penyerahan`
- **FK** — `id_petugas`, `id_servis`
- **Atribut lain** — `nama_penerima`, `waktu_penyerahan`, `kelengkapan_dikembalikan`, `catatan_penyerahan`, `cakupan_garansi`, `durasi_garansi`, `tanggal_akhir_garansi`, `ketentuan_garansi`, `created_at`, `updated_at`

## Pendukung operasional (5)

### 35. [pengguna](02-kamus-data.md#pengguna)

Pendukung · 6 kolom

- **PK** — `id_pengguna`
- **FK** — `id_cabang`
- **Atribut lain** — `username`, `password`, `role`, `remember_token`

### 36. [stok_per_toko](02-kamus-data.md#stok_per_toko)

Pendukung · 3 kolom

- **PK** — `id_barang`, `id_toko`
- **FK** — `id_barang`, `id_toko`
- **Atribut lain** — `jumlah`

### 37. [pengiriman_transfer](02-kamus-data.md#pengiriman_transfer)

Pendukung · 11 kolom

- **PK** — `id`
- **FK** — `id_transfer`
- **Atribut lain** — `id_mutasi`, `nomor_transfer`, `asal`, `tujuan`, `tanggal_kirim`, `kurir`, `barang`, `satuan`, `jumlah`

### 38. [surat_jalan](02-kamus-data.md#surat_jalan)

Pendukung · 9 kolom

- **PK** — `id`
- **FK** — `id_penerimaan`, `pengiriman_id`
- **Atribut lain** — `nomor`, `path`, `nama_file`, `created_at`, `updated_at`, `deleted_at`

### 39. [notifikasi_operasional](02-kamus-data.md#notifikasi_operasional)

Pendukung · 7 kolom

- **PK** — `id`
- **FK** — `id_pengguna`
- **Atribut lain** — `modul`, `pelaku`, `pesan`, `created_at`, `dibaca_at`

## Teknis dan lainnya (11)

### 40. [cache](02-kamus-data.md#cache)

Teknis · 3 kolom

- **PK** — `key`
- **FK** — —
- **Atribut lain** — `value`, `expiration`

### 41. [cache_locks](02-kamus-data.md#cache_locks)

Teknis · 3 kolom

- **PK** — `key`
- **FK** — —
- **Atribut lain** — `owner`, `expiration`

### 42. [failed_jobs](02-kamus-data.md#failed_jobs)

Teknis · 7 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `uuid`, `connection`, `queue`, `payload`, `exception`, `failed_at`

### 43. [job_batches](02-kamus-data.md#job_batches)

Teknis · 10 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `name`, `total_jobs`, `pending_jobs`, `failed_jobs`, `failed_job_ids`, `options`, `cancelled_at`, `created_at`, `finished_at`

### 44. [jobs](02-kamus-data.md#jobs)

Teknis · 7 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `queue`, `payload`, `attempts`, `reserved_at`, `available_at`, `created_at`

### 45. [migrations](02-kamus-data.md#migrations)

Teknis · 3 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `migration`, `batch`

### 46. [passkeys](02-kamus-data.md#passkeys)

Teknis · 8 kolom

- **PK** — `id`
- **FK** — `user_id`
- **Atribut lain** — `name`, `credential_id`, `credential`, `last_used_at`, `created_at`, `updated_at`

### 47. [password_reset_tokens](02-kamus-data.md#password_reset_tokens)

Teknis · 3 kolom

- **PK** — `email`
- **FK** — —
- **Atribut lain** — `token`, `created_at`

### 48. [sessions](02-kamus-data.md#sessions)

Teknis · 6 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `user_id`, `ip_address`, `user_agent`, `payload`, `last_activity`

### 49. [toko_and_stok_per_toko_tables](02-kamus-data.md#toko_and_stok_per_toko_tables)

Teknis · 3 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `created_at`, `updated_at`

### 50. [users](02-kamus-data.md#users)

Teknis · 11 kolom

- **PK** — `id`
- **FK** — —
- **Atribut lain** — `name`, `email`, `email_verified_at`, `password`, `two_factor_secret`, `two_factor_recovery_codes`, `two_factor_confirmed_at`, `remember_token`, `created_at`, `updated_at`
