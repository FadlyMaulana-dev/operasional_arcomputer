# Konteks kerja Data master

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `MST-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `BarangController.php`, `KategoriController.php`, `SupplierController.php`, `PelangganController.php`.
   - Halaman di `resources/js/pages/` — `barang`, `kategori`, `supplier`, `pelanggan`.
   - Batas tambahan — SupplierRequest.php, PelangganRequest.php, komponen barcode.tsx dan phone-input.tsx.
3. Jangan ubah aturan kasir ketika menambah kolom supplier. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji barcode, duplikasi dan format kontak. Pastikan pembeli umum tetap bisa bertransaksi. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
