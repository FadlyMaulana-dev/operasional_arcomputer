# Konteks kerja Pengadaan dan pembelian

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `PO-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `PengadaanController.php`, `PembelianController.php`.
   - Halaman di `resources/js/pages/` — `pembelian`.
   - Batas tambahan — PengajuanKebutuhanService.php.
3. Rute pembelian web memakai PengadaanController. Jangan mengganti controller berdasarkan kemiripan nama. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji pengajuan, kewenangan pusat, persetujuan pemilik dan penerimaan 4 + 2 dari pesanan 6. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
