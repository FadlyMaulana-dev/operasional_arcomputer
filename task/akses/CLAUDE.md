# Konteks kerja Pengguna, akses dan notifikasi

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `AKS-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `PenggunaController.php`, `NotifikasiController.php`.
   - Halaman di `resources/js/pages/` — `pengguna`, `auth`.
   - Batas tambahan — AksesCabang.php, CheckRole.php, NotifikasiOperasional.php dan FortifyServiceProvider.php sesuai tugas.
3. Jangan membuka akses baru untuk mengatasi salah arah navigasi. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji peran sah dan tidak sah, cabang nonaktif, pengalihan login dan pembatasan objek lintas cabang. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
