# Ringkasan pengujian operasional 15 Desember 2026

[Langkah uji](../TESTING.md) · [Daftar tugas](../task/05-tugas.md)

Sembilan skenario lulus dalam cakupan yang diperiksa. Satu dilewati. Ringkasan historis ini tidak menjamin hasil yang sama setelah perubahan kode atau data.

| No. | Skenario | Hasil dan bukti |
|---|---|---|
| 1 | Opname | Lulus. Etalase 3 → 2 setelah persetujuan, satu mutasi −1. |
| 2 | Transfer rusak | Lulus. Dari 12 dikirim, 10 layak dan 2 rusak. Penyelesaian tidak memotong ulang. |
| 3 | Transaksi final | Lulus untuk UI dan daftar rute. Rute hapus API lama dihilangkan. |
| 4 | Stok kurang | Lulus setelah perbaikan. Permintaan 3 pada rak berisi 2 ditolak. Pengguna mengonfirmasi pesan muncul. |
| 5 | Klaim garansi | Dilewati sesuai keputusan pengguna. Masa garansi tetap dicatat. |
| 6 | Laporan | Lulus berdasarkan pengecekan pengguna dan rekonsiliasi contoh penjualan, PO, servis dan aset. |
| 7 | Penjualan paralel | Lulus dua kali pada MySQL uji. Dua proses controller meminta masing-masing 2 dari stok 2. Satu transaksi, satu penolakan, saldo akhir 0. |
| 8 | Hak akses | Lulus pada 3 tes dengan 291 pemeriksaan termasuk middleware. Bukan audit keamanan server. |
| 9 | Integritas | Lulus pada pemeriksaan 102 FK, saldo lokasi dan cabang, 23 mutasi serta nilai transaksi. |
| 10 | Pemulihan | Lulus pada MySQL uji. 50 tabel dan 470 baris cocok setelah menyamakan penulisan charset dan memeriksa kolasi aktual. |

Pengujian paralel dan pemulihan memakai skrip sementara. Ulangi di lingkungan terpisah jika alur berubah. Backup lokal saat pengujian belum dienkripsi. Simpan salinan terenkripsi di lokasi terpisah sebelum penggunaan operasional.

## Pengujian ulang 18 Desember 2026

Setelah perbaikan, 79 tes Pest lulus dengan 1.418 asersi. Tidak ada tes gagal atau dilewati. Dua tes registrasi kini memastikan halaman pendaftaran publik tertutup dan permintaan langsung tidak dapat membuat akun Pemilik. Pengujian memakai SQLite dalam memori dan MySQL khusus pengujian. Lihat [panduan menjalankan tes](../TESTING.md#pengujian-otomatis) untuk batas pengujian Fortify.

- Pengadaan mengikuti alokasi oleh Pemilik, pembuatan dan penerbitan PO, lalu penerimaan bertahap. Tes menolak penerimaan draf dan jumlah yang melebihi sisa.
- Tes transfer memeriksa penolakan pengiriman sebelum persetujuan, selisih, mutasi dan penerimaan. Koreksi opname menunggu keputusan Pemilik. Admin dan staf tidak dapat mengambil keputusan khusus Pemilik. Pemilik terakhir tidak bisa menghapus akun melalui profil.
- Kasir diuji dengan barang dan rak yang sama pada dua baris. Permintaan empat unit ditolak saat saldo dua unit, dan saldo tetap dua.
- Dua hasil QC baru pada detik yang sama diurutkan berdasarkan urutan pencatatan. Pengujian mencakup QC gagal lalu lulus, tagihan dan serah terima. Garansi 30 hari yang dimulai 1 Desember berakhir 30 Desember karena tanggal serah terima dihitung sebagai hari pertama.
- Pemeriksaan sintaks 162 berkas PHP, TypeScript, ESLint dan build produksi lulus. Tidak ada perubahan skema.

Chrome menggunakan emulasi 360 dan 390 piksel dengan salinan sementara data uji. Delapan akun dari lima peran membuka menu dan keluar pada setiap ukuran. Dalam 156 kunjungan halaman, lebar dokumen tidak melebihi layar. Tabel lebar digeser dalam wadahnya. Pengujian mencakup pergantian cabang pada empat tab stok serta modal data master, pengajuan, transfer, opname, kasir, diskon, dan servis.

Kunjungan mencakup halaman yang berulang. Pada akun cabang kedua, pemeriksaan difokuskan pada stok antarcabang dan pengajuan. Uji tambahan kasir 390 piksel diulang setelah waktu tunggu login habis dan berhasil menambah baris keranjang. Pengujian ini tidak mencakup ponsel fisik atau setiap variasi isi formulir. Alur penyimpanan transaksi diuji melalui rute aplikasi.
