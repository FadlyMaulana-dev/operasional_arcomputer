# Kamus data MySQL

Snapshot 17 Desember 2026 · 51 tabel · 522 kolom. [Diagram dan aturan baca](01-erd.md). PK menandai kolom kunci primer. Setiap kelompok dalam tanda kurung adalah satu kunci unik, termasuk PK. Urutan aksi FK adalah ON DELETE / ON UPDATE. NULL menunjukkan kelonggaran basis data, validasi formulir bisa lebih ketat.

## Master dan akses

### riwayat_keputusan_pemilik

| Atribut | Tipe | NULL | Keterangan |
|---|---|---|---|
| id | bigint unsigned | Tidak | PK otomatis |
| jenis | varchar(25) | Tidak | Pengajuan, pembelian, transfer, selisih atau opname |
| referensi | varchar(64) | Tidak | ID dokumen, berindeks tanpa FK |
| keputusan | varchar(25) | Tidak | Disetujui, sebagian, ditolak, revisi atau selesai |
| catatan | text | Ya | Alasan atau rincian alokasi |
| pelaku | varchar(100) | Ya | Nama pengguna saat memutuskan, tanpa FK |
| waktu | datetime | Ya | Waktu keputusan, berindeks |
| arsip | tinyint(1) | Tidak | 1 untuk data lama, nilai awal 0 |

### pengguna

Kunci unik termasuk PK — `(id_pengguna)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pengguna` | `varchar(25)` | Tidak | PK |  |  |
| `username` | `varchar(50)` | Tidak |  |  |  |
| `password` | `varchar(255)` | Tidak |  |  |  |
| `role` | `varchar(20)` | Tidak |  |  |  |
| `id_cabang` | `varchar(25)` | Ya |  | `toko.id_toko` | RESTRICT / NO ACTION |
| `remember_token` | `varchar(100)` | Ya |  |  |  |

### toko

Kunci unik termasuk PK — `(id_toko)`, `(kode_cabang)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_toko` | `varchar(25)` | Tidak | PK |  |  |
| `kode_cabang` | `varchar(30)` | Ya |  |  |  |
| `nama_toko` | `varchar(50)` | Tidak |  |  |  |
| `jenis_lokasi` | `varchar(30)` | Tidak |  |  |  |
| `is_pusat` | `tinyint(1)` | Tidak |  |  |  |
| `alamat` | `text` | Ya |  |  |  |
| `is_active` | `tinyint(1)` | Tidak |  |  |  |

### lokasi_penyimpanan

Kunci unik termasuk PK — `(id_cabang,kode_lokasi)`, `(id_lokasi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_lokasi` | `varchar(30)` | Tidak | PK |  |  |
| `id_cabang` | `varchar(25)` | Tidak |  | `toko.id_toko` | RESTRICT / CASCADE |
| `kode_lokasi` | `varchar(30)` | Tidak |  |  |  |
| `nama_lokasi` | `varchar(100)` | Tidak |  |  |  |
| `jenis_lokasi` | `varchar(40)` | Tidak |  |  |  |
| `area_rak` | `varchar(80)` | Ya |  |  |  |
| `is_active` | `tinyint(1)` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### barang

Kunci unik termasuk PK — `(id_barang)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_barang` | `varchar(25)` | Tidak | PK |  |  |
| `barcode` | `varchar(50)` | Ya |  |  |  |
| `id_kategori` | `varchar(25)` | Ya |  | `kategori.id_kategori` | SET NULL / NO ACTION |
| `nama_barang` | `varchar(100)` | Tidak |  |  |  |
| `is_active` | `tinyint(1)` | Tidak |  |  |  |
| `merek` | `varchar(50)` | Ya |  |  |  |
| `tipe` | `varchar(50)` | Ya |  |  |  |
| `satuan` | `varchar(30)` | Tidak |  |  |  |
| `spesifikasi` | `text` | Ya |  |  |  |
| `harga_beli` | `decimal(12,2)` | Ya |  |  |  |
| `harga_jual` | `decimal(12,2)` | Ya |  |  |  |
| `stok_gudang` | `int` | Ya |  |  |  |
| `stok_toko` | `int` | Ya |  |  |  |
| `total_stok` | `int` | Ya |  |  |  |
| `stok_minimum` | `int` | Tidak |  |  |  |

### kategori

Kunci unik termasuk PK — `(id_kategori)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_kategori` | `varchar(25)` | Tidak | PK |  |  |
| `nama_kategori` | `varchar(50)` | Tidak |  |  |  |
| `deskripsi` | `varchar(255)` | Ya |  |  |  |

### pelanggan

Kunci unik termasuk PK — `(id_pelanggan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pelanggan` | `varchar(25)` | Tidak | PK |  |  |
| `nama_pelanggan` | `varchar(100)` | Tidak |  |  |  |
| `no_hp` | `varchar(15)` | Ya |  |  |  |
| `email` | `varchar(100)` | Ya |  |  |  |
| `alamat` | `text` | Ya |  |  |  |

### supplier

Kunci unik termasuk PK — `(id_supplier)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_supplier` | `varchar(25)` | Tidak | PK |  |  |
| `nama_supplier` | `varchar(100)` | Tidak |  |  |  |
| `is_active` | `tinyint(1)` | Tidak |  |  |  |
| `alamat` | `text` | Ya |  |  |  |
| `no_hp` | `varchar(15)` | Ya |  |  |  |
| `email` | `varchar(254)` | Ya |  |  |  |

### perangkat_pelanggan

Kunci unik termasuk PK — `(id_perangkat)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_perangkat` | `varchar(30)` | Tidak | PK |  |  |
| `id_pelanggan` | `varchar(25)` | Tidak |  | `pelanggan.id_pelanggan` | RESTRICT / CASCADE |
| `jenis_perangkat` | `varchar(60)` | Tidak |  |  |  |
| `merek` | `varchar(60)` | Ya |  |  |  |
| `tipe` | `varchar(80)` | Ya |  |  |  |
| `nomor_seri` | `varchar(80)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Persediaan

### persediaan_lokasi

Kunci unik termasuk PK — `(id_barang,id_lokasi)`, `(id_persediaan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_persediaan` | `varchar(30)` | Tidak | PK |  |  |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `id_lokasi` | `varchar(30)` | Tidak |  | `lokasi_penyimpanan.id_lokasi` | RESTRICT / CASCADE |
| `jumlah_stok` | `int` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### stok_per_toko

Kunci unik termasuk PK — `(id_barang,id_toko)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_barang` | `varchar(25)` | Tidak | PK | `barang.id_barang` | CASCADE / CASCADE |
| `id_toko` | `varchar(25)` | Tidak | PK | `toko.id_toko` | CASCADE / CASCADE |
| `jumlah` | `int` | Tidak |  |  |  |

### batas_minimum_stok

Kunci unik termasuk PK — `(id_barang,id_cabang)`, `(id_batas_minimum)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_batas_minimum` | `varchar(30)` | Tidak | PK |  |  |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | CASCADE / CASCADE |
| `id_cabang` | `varchar(25)` | Tidak |  | `toko.id_toko` | CASCADE / CASCADE |
| `jumlah_minimum` | `int` | Tidak |  |  |  |
| `ditetapkan_oleh` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_penetapan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### stock_opname

Kunci unik termasuk PK — `(id_opname)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_opname` | `varchar(30)` | Tidak | PK |  |  |
| `nomor_opname` | `varchar(40)` | Ya |  |  |  |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `lokasi` | `varchar(50)` | Tidak |  |  |  |
| `id_lokasi` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `periode` | `varchar(30)` | Ya |  |  |  |
| `stok_sistem` | `int` | Tidak |  |  |  |
| `stok_fisik` | `int` | Tidak |  |  |  |
| `selisih` | `int` | Tidak |  |  |  |
| `hasil_penelusuran` | `text` | Ya |  |  |  |
| `alasan` | `text` | Ya |  |  |  |
| `status` | `varchar(30)` | Tidak |  |  |  |
| `dikonfirmasi_oleh` | `varchar(50)` | Ya |  |  |  |
| `id_petugas` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_opname` | `datetime` | Tidak |  |  |  |
| `waktu_hitung` | `datetime` | Ya |  |  |  |
| `tanggal_konfirmasi` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### koreksi_persediaan

Kunci unik termasuk PK — `(id_koreksi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_koreksi` | `varchar(30)` | Tidak | PK |  |  |
| `id_opname` | `varchar(30)` | Tidak |  | `stock_opname.id_opname` | RESTRICT / CASCADE |
| `jumlah_koreksi` | `int` | Tidak |  |  |  |
| `alasan` | `text` | Ya |  |  |  |
| `status` | `varchar(30)` | Tidak |  |  |  |
| `catatan_keputusan` | `text` | Ya |  |  |  |
| `id_pengaju` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `id_pemutus` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_pengajuan` | `datetime` | Ya |  |  |  |
| `waktu_keputusan` | `datetime` | Ya |  |  |  |
| `waktu_penerapan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### mutasi_stok

Kunci unik termasuk PK — `(id_mutasi)`, `(kunci_idempotensi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_mutasi` | `varchar(25)` | Tidak | PK |  |  |
| `rujukan_transaksi` | `varchar(50)` | Ya |  |  |  |
| `id_penerimaan` | `varchar(30)` | Ya |  | `penerimaan_barang.id_penerimaan` | SET NULL / CASCADE |
| `id_transfer` | `varchar(30)` | Ya |  | `transfer_barang.id_transfer` | SET NULL / CASCADE |
| `id_detail_penjualan` | `varchar(25)` | Ya |  | `detail_penjualan.id_detail_penjualan` | SET NULL / CASCADE |
| `id_pemakaian_sparepart` | `varchar(30)` | Ya |  | `pemakaian_sparepart_servis.id_pemakaian` | SET NULL / CASCADE |
| `id_koreksi` | `varchar(30)` | Ya |  | `koreksi_persediaan.id_koreksi` | SET NULL / CASCADE |
| `kunci_idempotensi` | `varchar(100)` | Ya |  |  |  |
| `id_barang` | `varchar(25)` | Ya |  | `barang.id_barang` | CASCADE / NO ACTION |
| `tanggal_mutasi` | `date` | Tidak |  |  |  |
| `waktu_mutasi` | `datetime` | Ya |  |  |  |
| `jenis_mutasi` | `varchar(30)` | Tidak |  |  |  |
| `jumlah` | `int` | Tidak |  |  |  |
| `stok_sebelum` | `int` | Tidak |  |  |  |
| `stok_sesudah` | `int` | Tidak |  |  |  |
| `lokasi_asal` | `varchar(50)` | Ya |  |  |  |
| `id_lokasi_asal` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `lokasi_tujuan` | `varchar(50)` | Ya |  |  |  |
| `id_lokasi_tujuan` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `lokasi` | `varchar(50)` | Ya |  |  |  |
| `keterangan` | `varchar(255)` | Ya |  |  |  |
| `id_pengguna` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Transfer dan dokumen

### transfer_barang

Kunci unik termasuk PK — `(id_transfer)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_transfer` | `varchar(30)` | Tidak | PK |  |  |
| `nomor_transfer` | `varchar(40)` | Ya |  |  |  |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `id_baris_pengajuan` | `varchar(30)` | Ya |  | `detail_pengajuan_kebutuhan.id_baris_pengajuan` | SET NULL / CASCADE |
| `id_cabang_asal` | `varchar(25)` | Ya |  | `toko.id_toko` | RESTRICT / CASCADE |
| `id_cabang_tujuan` | `varchar(25)` | Ya |  | `toko.id_toko` | RESTRICT / CASCADE |
| `lokasi_asal` | `varchar(50)` | Tidak |  |  |  |
| `id_lokasi_asal` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `lokasi_tujuan` | `varchar(50)` | Tidak |  |  |  |
| `id_lokasi_tujuan` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `alasan` | `text` | Ya |  |  |  |
| `jumlah_minta` | `int` | Tidak |  |  |  |
| `jumlah_disetujui` | `int` | Tidak |  |  |  |
| `jumlah_kirim` | `int` | Tidak |  |  |  |
| `jumlah_terima` | `int` | Tidak |  |  |  |
| `jumlah_terima_layak` | `int` | Tidak |  |  |  |
| `jumlah_rusak` | `int` | Tidak |  |  |  |
| `jumlah_kurang` | `int` | Tidak |  |  |  |
| `selisih` | `int` | Tidak |  |  |  |
| `status_selisih` | `varchar(30)` | Tidak |  |  |  |
| `catatan_keputusan` | `text` | Ya |  |  |  |
| `penyelesaian_selisih` | `text` | Ya |  |  |  |
| `diselesaikan_oleh` | `varchar(50)` | Ya |  |  |  |
| `id_pemutus_selisih` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_selesai_selisih` | `datetime` | Ya |  |  |  |
| `status` | `varchar(30)` | Tidak |  |  |  |
| `catatan` | `text` | Ya |  |  |  |
| `id_pengguna` | `varchar(25)` | Ya |  |  |  |
| `id_petugas_pengirim` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `id_petugas_penerima` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_kirim` | `date` | Ya |  |  |  |
| `tanggal_terima` | `date` | Ya |  |  |  |
| `waktu_permintaan` | `datetime` | Ya |  |  |  |
| `waktu_kirim` | `datetime` | Ya |  |  |  |
| `waktu_terima` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pengiriman_transfer

Kunci unik termasuk PK — `(id)`, `(id_mutasi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `id_transfer` | `varchar(30)` | Tidak |  | `transfer_barang.id_transfer` | NO ACTION / NO ACTION |
| `id_mutasi` | `varchar(255)` | Ya |  |  |  |
| `nomor_transfer` | `varchar(255)` | Tidak |  |  |  |
| `asal` | `varchar(255)` | Tidak |  |  |  |
| `tujuan` | `varchar(255)` | Tidak |  |  |  |
| `tanggal_kirim` | `date` | Ya |  |  |  |
| `kurir` | `varchar(255)` | Ya |  |  |  |
| `barang` | `varchar(255)` | Tidak |  |  |  |
| `satuan` | `varchar(255)` | Tidak |  |  |  |
| `jumlah` | `int unsigned` | Tidak |  |  |  |

### surat_jalan

Kunci unik termasuk PK — `(id)`, `(id_penerimaan)`, `(pengiriman_id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `pengiriman_id` | `bigint unsigned` | Ya |  | `pengiriman_transfer.id` | NO ACTION / NO ACTION |
| `id_penerimaan` | `varchar(30)` | Ya |  | `penerimaan_barang.id_penerimaan` | NO ACTION / NO ACTION |
| `nomor` | `varchar(255)` | Tidak |  |  |  |
| `path` | `varchar(255)` | Ya |  |  |  |
| `nama_file` | `varchar(255)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |
| `deleted_at` | `timestamp` | Ya |  |  |  |

### notifikasi_operasional

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `id_pengguna` | `varchar(25)` | Tidak |  | `pengguna.id_pengguna` | CASCADE / NO ACTION |
| `modul` | `varchar(50)` | Tidak |  |  |  |
| `pelaku` | `varchar(100)` | Tidak |  |  |  |
| `pesan` | `text` | Tidak |  |  |  |
| `created_at` | `timestamp` | Tidak |  |  |  |
| `dibaca_at` | `timestamp` | Ya |  |  |  |

## Pengadaan

### pengajuan_kebutuhan

Kunci unik termasuk PK — `(id_pengajuan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pengajuan` | `varchar(30)` | Tidak | PK |  |  |
| `nomor_pengajuan` | `varchar(40)` | Ya |  |  |  |
| `versi_pengajuan` | `int` | Tidak |  |  |  |
| `id_barang` | `varchar(25)` | Tidak |  |  |  |
| `jumlah` | `int` | Tidak |  |  |  |
| `jumlah_transfer` | `int` | Tidak |  |  |  |
| `jumlah_pembelian` | `int` | Tidak |  |  |  |
| `lokasi_pemohon` | `varchar(50)` | Tidak |  |  |  |
| `id_cabang_pemohon` | `varchar(25)` | Ya |  | `toko.id_toko` | SET NULL / CASCADE |
| `alasan` | `text` | Ya |  |  |  |
| `id_pengguna` | `varchar(25)` | Ya |  |  |  |
| `id_pengaju` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_pengajuan` | `date` | Tidak |  |  |  |
| `waktu_pengajuan` | `datetime` | Ya |  |  |  |
| `status` | `varchar(30)` | Tidak |  |  |  |
| `hasil_pemeriksaan` | `text` | Ya |  |  |  |
| `tindakan_arah` | `varchar(30)` | Ya |  |  |  |
| `id_transfer` | `varchar(30)` | Ya |  |  |  |
| `id_pembelian` | `varchar(30)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### detail_pengajuan_kebutuhan

Kunci unik termasuk PK — `(id_baris_pengajuan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_baris_pengajuan` | `varchar(30)` | Tidak | PK |  |  |
| `id_pengajuan` | `varchar(30)` | Tidak |  | `pengajuan_kebutuhan.id_pengajuan` | CASCADE / CASCADE |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `jumlah_diminta` | `int` | Tidak |  |  |  |
| `alasan` | `text` | Ya |  |  |  |
| `jumlah_disetujui` | `int` | Tidak |  |  |  |
| `jumlah_untuk_pembelian` | `int` | Tidak |  |  |  |
| `jumlah_untuk_transfer` | `int` | Tidak |  |  |  |
| `status_keputusan` | `varchar(30)` | Tidak |  |  |  |
| `catatan_keputusan` | `text` | Ya |  |  |  |
| `id_pemutus` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_keputusan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pembelian

Kunci unik termasuk PK — `(id_pembelian)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pembelian` | `varchar(25)` | Tidak | PK |  |  |
| `nomor_pesanan` | `varchar(30)` | Ya |  |  |  |
| `id_supplier` | `varchar(25)` | Ya |  | `supplier.id_supplier` | SET NULL / NO ACTION |
| `id_cabang_penerima` | `varchar(25)` | Ya |  | `toko.id_toko` | SET NULL / CASCADE |
| `id_pengguna` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / NO ACTION |
| `id_petugas` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_pembelian` | `date` | Tidak |  |  |  |
| `total_pembelian` | `decimal(12,2)` | Ya |  |  |  |
| `status` | `varchar(30)` | Tidak |  |  |  |
| `status_pesanan` | `varchar(30)` | Ya |  |  |  |
| `catatan` | `text` | Ya |  |  |  |

### detail_pembelian

Kunci unik termasuk PK — `(id_detail_pembelian)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_detail_pembelian` | `varchar(25)` | Tidak | PK |  |  |
| `id_pembelian` | `varchar(25)` | Ya |  | `pembelian.id_pembelian` | CASCADE / NO ACTION |
| `id_barang` | `varchar(25)` | Ya |  | `barang.id_barang` | SET NULL / NO ACTION |
| `id_baris_pengajuan` | `varchar(30)` | Ya |  | `detail_pengajuan_kebutuhan.id_baris_pengajuan` | SET NULL / CASCADE |
| `jumlah` | `int` | Tidak |  |  |  |
| `harga_beli` | `decimal(12,2)` | Tidak |  |  |  |
| `subtotal` | `decimal(12,2)` | Tidak |  |  |  |

### penerimaan_barang

Kunci unik termasuk PK — `(id_penerimaan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_penerimaan` | `varchar(30)` | Tidak | PK |  |  |
| `id_detail_pembelian` | `varchar(25)` | Ya |  | `detail_pembelian.id_detail_pembelian` | RESTRICT / CASCADE |
| `id_pembelian` | `varchar(25)` | Tidak |  | `pembelian.id_pembelian` | RESTRICT / CASCADE |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `jumlah_dipesan` | `int` | Tidak |  |  |  |
| `jumlah_diterima` | `int` | Tidak |  |  |  |
| `jumlah_layak` | `int` | Tidak |  |  |  |
| `jumlah_ditolak` | `int` | Tidak |  |  |  |
| `kondisi_barang` | `varchar(50)` | Tidak |  |  |  |
| `lokasi_penerimaan` | `varchar(50)` | Tidak |  |  |  |
| `catatan` | `text` | Ya |  |  |  |
| `catatan_pemeriksaan` | `text` | Ya |  |  |  |
| `diterima_oleh` | `varchar(50)` | Ya |  |  |  |
| `id_petugas` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_terima` | `date` | Tidak |  |  |  |
| `waktu_terima` | `datetime` | Ya |  |  |  |
| `waktu_konfirmasi` | `datetime` | Ya |  |  |  |
| `status_penerimaan` | `varchar(30)` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Penjualan

### penjualan

Kunci unik termasuk PK — `(id_penjualan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_penjualan` | `varchar(25)` | Tidak | PK |  |  |
| `nomor_transaksi` | `varchar(40)` | Ya |  |  |  |
| `id_cabang` | `varchar(25)` | Ya |  | `toko.id_toko` | RESTRICT / CASCADE |
| `id_pelanggan` | `varchar(25)` | Ya |  | `pelanggan.id_pelanggan` | SET NULL / NO ACTION |
| `id_pengguna` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / NO ACTION |
| `id_kasir` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `id_diskon` | `varchar(30)` | Ya |  | `ketentuan_diskon.id_diskon` | SET NULL / CASCADE |
| `tanggal_penjualan` | `date` | Tidak |  |  |  |
| `total_sebelum_diskon` | `decimal(12,2)` | Tidak |  |  |  |
| `nominal_diskon` | `decimal(12,2)` | Tidak |  |  |  |
| `metode_pembayaran` | `varchar(30)` | Ya |  |  |  |
| `jumlah_diterima` | `decimal(12,2)` | Tidak |  |  |  |
| `kembalian` | `decimal(12,2)` | Tidak |  |  |  |
| `status_pembayaran` | `varchar(30)` | Tidak |  |  |  |
| `status_transaksi` | `varchar(30)` | Tidak |  |  |  |
| `total_bayar` | `decimal(12,2)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### detail_penjualan

Kunci unik termasuk PK — `(id_detail_penjualan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_detail_penjualan` | `varchar(25)` | Tidak | PK |  |  |
| `id_penjualan` | `varchar(25)` | Ya |  | `penjualan.id_penjualan` | CASCADE / NO ACTION |
| `id_barang` | `varchar(25)` | Ya |  | `barang.id_barang` | SET NULL / NO ACTION |
| `id_lokasi_asal` | `varchar(30)` | Ya |  | `lokasi_penyimpanan.id_lokasi` | SET NULL / CASCADE |
| `jumlah` | `int` | Tidak |  |  |  |
| `harga` | `decimal(12,2)` | Tidak |  |  |  |
| `subtotal` | `decimal(12,2)` | Tidak |  |  |  |

### ketentuan_diskon

Kunci unik termasuk PK — `(id_diskon)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_diskon` | `varchar(30)` | Tidak | PK |  |  |
| `nama_diskon` | `varchar(100)` | Tidak |  |  |  |
| `jenis_diskon` | `varchar(20)` | Tidak |  |  |  |
| `nilai_diskon` | `decimal(12,2)` | Tidak |  |  |  |
| `is_active` | `tinyint(1)` | Tidak |  |  |  |
| `ditetapkan_oleh` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_penetapan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Servis dan estimasi

### servis

Kunci unik termasuk PK — `(id_servis)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_servis` | `varchar(25)` | Tidak | PK |  |  |
| `nomor_servis` | `varchar(40)` | Ya |  |  |  |
| `id_pelanggan` | `varchar(25)` | Ya |  | `pelanggan.id_pelanggan` | SET NULL / NO ACTION |
| `id_perangkat` | `varchar(30)` | Ya |  | `perangkat_pelanggan.id_perangkat` | RESTRICT / CASCADE |
| `id_cabang` | `varchar(25)` | Ya |  | `toko.id_toko` | RESTRICT / CASCADE |
| `id_pengguna` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / NO ACTION |
| `id_teknisi_penerima` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `tanggal_servis` | `date` | Tidak |  |  |  |
| `waktu_pendaftaran` | `datetime` | Ya |  |  |  |
| `keluhan` | `text` | Ya |  |  |  |
| `diagnosis` | `text` | Ya |  |  |  |
| `tindakan` | `text` | Ya |  |  |  |
| `status_servis` | `varchar(30)` | Ya |  |  |  |
| `biaya_jasa` | `decimal(12,2)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pemeriksaan_servis

Kunci unik termasuk PK — `(id_pemeriksaan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pemeriksaan` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `jenis_pemeriksaan` | `varchar(50)` | Tidak |  |  |  |
| `komponen` | `varchar(120)` | Ya |  |  |  |
| `kondisi_awal` | `text` | Ya |  |  |  |
| `kelengkapan` | `text` | Ya |  |  |  |
| `hasil_pemeriksaan` | `text` | Ya |  |  |  |
| `diagnosis` | `text` | Ya |  |  |  |
| `rujukan_foto` | `varchar(255)` | Ya |  |  |  |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_pemeriksaan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### rekomendasi_perbaikan

Kunci unik termasuk PK — `(id_rekomendasi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_rekomendasi` | `varchar(30)` | Tidak | PK |  |  |
| `id_pemeriksaan` | `varchar(30)` | Tidak |  | `pemeriksaan_servis.id_pemeriksaan` | CASCADE / CASCADE |
| `uraian_rekomendasi` | `text` | Tidak |  |  |  |
| `pilihan_pelanggan` | `varchar(30)` | Tidak |  |  |  |
| `waktu_pilihan` | `datetime` | Ya |  |  |  |
| `catatan` | `text` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### estimasi_servis

Kunci unik termasuk PK — `(id_estimasi)`, `(id_servis,nomor_versi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_estimasi` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `nomor_versi` | `int` | Tidak |  |  |  |
| `estimasi_waktu` | `varchar(80)` | Ya |  |  |  |
| `total_estimasi` | `decimal(12,2)` | Tidak |  |  |  |
| `status_estimasi` | `varchar(30)` | Tidak |  |  |  |
| `keputusan_pelanggan` | `varchar(30)` | Tidak |  |  |  |
| `waktu_keputusan` | `datetime` | Ya |  |  |  |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### detail_estimasi_servis

Kunci unik termasuk PK — `(id_detail_estimasi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_detail_estimasi` | `varchar(30)` | Tidak | PK |  |  |
| `id_estimasi` | `varchar(30)` | Tidak |  | `estimasi_servis.id_estimasi` | CASCADE / CASCADE |
| `id_rekomendasi` | `varchar(30)` | Ya |  | `rekomendasi_perbaikan.id_rekomendasi` | SET NULL / CASCADE |
| `id_barang` | `varchar(25)` | Ya |  | `barang.id_barang` | RESTRICT / CASCADE |
| `jenis_biaya` | `varchar(30)` | Tidak |  |  |  |
| `uraian` | `varchar(255)` | Tidak |  |  |  |
| `jumlah` | `int` | Tidak |  |  |  |
| `harga_satuan` | `decimal(12,2)` | Tidak |  |  |  |
| `subtotal` | `decimal(12,2)` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Pengerjaan dan pembayaran

### kebutuhan_sparepart_servis

Kunci unik termasuk PK — `(id_kebutuhan_sparepart)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_kebutuhan_sparepart` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `id_barang` | `varchar(25)` | Tidak |  | `barang.id_barang` | RESTRICT / CASCADE |
| `id_detail_estimasi` | `varchar(30)` | Ya |  | `detail_estimasi_servis.id_detail_estimasi` | SET NULL / CASCADE |
| `jumlah_dibutuhkan` | `int` | Tidak |  |  |  |
| `jumlah_disetujui` | `int` | Tidak |  |  |  |
| `status_pemenuhan` | `varchar(30)` | Tidak |  |  |  |
| `id_transfer` | `varchar(30)` | Ya |  | `transfer_barang.id_transfer` | SET NULL / CASCADE |
| `id_baris_pengajuan` | `varchar(30)` | Ya |  | `detail_pengajuan_kebutuhan.id_baris_pengajuan` | SET NULL / CASCADE |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_pencatatan` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pemakaian_sparepart_servis

Kunci unik termasuk PK — `(id_pemakaian)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pemakaian` | `varchar(30)` | Tidak | PK |  |  |
| `id_kebutuhan_sparepart` | `varchar(30)` | Tidak |  | `kebutuhan_sparepart_servis.id_kebutuhan_sparepart` | CASCADE / CASCADE |
| `id_lokasi_asal` | `varchar(30)` | Tidak |  | `lokasi_penyimpanan.id_lokasi` | RESTRICT / CASCADE |
| `jumlah_dipakai` | `int` | Tidak |  |  |  |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_konfirmasi` | `datetime` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### tindakan_perbaikan

Kunci unik termasuk PK — `(id_tindakan)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_tindakan` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `id_rekomendasi` | `varchar(30)` | Ya |  | `rekomendasi_perbaikan.id_rekomendasi` | SET NULL / CASCADE |
| `jenis_tindakan` | `varchar(60)` | Tidak |  |  |  |
| `uraian_tindakan` | `text` | Tidak |  |  |  |
| `kendala` | `text` | Ya |  |  |  |
| `hasil_tindakan` | `text` | Ya |  |  |  |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_pencatatan` | `datetime` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pemeriksaan_akhir_servis

Kunci unik termasuk PK — `(id_pemeriksaan_akhir)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pemeriksaan_akhir` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `hasil_pengujian` | `text` | Tidak |  |  |  |
| `status_kelulusan` | `varchar(30)` | Tidak |  |  |  |
| `catatan` | `text` | Ya |  |  |  |
| `id_teknisi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_pemeriksaan` | `datetime` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### riwayat_verifikasi_biaya_servis

Kunci unik termasuk PK — `(id_verifikasi)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_verifikasi` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | CASCADE / CASCADE |
| `id_estimasi` | `varchar(30)` | Ya |  | `estimasi_servis.id_estimasi` | SET NULL / CASCADE |
| `jenis_peristiwa` | `varchar(40)` | Tidak |  |  |  |
| `catatan_koreksi` | `text` | Ya |  |  |  |
| `biaya_akhir` | `decimal(12,2)` | Ya |  |  |  |
| `id_petugas` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_peristiwa` | `datetime` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### tagihan_servis

Kunci unik termasuk PK — `(id_servis)`, `(id_tagihan_servis)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_tagihan_servis` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | RESTRICT / CASCADE |
| `id_estimasi_disetujui` | `varchar(30)` | Ya |  | `estimasi_servis.id_estimasi` | SET NULL / CASCADE |
| `biaya_jasa` | `decimal(12,2)` | Tidak |  |  |  |
| `biaya_sparepart` | `decimal(12,2)` | Tidak |  |  |  |
| `total_tagihan` | `decimal(12,2)` | Tidak |  |  |  |
| `status_tagihan` | `varchar(30)` | Tidak |  |  |  |
| `id_petugas_konfirmasi` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_konfirmasi_biaya` | `datetime` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### pembayaran_servis

Kunci unik termasuk PK — `(id_pembayaran_servis)`, `(id_tagihan_servis)`, `(nomor_bukti)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_pembayaran_servis` | `varchar(30)` | Tidak | PK |  |  |
| `id_tagihan_servis` | `varchar(30)` | Tidak |  | `tagihan_servis.id_tagihan_servis` | RESTRICT / CASCADE |
| `nomor_bukti` | `varchar(40)` | Tidak |  |  |  |
| `metode_pembayaran` | `varchar(30)` | Tidak |  |  |  |
| `nominal_pembayaran` | `decimal(12,2)` | Tidak |  |  |  |
| `jumlah_diterima` | `decimal(12,2)` | Tidak |  |  |  |
| `kembalian` | `decimal(12,2)` | Tidak |  |  |  |
| `status_pembayaran` | `varchar(30)` | Tidak |  |  |  |
| `id_kasir` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `waktu_bayar` | `datetime` | Tidak |  |  |  |
| `rujukan_bukti` | `varchar(255)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### penyerahan_unit

Kunci unik termasuk PK — `(id_penyerahan)`, `(id_servis)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id_penyerahan` | `varchar(30)` | Tidak | PK |  |  |
| `id_servis` | `varchar(25)` | Tidak |  | `servis.id_servis` | RESTRICT / CASCADE |
| `id_petugas` | `varchar(25)` | Ya |  | `pengguna.id_pengguna` | SET NULL / CASCADE |
| `nama_penerima` | `varchar(100)` | Tidak |  |  |  |
| `waktu_penyerahan` | `datetime` | Tidak |  |  |  |
| `kelengkapan_dikembalikan` | `text` | Ya |  |  |  |
| `catatan_penyerahan` | `text` | Ya |  |  |  |
| `cakupan_garansi` | `varchar(120)` | Ya |  |  |  |
| `durasi_garansi` | `varchar(50)` | Ya |  |  |  |
| `tanggal_akhir_garansi` | `date` | Ya |  |  |  |
| `ketentuan_garansi` | `text` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

## Infrastruktur dan tabel pendukung

### cache

Kunci unik termasuk PK — `(key)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `key` | `varchar(255)` | Tidak | PK |  |  |
| `value` | `mediumtext` | Tidak |  |  |  |
| `expiration` | `bigint` | Tidak |  |  |  |

### cache_locks

Kunci unik termasuk PK — `(key)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `key` | `varchar(255)` | Tidak | PK |  |  |
| `owner` | `varchar(255)` | Tidak |  |  |  |
| `expiration` | `bigint` | Tidak |  |  |  |

### failed_jobs

Kunci unik termasuk PK — `(id)`, `(uuid)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `uuid` | `varchar(255)` | Tidak |  |  |  |
| `connection` | `varchar(255)` | Tidak |  |  |  |
| `queue` | `varchar(255)` | Tidak |  |  |  |
| `payload` | `longtext` | Tidak |  |  |  |
| `exception` | `longtext` | Tidak |  |  |  |
| `failed_at` | `timestamp` | Tidak |  |  |  |

### job_batches

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `varchar(255)` | Tidak | PK |  |  |
| `name` | `varchar(255)` | Tidak |  |  |  |
| `total_jobs` | `int` | Tidak |  |  |  |
| `pending_jobs` | `int` | Tidak |  |  |  |
| `failed_jobs` | `int` | Tidak |  |  |  |
| `failed_job_ids` | `longtext` | Tidak |  |  |  |
| `options` | `mediumtext` | Ya |  |  |  |
| `cancelled_at` | `int` | Ya |  |  |  |
| `created_at` | `int` | Tidak |  |  |  |
| `finished_at` | `int` | Ya |  |  |  |

### jobs

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `queue` | `varchar(255)` | Tidak |  |  |  |
| `payload` | `longtext` | Tidak |  |  |  |
| `attempts` | `smallint unsigned` | Tidak |  |  |  |
| `reserved_at` | `int unsigned` | Ya |  |  |  |
| `available_at` | `int unsigned` | Tidak |  |  |  |
| `created_at` | `int unsigned` | Tidak |  |  |  |

### migrations

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `int unsigned` | Tidak | PK |  |  |
| `migration` | `varchar(255)` | Tidak |  |  |  |
| `batch` | `int` | Tidak |  |  |  |

### passkeys

Kunci unik termasuk PK — `(credential_id)`, `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `user_id` | `bigint unsigned` | Tidak |  | `users.id` | CASCADE / NO ACTION |
| `name` | `varchar(255)` | Tidak |  |  |  |
| `credential_id` | `varchar(255)` | Tidak |  |  |  |
| `credential` | `json` | Tidak |  |  |  |
| `last_used_at` | `timestamp` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### password_reset_tokens

Kunci unik termasuk PK — `(email)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `email` | `varchar(255)` | Tidak | PK |  |  |
| `token` | `varchar(255)` | Tidak |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |

### sessions

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `varchar(255)` | Tidak | PK |  |  |
| `user_id` | `bigint unsigned` | Ya |  |  |  |
| `ip_address` | `varchar(45)` | Ya |  |  |  |
| `user_agent` | `text` | Ya |  |  |  |
| `payload` | `longtext` | Tidak |  |  |  |
| `last_activity` | `int` | Tidak |  |  |  |

### toko_and_stok_per_toko_tables

Kunci unik termasuk PK — `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |

### users

Kunci unik termasuk PK — `(email)`, `(id)`

| Atribut | Tipe | NULL | PK | Referensi | Hapus / Ubah |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | Tidak | PK |  |  |
| `name` | `varchar(255)` | Tidak |  |  |  |
| `email` | `varchar(255)` | Tidak |  |  |  |
| `email_verified_at` | `timestamp` | Ya |  |  |  |
| `password` | `varchar(255)` | Tidak |  |  |  |
| `two_factor_secret` | `text` | Ya |  |  |  |
| `two_factor_recovery_codes` | `text` | Ya |  |  |  |
| `two_factor_confirmed_at` | `timestamp` | Ya |  |  |  |
| `remember_token` | `varchar(100)` | Ya |  |  |  |
| `created_at` | `timestamp` | Ya |  |  |  |
| `updated_at` | `timestamp` | Ya |  |  |  |
