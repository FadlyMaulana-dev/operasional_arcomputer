# Konteks kerja Dashboard dan laporan

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `LAP-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `DashboardController.php`, `LaporanController.php`.
   - Halaman di `resources/js/pages/` — `dashboard.tsx`, `laporan`.
   - Batas tambahan — Filter tanggal dan cabang serta tampilan cetak.
3. Gunakan kueri baca. Jangan memperbaiki selisih dengan menulis saldo dari laporan. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Cocokkan hasil dengan rincian transaksi. Periksa filter, data kosong dan nilai aset per rak. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
