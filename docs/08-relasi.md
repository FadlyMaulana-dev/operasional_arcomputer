# Nama hubungan dan kardinalitas

[Entitas dan atribut](07-entitas.md) · [Diagram fisik](01-erd.md) · [Kamus kolom](02-kamus-data.md)

Nama hubungan merupakan usulan label kata kerja untuk diagram. Bacalah dari induk ke anak. Kolom “Anak per induk” menunjukkan banyaknya baris anak untuk satu induk. “Induk per anak” menunjukkan apakah FK anak wajib (1) atau boleh kosong (0..1). Nilai 0..N berarti nol atau lebih. Kardinalitas berikut mengikuti batas MySQL, sementara aturan aplikasi dapat lebih ketat.

| Relasi langsung berdasarkan FK | 1 ke banyak | 1 ke maksimal satu | Jumlah |
|---|---:|---:|---:|
| Inti dengan inti | 63 | 3 | 66 |
| Melibatkan pendukung operasional | 33 | 2 | 35 |
| Teknis | 1 | 0 | 1 |
| Seluruh skema | 97 | 5 | 102 |

**Contoh membaca** — Satu pelanggan boleh melakukan banyak penjualan. Satu penjualan boleh tanpa pelanggan karena pembeli umum tidak wajib didaftarkan. Satu servis dapat menghasilkan paling banyak satu tagihan karena FK pada tagihan unik.

**Hubungan banyak ke banyak** — Pada diagram konseptual, penjualan mencakup banyak barang dan satu barang bisa dijual dalam banyak penjualan. Gambarkan melalui `detail_penjualan`. Pola lainnya adalah `pembelian` dan `barang` melalui `detail_pembelian`, serta `barang` dan `lokasi_penyimpanan` melalui `persediaan_lokasi`. Hubungan konseptual ini tidak menambah FK langsung.

Setiap hubungan dikelompokkan menurut modul tabel anak. Untuk diagram 34 entitas gunakan baris Inti. Untuk 39 entitas sertakan juga Pendukung. Dua FK antara tabel yang sama tetap diberi label terpisah, misalnya cabang asal dan tujuan.

## Master dan cabang

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `toko` | memiliki | `lokasi_penyimpanan` | 0..N | 1 | `id_cabang` → `id_toko` | Inti |
| `kategori` | mengelompokkan | `barang` | 0..N | 0..1 | `id_kategori` → `id_kategori` | Inti |

## Persediaan dan transfer

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `pengguna` | menetapkan | `batas_minimum_stok` | 0..N | 0..1 | `ditetapkan_oleh` → `id_pengguna` | Pendukung |
| `barang` | memiliki ambang pada | `batas_minimum_stok` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `toko` | berlaku sebagai cabang untuk | `batas_minimum_stok` | 0..N | 1 | `id_cabang` → `id_toko` | Inti |
| `barang` | memiliki saldo pada | `persediaan_lokasi` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `lokasi_penyimpanan` | menampung | `persediaan_lokasi` | 0..N | 1 | `id_lokasi` → `id_lokasi` | Inti |
| `barang` | mengalami | `mutasi_stok` | 0..N | 0..1 | `id_barang` → `id_barang` | Inti |
| `detail_penjualan` | memicu | `mutasi_stok` | 0..N | 0..1 | `id_detail_penjualan` → `id_detail_penjualan` | Inti |
| `koreksi_persediaan` | menghasilkan | `mutasi_stok` | 0..N | 0..1 | `id_koreksi` → `id_koreksi` | Inti |
| `lokasi_penyimpanan` | menjadi lokasi asal | `mutasi_stok` | 0..N | 0..1 | `id_lokasi_asal` → `id_lokasi` | Inti |
| `lokasi_penyimpanan` | menjadi lokasi tujuan | `mutasi_stok` | 0..N | 0..1 | `id_lokasi_tujuan` → `id_lokasi` | Inti |
| `pemakaian_sparepart_servis` | memicu | `mutasi_stok` | 0..N | 0..1 | `id_pemakaian_sparepart` → `id_pemakaian` | Inti |
| `penerimaan_barang` | menghasilkan | `mutasi_stok` | 0..N | 0..1 | `id_penerimaan` → `id_penerimaan` | Inti |
| `pengguna` | mencatat | `mutasi_stok` | 0..N | 0..1 | `id_pengguna` → `id_pengguna` | Pendukung |
| `transfer_barang` | menghasilkan | `mutasi_stok` | 0..N | 0..1 | `id_transfer` → `id_transfer` | Inti |
| `barang` | dipindahkan melalui | `transfer_barang` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `detail_pengajuan_kebutuhan` | dipenuhi melalui | `transfer_barang` | 0..N | 0..1 | `id_baris_pengajuan` → `id_baris_pengajuan` | Inti |
| `toko` | menjadi cabang asal | `transfer_barang` | 0..N | 0..1 | `id_cabang_asal` → `id_toko` | Inti |
| `toko` | menjadi cabang tujuan | `transfer_barang` | 0..N | 0..1 | `id_cabang_tujuan` → `id_toko` | Inti |
| `lokasi_penyimpanan` | menjadi rak asal | `transfer_barang` | 0..N | 0..1 | `id_lokasi_asal` → `id_lokasi` | Inti |
| `lokasi_penyimpanan` | menjadi rak tujuan | `transfer_barang` | 0..N | 0..1 | `id_lokasi_tujuan` → `id_lokasi` | Inti |
| `pengguna` | memutuskan selisih pada | `transfer_barang` | 0..N | 0..1 | `id_pemutus_selisih` → `id_pengguna` | Pendukung |
| `pengguna` | menerima | `transfer_barang` | 0..N | 0..1 | `id_petugas_penerima` → `id_pengguna` | Pendukung |
| `pengguna` | mengirim | `transfer_barang` | 0..N | 0..1 | `id_petugas_pengirim` → `id_pengguna` | Pendukung |
| `barang` | dihitung dalam | `stock_opname` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `lokasi_penyimpanan` | menjadi tempat | `stock_opname` | 0..N | 0..1 | `id_lokasi` → `id_lokasi` | Inti |
| `pengguna` | melakukan | `stock_opname` | 0..N | 0..1 | `id_petugas` → `id_pengguna` | Pendukung |
| `stock_opname` | menjadi dasar | `koreksi_persediaan` | 0..N | 1 | `id_opname` → `id_opname` | Inti |
| `pengguna` | memutuskan | `koreksi_persediaan` | 0..N | 0..1 | `id_pemutus` → `id_pengguna` | Pendukung |
| `pengguna` | mengajukan | `koreksi_persediaan` | 0..N | 0..1 | `id_pengaju` → `id_pengguna` | Pendukung |

## Pengadaan dan penerimaan

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `toko` | menjadi cabang pemohon | `pengajuan_kebutuhan` | 0..N | 0..1 | `id_cabang_pemohon` → `id_toko` | Inti |
| `pengguna` | mengajukan | `pengajuan_kebutuhan` | 0..N | 0..1 | `id_pengaju` → `id_pengguna` | Pendukung |
| `barang` | diminta dalam | `detail_pengajuan_kebutuhan` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `pengguna` | memutuskan | `detail_pengajuan_kebutuhan` | 0..N | 0..1 | `id_pemutus` → `id_pengguna` | Pendukung |
| `pengajuan_kebutuhan` | memuat | `detail_pengajuan_kebutuhan` | 0..N | 1 | `id_pengajuan` → `id_pengajuan` | Inti |
| `toko` | menjadi cabang penerima | `pembelian` | 0..N | 0..1 | `id_cabang_penerima` → `id_toko` | Inti |
| `pengguna` | mencatat | `pembelian` | 0..N | 0..1 | `id_pengguna` → `id_pengguna` | Pendukung |
| `pengguna` | menangani sebagai petugas | `pembelian` | 0..N | 0..1 | `id_petugas` → `id_pengguna` | Pendukung |
| `supplier` | memasok barang untuk | `pembelian` | 0..N | 0..1 | `id_supplier` → `id_supplier` | Inti |
| `barang` | dipesan dalam | `detail_pembelian` | 0..N | 0..1 | `id_barang` → `id_barang` | Inti |
| `detail_pengajuan_kebutuhan` | dipenuhi melalui | `detail_pembelian` | 0..N | 0..1 | `id_baris_pengajuan` → `id_baris_pengajuan` | Inti |
| `pembelian` | memuat | `detail_pembelian` | 0..N | 0..1 | `id_pembelian` → `id_pembelian` | Inti |
| `barang` | diterima melalui | `penerimaan_barang` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `detail_pembelian` | direalisasikan melalui | `penerimaan_barang` | 0..N | 0..1 | `id_detail_pembelian` → `id_detail_pembelian` | Inti |
| `pembelian` | memiliki riwayat | `penerimaan_barang` | 0..N | 1 | `id_pembelian` → `id_pembelian` | Inti |
| `pengguna` | mencatat | `penerimaan_barang` | 0..N | 0..1 | `id_petugas` → `id_pengguna` | Pendukung |

## Penjualan dan diskon

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `pengguna` | menetapkan | `ketentuan_diskon` | 0..N | 0..1 | `ditetapkan_oleh` → `id_pengguna` | Pendukung |
| `toko` | menjadi tempat | `penjualan` | 0..N | 0..1 | `id_cabang` → `id_toko` | Inti |
| `ketentuan_diskon` | diterapkan pada | `penjualan` | 0..N | 0..1 | `id_diskon` → `id_diskon` | Inti |
| `pengguna` | melayani sebagai kasir | `penjualan` | 0..N | 0..1 | `id_kasir` → `id_pengguna` | Pendukung |
| `pelanggan` | melakukan | `penjualan` | 0..N | 0..1 | `id_pelanggan` → `id_pelanggan` | Inti |
| `pengguna` | mencatat | `penjualan` | 0..N | 0..1 | `id_pengguna` → `id_pengguna` | Pendukung |
| `barang` | dijual dalam | `detail_penjualan` | 0..N | 0..1 | `id_barang` → `id_barang` | Inti |
| `lokasi_penyimpanan` | menjadi asal pengambilan untuk | `detail_penjualan` | 0..N | 0..1 | `id_lokasi_asal` → `id_lokasi` | Inti |
| `penjualan` | memuat | `detail_penjualan` | 0..N | 0..1 | `id_penjualan` → `id_penjualan` | Inti |

## Servis dan estimasi

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `pelanggan` | memiliki | `perangkat_pelanggan` | 0..N | 1 | `id_pelanggan` → `id_pelanggan` | Inti |
| `toko` | melayani | `servis` | 0..N | 0..1 | `id_cabang` → `id_toko` | Inti |
| `pelanggan` | mengajukan | `servis` | 0..N | 0..1 | `id_pelanggan` → `id_pelanggan` | Inti |
| `pengguna` | mencatat | `servis` | 0..N | 0..1 | `id_pengguna` → `id_pengguna` | Pendukung |
| `perangkat_pelanggan` | ditangani dalam | `servis` | 0..N | 0..1 | `id_perangkat` → `id_perangkat` | Inti |
| `pengguna` | menerima sebagai teknisi | `servis` | 0..N | 0..1 | `id_teknisi_penerima` → `id_pengguna` | Pendukung |
| `servis` | menjalani | `pemeriksaan_servis` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | melakukan | `pemeriksaan_servis` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `pemeriksaan_servis` | menghasilkan | `rekomendasi_perbaikan` | 0..N | 1 | `id_pemeriksaan` → `id_pemeriksaan` | Inti |
| `servis` | memiliki versi biaya dalam | `estimasi_servis` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | menyusun | `estimasi_servis` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `barang` | dicantumkan dalam | `detail_estimasi_servis` | 0..N | 0..1 | `id_barang` → `id_barang` | Inti |
| `estimasi_servis` | memuat | `detail_estimasi_servis` | 0..N | 1 | `id_estimasi` → `id_estimasi` | Inti |
| `rekomendasi_perbaikan` | menjadi dasar | `detail_estimasi_servis` | 0..N | 0..1 | `id_rekomendasi` → `id_rekomendasi` | Inti |

## Pengerjaan hingga penyerahan

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `barang` | dibutuhkan dalam | `kebutuhan_sparepart_servis` | 0..N | 1 | `id_barang` → `id_barang` | Inti |
| `detail_pengajuan_kebutuhan` | menjadi rujukan pengajuan untuk | `kebutuhan_sparepart_servis` | 0..N | 0..1 | `id_baris_pengajuan` → `id_baris_pengajuan` | Inti |
| `detail_estimasi_servis` | mendasari | `kebutuhan_sparepart_servis` | 0..N | 0..1 | `id_detail_estimasi` → `id_detail_estimasi` | Inti |
| `servis` | memerlukan | `kebutuhan_sparepart_servis` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | mencatat kebutuhan pada | `kebutuhan_sparepart_servis` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `transfer_barang` | memasok | `kebutuhan_sparepart_servis` | 0..N | 0..1 | `id_transfer` → `id_transfer` | Inti |
| `kebutuhan_sparepart_servis` | direalisasikan melalui | `pemakaian_sparepart_servis` | 0..N | 1 | `id_kebutuhan_sparepart` → `id_kebutuhan_sparepart` | Inti |
| `lokasi_penyimpanan` | menjadi asal | `pemakaian_sparepart_servis` | 0..N | 1 | `id_lokasi_asal` → `id_lokasi` | Inti |
| `pengguna` | mencatat | `pemakaian_sparepart_servis` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `rekomendasi_perbaikan` | ditindaklanjuti melalui | `tindakan_perbaikan` | 0..N | 0..1 | `id_rekomendasi` → `id_rekomendasi` | Inti |
| `servis` | mencakup | `tindakan_perbaikan` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | melakukan | `tindakan_perbaikan` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `servis` | menjalani | `pemeriksaan_akhir_servis` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | melakukan | `pemeriksaan_akhir_servis` | 0..N | 0..1 | `id_teknisi` → `id_pengguna` | Pendukung |
| `estimasi_servis` | menjadi acuan | `riwayat_verifikasi_biaya_servis` | 0..N | 0..1 | `id_estimasi` → `id_estimasi` | Inti |
| `pengguna` | mencatat | `riwayat_verifikasi_biaya_servis` | 0..N | 0..1 | `id_petugas` → `id_pengguna` | Pendukung |
| `servis` | memiliki | `riwayat_verifikasi_biaya_servis` | 0..N | 1 | `id_servis` → `id_servis` | Inti |
| `estimasi_servis` | menjadi dasar | `tagihan_servis` | 0..N | 0..1 | `id_estimasi_disetujui` → `id_estimasi` | Inti |
| `pengguna` | mengonfirmasi | `tagihan_servis` | 0..N | 0..1 | `id_petugas_konfirmasi` → `id_pengguna` | Pendukung |
| `servis` | menghasilkan | `tagihan_servis` | 0..1 | 1 | `id_servis` → `id_servis` | Inti |
| `pengguna` | menerima | `pembayaran_servis` | 0..N | 0..1 | `id_kasir` → `id_pengguna` | Pendukung |
| `tagihan_servis` | dilunasi melalui | `pembayaran_servis` | 0..1 | 1 | `id_tagihan_servis` → `id_tagihan_servis` | Inti |
| `pengguna` | menangani | `penyerahan_unit` | 0..N | 0..1 | `id_petugas` → `id_pengguna` | Pendukung |
| `servis` | diakhiri dengan | `penyerahan_unit` | 0..1 | 1 | `id_servis` → `id_servis` | Inti |

## Pendukung operasional

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `toko` | menjadi cabang kerja | `pengguna` | 0..N | 0..1 | `id_cabang` → `id_toko` | Pendukung |
| `barang` | memiliki rekap dalam | `stok_per_toko` | 0..N | 1 | `id_barang` → `id_barang` | Pendukung |
| `toko` | memiliki rekap dalam | `stok_per_toko` | 0..N | 1 | `id_toko` → `id_toko` | Pendukung |
| `transfer_barang` | direalisasikan melalui | `pengiriman_transfer` | 0..N | 1 | `id_transfer` → `id_transfer` | Pendukung |
| `penerimaan_barang` | didokumentasikan dengan | `surat_jalan` | 0..1 | 0..1 | `id_penerimaan` → `id_penerimaan` | Pendukung |
| `pengiriman_transfer` | didokumentasikan dengan | `surat_jalan` | 0..1 | 0..1 | `pengiriman_id` → `id` | Pendukung |
| `pengguna` | menerima | `notifikasi_operasional` | 0..N | 1 | `id_pengguna` → `id_pengguna` | Pendukung |

## Teknis dan lainnya

| Induk | Nama hubungan | Anak | Anak per induk | Induk per anak | FK anak → kunci induk | Lingkup |
|---|---|---|---|---|---|---|
| `users` | mendaftarkan | `passkeys` | 0..N | 1 | `user_id` → `id` | Teknis |
