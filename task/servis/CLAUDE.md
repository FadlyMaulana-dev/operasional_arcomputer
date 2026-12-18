# Konteks kerja Layanan servis

1. Baca [CLAUDE.md root](../../CLAUDE.md) dan [aturan bisnis](../../docs/04-aturan-bisnis.md). Gunakan [ERD](../../docs/01-erd.md) dan [kamus atribut](../../docs/02-kamus-data.md) untuk memeriksa referensi data.
2. Gunakan ID `SRV-xx` di [daftar tugas](../05-tugas.md). Batasi perubahan pada bagian yang diminta dari berkas berikut dan tes terkait.
   - Controller web di `app/Http/Controllers/` — `ServisController.php`.
   - Halaman di `resources/js/pages/` — `servis`.
   - Batas tambahan — Komponen kebutuhan-servis.tsx.
3. Gunakan layanan pengajuan bersama. Jangan menambah proses klaim garansi. Untuk perubahan di luar tugas, tulis dampak dan opsi di [CATATAN](../CATATAN.md).
4. Uji versi estimasi lama dan terbaru, pengajuan, pemakaian, QC, tagihan, penyerahan serta garansi. Pilih skenario relevan dari [panduan testing](../../TESTING.md).
5. Catat hasil, berkas berubah dan dampak ERD pada ID tugas. Tandai ✅ setelah hasil terverifikasi.
