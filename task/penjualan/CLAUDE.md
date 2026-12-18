# Konteks kerja Kasir penjualan

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `POS-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `PenjualanController.php`.
   - Halaman di `resources/js/pages/` — `penjualan`.
   - Batas tambahan — Integrasi nota dan pembayaran hanya jika disebut dalam tugas.
3. Perubahan tab tagihan tidak otomatis mencakup logika servis. API lama dan web memiliki jalur berbeda. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji pembeli umum, stok kurang, pembayaran, struk dan transaksi final. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
