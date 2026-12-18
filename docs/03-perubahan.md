# Perubahan terhadap versi df8aa01

Pemeriksaan 15 Desember 2026. Acuan perbandingan adalah migrasi di Git dan skema MySQL lokal. [ERD](01-erd.md) · [Kamus supplier](02-kamus-data.md#supplier)

## Riwayat keputusan Pemilik, 17 Desember 2026

[Migrasi](../database/migrations/2026_12_17_000001_riwayat_keputusan_pemilik.php) menambahkan [delapan atribut](02-kamus-data.md#riwayat_keputusan_pemilik) tanpa mengubah transaksi lama. Hasil MySQL lokal mencakup 51 tabel, 522 kolom dan 102 FK. Data historis diambil dari keputusan terstruktur dan penanda pada catatan lama. Arsip dari teks bebas tidak menjamin kelengkapan. PO terbit tanpa penanda persetujuan tidak dianggap keputusan pemilik. Rollback menghapus tabel beserta riwayat yang baru dicatat.

## Perubahan fisik

| Entitas | Atribut | Tipe | NULL | Kunci | Tujuan |
|---|---|---|---|---|---|
| Supplier (`supplier`) | `email` | VARCHAR(254) | Ya | Tanpa UNIQUE atau FK | Alamat kontak opsional |

Satu migrasi baru [add_email_to_supplier](../database/migrations/2026_12_14_000003_add_email_to_supplier.php). Data lama boleh tetap NULL. [SupplierRequest](../app/Http/Requests/SupplierRequest.php) memeriksa format dan panjang jika diisi. Rollback menghapus kolom beserta alamat yang tersimpan. Salin data sebelum rollback. Tidak ada migrasi baru untuk entitas atau FK lain pada perbandingan ini.

## Penyesuaian tanpa kolom baru

| Area | Perubahan | Data yang digunakan |
|---|---|---|
| Barang | Pembuatan, cetak dan pemindaian barcode | `barang.barcode` |
| Pelanggan | Pemeriksaan duplikat, masukan nomor HP dan riwayat keluhan | `pelanggan.no_hp`, `pelanggan.email`, `servis.keluhan` |
| Stok | Perbandingan cabang, pemisahan laporan stok dan nilai aset | `persediaan_lokasi`, `lokasi_penyimpanan`, `barang.harga_beli` |
| Servis | Revisi estimasi, pengaitan kebutuhan ke pengajuan dan navigasi nota per peran | `estimasi_servis`, `kebutuhan_sparepart_servis`, `detail_pengajuan_kebutuhan` |
| Kasir | Pesan stok kurang dan penutupan rute hapus penjualan API lama | `penjualan`, `detail_penjualan`, `mutasi_stok` |
| Login | Staf masuk ke dashboard setelah berganti akun | Peran pengguna dan sesi |

## Format entri berikutnya

Tambahkan tanggal, ID tugas, versi pembanding, tabel dan kolom sebelum/sesudah, tipe, NULL, default, kunci, dampak data lama, migrasi, cara rollback dan bukti uji. Pisahkan perubahan tampilan dari perubahan skema.
