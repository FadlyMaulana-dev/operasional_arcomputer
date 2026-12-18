# ERD fisik AR Computer

Untuk menggambar ulang, pilih [cakupan dan atribut entitas](07-entitas.md) lalu gunakan [nama hubungan dan kardinalitas](08-relasi.md) sebagai label garis.

Snapshot MySQL 17 Desember 2026. [Kamus atribut](02-kamus-data.md) · [Perubahan](03-perubahan.md) · [PRD logis](../PRD-Relasi-ERD-Operasional-AR-Computer.md)

PRD membahas 34 entitas logis. Database berisi 51 tabel fisik termasuk tabel teknis. Diagram berikut menampilkan 102 FK yang terpasang. Setiap FK muncul di modul tabel anak. Induk lintas modul bisa muncul beberapa kali. Tabel tanpa FK keluar tetap tercantum di kamus.

Tabel [riwayat keputusan](02-kamus-data.md#riwayat_keputusan_pemilik) menyimpan identitas dokumen dan nama pelaku saat keputusan dibuat. Tidak ada FK baru agar catatan tetap terbaca jika akun atau dokumen berubah.

Baca dari kiri ke kanan. Induk di kiri wajib (||) atau opsional (|o) menurut NULL pada anak. Satu induk dapat memiliki nol hingga banyak anak (o{), atau maksimal satu (o|) bila FK sendiri unik. Garis putus-putus menandai relasi nonidentifikasi. Label adalah kolom FK anak. Pembatasan peran, status dan urutan kerja dijelaskan di [aturan bisnis](04-aturan-bisnis.md).

Contoh penelusuran penjualan mulai dari `penjualan`, lalu `detail_penjualan` dan `mutasi_stok`. Untuk penerimaan bertahap, cocokkan `detail_pembelian` dengan seluruh `penerimaan_barang` terkait dan jumlahkan unit layak saja.

## Master dan akses

[pengguna](02-kamus-data.md#pengguna) · [toko](02-kamus-data.md#toko) · [lokasi_penyimpanan](02-kamus-data.md#lokasi_penyimpanan) · [barang](02-kamus-data.md#barang) · [kategori](02-kamus-data.md#kategori) · [pelanggan](02-kamus-data.md#pelanggan) · [supplier](02-kamus-data.md#supplier) · [perangkat_pelanggan](02-kamus-data.md#perangkat_pelanggan)

```mermaid
erDiagram
    riwayat_keputusan_pemilik {
        bigint id PK
        varchar jenis
        varchar referensi
        varchar keputusan
        text catatan
        varchar pelaku
        datetime waktu
        boolean arsip
    }
    kategori |o..o{ barang : "id_kategori"
    toko ||..o{ lokasi_penyimpanan : "id_cabang"
    toko |o..o{ pengguna : "id_cabang"
    pelanggan ||..o{ perangkat_pelanggan : "id_pelanggan"
```

## Persediaan

[persediaan_lokasi](02-kamus-data.md#persediaan_lokasi) · [stok_per_toko](02-kamus-data.md#stok_per_toko) · [batas_minimum_stok](02-kamus-data.md#batas_minimum_stok) · [stock_opname](02-kamus-data.md#stock_opname) · [koreksi_persediaan](02-kamus-data.md#koreksi_persediaan) · [mutasi_stok](02-kamus-data.md#mutasi_stok)

```mermaid
erDiagram
    pengguna |o..o{ batas_minimum_stok : "ditetapkan_oleh"
    barang ||..o{ batas_minimum_stok : "id_barang"
    toko ||..o{ batas_minimum_stok : "id_cabang"
    stock_opname ||..o{ koreksi_persediaan : "id_opname"
    pengguna |o..o{ koreksi_persediaan : "id_pemutus"
    pengguna |o..o{ koreksi_persediaan : "id_pengaju"
    barang |o..o{ mutasi_stok : "id_barang"
    detail_penjualan |o..o{ mutasi_stok : "id_detail_penjualan"
    koreksi_persediaan |o..o{ mutasi_stok : "id_koreksi"
    lokasi_penyimpanan |o..o{ mutasi_stok : "id_lokasi_asal"
    lokasi_penyimpanan |o..o{ mutasi_stok : "id_lokasi_tujuan"
    pemakaian_sparepart_servis |o..o{ mutasi_stok : "id_pemakaian_sparepart"
    penerimaan_barang |o..o{ mutasi_stok : "id_penerimaan"
    pengguna |o..o{ mutasi_stok : "id_pengguna"
    transfer_barang |o..o{ mutasi_stok : "id_transfer"
    barang ||..o{ persediaan_lokasi : "id_barang"
    lokasi_penyimpanan ||..o{ persediaan_lokasi : "id_lokasi"
    barang ||..o{ stock_opname : "id_barang"
    lokasi_penyimpanan |o..o{ stock_opname : "id_lokasi"
    pengguna |o..o{ stock_opname : "id_petugas"
    barang ||--o{ stok_per_toko : "id_barang"
    toko ||--o{ stok_per_toko : "id_toko"
```

## Transfer dan dokumen

[transfer_barang](02-kamus-data.md#transfer_barang) · [pengiriman_transfer](02-kamus-data.md#pengiriman_transfer) · [surat_jalan](02-kamus-data.md#surat_jalan) · [notifikasi_operasional](02-kamus-data.md#notifikasi_operasional)

```mermaid
erDiagram
    pengguna ||..o{ notifikasi_operasional : "id_pengguna"
    transfer_barang ||..o{ pengiriman_transfer : "id_transfer"
    penerimaan_barang |o..o| surat_jalan : "id_penerimaan"
    pengiriman_transfer |o..o| surat_jalan : "pengiriman_id"
    barang ||..o{ transfer_barang : "id_barang"
    detail_pengajuan_kebutuhan |o..o{ transfer_barang : "id_baris_pengajuan"
    toko |o..o{ transfer_barang : "id_cabang_asal"
    toko |o..o{ transfer_barang : "id_cabang_tujuan"
    lokasi_penyimpanan |o..o{ transfer_barang : "id_lokasi_asal"
    lokasi_penyimpanan |o..o{ transfer_barang : "id_lokasi_tujuan"
    pengguna |o..o{ transfer_barang : "id_pemutus_selisih"
    pengguna |o..o{ transfer_barang : "id_petugas_penerima"
    pengguna |o..o{ transfer_barang : "id_petugas_pengirim"
```

## Pengadaan

[pengajuan_kebutuhan](02-kamus-data.md#pengajuan_kebutuhan) · [detail_pengajuan_kebutuhan](02-kamus-data.md#detail_pengajuan_kebutuhan) · [pembelian](02-kamus-data.md#pembelian) · [detail_pembelian](02-kamus-data.md#detail_pembelian) · [penerimaan_barang](02-kamus-data.md#penerimaan_barang)

```mermaid
erDiagram
    barang |o..o{ detail_pembelian : "id_barang"
    detail_pengajuan_kebutuhan |o..o{ detail_pembelian : "id_baris_pengajuan"
    pembelian |o..o{ detail_pembelian : "id_pembelian"
    barang ||..o{ detail_pengajuan_kebutuhan : "id_barang"
    pengguna |o..o{ detail_pengajuan_kebutuhan : "id_pemutus"
    pengajuan_kebutuhan ||..o{ detail_pengajuan_kebutuhan : "id_pengajuan"
    toko |o..o{ pembelian : "id_cabang_penerima"
    pengguna |o..o{ pembelian : "id_pengguna"
    pengguna |o..o{ pembelian : "id_petugas"
    supplier |o..o{ pembelian : "id_supplier"
    barang ||..o{ penerimaan_barang : "id_barang"
    detail_pembelian |o..o{ penerimaan_barang : "id_detail_pembelian"
    pembelian ||..o{ penerimaan_barang : "id_pembelian"
    pengguna |o..o{ penerimaan_barang : "id_petugas"
    toko |o..o{ pengajuan_kebutuhan : "id_cabang_pemohon"
    pengguna |o..o{ pengajuan_kebutuhan : "id_pengaju"
```

## Penjualan

[penjualan](02-kamus-data.md#penjualan) · [detail_penjualan](02-kamus-data.md#detail_penjualan) · [ketentuan_diskon](02-kamus-data.md#ketentuan_diskon)

```mermaid
erDiagram
    barang |o..o{ detail_penjualan : "id_barang"
    lokasi_penyimpanan |o..o{ detail_penjualan : "id_lokasi_asal"
    penjualan |o..o{ detail_penjualan : "id_penjualan"
    pengguna |o..o{ ketentuan_diskon : "ditetapkan_oleh"
    toko |o..o{ penjualan : "id_cabang"
    ketentuan_diskon |o..o{ penjualan : "id_diskon"
    pengguna |o..o{ penjualan : "id_kasir"
    pelanggan |o..o{ penjualan : "id_pelanggan"
    pengguna |o..o{ penjualan : "id_pengguna"
```

## Servis dan estimasi

[servis](02-kamus-data.md#servis) · [pemeriksaan_servis](02-kamus-data.md#pemeriksaan_servis) · [rekomendasi_perbaikan](02-kamus-data.md#rekomendasi_perbaikan) · [estimasi_servis](02-kamus-data.md#estimasi_servis) · [detail_estimasi_servis](02-kamus-data.md#detail_estimasi_servis)

```mermaid
erDiagram
    barang |o..o{ detail_estimasi_servis : "id_barang"
    estimasi_servis ||..o{ detail_estimasi_servis : "id_estimasi"
    rekomendasi_perbaikan |o..o{ detail_estimasi_servis : "id_rekomendasi"
    servis ||..o{ estimasi_servis : "id_servis"
    pengguna |o..o{ estimasi_servis : "id_teknisi"
    servis ||..o{ pemeriksaan_servis : "id_servis"
    pengguna |o..o{ pemeriksaan_servis : "id_teknisi"
    pemeriksaan_servis ||..o{ rekomendasi_perbaikan : "id_pemeriksaan"
    toko |o..o{ servis : "id_cabang"
    pelanggan |o..o{ servis : "id_pelanggan"
    pengguna |o..o{ servis : "id_pengguna"
    perangkat_pelanggan |o..o{ servis : "id_perangkat"
    pengguna |o..o{ servis : "id_teknisi_penerima"
```

## Pengerjaan dan pembayaran

[kebutuhan_sparepart_servis](02-kamus-data.md#kebutuhan_sparepart_servis) · [pemakaian_sparepart_servis](02-kamus-data.md#pemakaian_sparepart_servis) · [tindakan_perbaikan](02-kamus-data.md#tindakan_perbaikan) · [pemeriksaan_akhir_servis](02-kamus-data.md#pemeriksaan_akhir_servis) · [riwayat_verifikasi_biaya_servis](02-kamus-data.md#riwayat_verifikasi_biaya_servis) · [tagihan_servis](02-kamus-data.md#tagihan_servis) · [pembayaran_servis](02-kamus-data.md#pembayaran_servis) · [penyerahan_unit](02-kamus-data.md#penyerahan_unit)

```mermaid
erDiagram
    barang ||..o{ kebutuhan_sparepart_servis : "id_barang"
    detail_pengajuan_kebutuhan |o..o{ kebutuhan_sparepart_servis : "id_baris_pengajuan"
    detail_estimasi_servis |o..o{ kebutuhan_sparepart_servis : "id_detail_estimasi"
    servis ||..o{ kebutuhan_sparepart_servis : "id_servis"
    pengguna |o..o{ kebutuhan_sparepart_servis : "id_teknisi"
    transfer_barang |o..o{ kebutuhan_sparepart_servis : "id_transfer"
    kebutuhan_sparepart_servis ||..o{ pemakaian_sparepart_servis : "id_kebutuhan_sparepart"
    lokasi_penyimpanan ||..o{ pemakaian_sparepart_servis : "id_lokasi_asal"
    pengguna |o..o{ pemakaian_sparepart_servis : "id_teknisi"
    pengguna |o..o{ pembayaran_servis : "id_kasir"
    tagihan_servis ||..o| pembayaran_servis : "id_tagihan_servis"
    servis ||..o{ pemeriksaan_akhir_servis : "id_servis"
    pengguna |o..o{ pemeriksaan_akhir_servis : "id_teknisi"
    pengguna |o..o{ penyerahan_unit : "id_petugas"
    servis ||..o| penyerahan_unit : "id_servis"
    estimasi_servis |o..o{ riwayat_verifikasi_biaya_servis : "id_estimasi"
    pengguna |o..o{ riwayat_verifikasi_biaya_servis : "id_petugas"
    servis ||..o{ riwayat_verifikasi_biaya_servis : "id_servis"
    estimasi_servis |o..o{ tagihan_servis : "id_estimasi_disetujui"
    pengguna |o..o{ tagihan_servis : "id_petugas_konfirmasi"
    servis ||..o| tagihan_servis : "id_servis"
    rekomendasi_perbaikan |o..o{ tindakan_perbaikan : "id_rekomendasi"
    servis ||..o{ tindakan_perbaikan : "id_servis"
    pengguna |o..o{ tindakan_perbaikan : "id_teknisi"
```

## Infrastruktur dan tabel pendukung

[cache](02-kamus-data.md#cache) · [cache_locks](02-kamus-data.md#cache_locks) · [failed_jobs](02-kamus-data.md#failed_jobs) · [job_batches](02-kamus-data.md#job_batches) · [jobs](02-kamus-data.md#jobs) · [migrations](02-kamus-data.md#migrations) · [passkeys](02-kamus-data.md#passkeys) · [password_reset_tokens](02-kamus-data.md#password_reset_tokens) · [sessions](02-kamus-data.md#sessions) · [toko_and_stok_per_toko_tables](02-kamus-data.md#toko_and_stok_per_toko_tables) · [users](02-kamus-data.md#users)

```mermaid
erDiagram
    users ||..o{ passkeys : "user_id"
```
