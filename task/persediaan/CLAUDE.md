# Konteks kerja Persediaan dan transfer

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `STK-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `StokBarangController.php`, `StokAntarcabangController.php`, `MutasiStokController.php`, `LokasiController.php`, `SuratJalanController.php`.
   - Halaman di `resources/js/pages/` — `stok`, `mutasi-stok`, `lokasi`.
   - Batas tambahan — InventoryService.php dan SuratJalanWord.php sesuai tugas.
3. Perubahan layanan stok berdampak pada kasir, penerimaan dan servis. Uji semua pemanggil yang terdampak. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji stok per rak, transfer parsial, selisih dan persetujuan opname. Pastikan satu koreksi hanya satu mutasi. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
