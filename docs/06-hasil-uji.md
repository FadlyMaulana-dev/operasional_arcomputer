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
