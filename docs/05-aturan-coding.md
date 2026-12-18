# Aturan coding dan batas perubahan

[Aturan root](../CLAUDE.md) · [Panduan per modul](../task/05-tugas.md) · [Usulan lintas modul](../task/CATATAN.md)

## Sebelum mengubah kode

1. Baca permintaan, pilih ID tugas, tulis hasil yang diharapkan dan daftar berkas terdampak. Periksa `git status --short`. Pertahankan perubahan pengguna.
2. Telusuri rute, middleware, controller, service, model dan halaman yang relevan. Periksa [kamus data](02-kamus-data.md) sebelum mengusulkan kolom. Dokumen historis tidak memberi izin mengubah kontrak.
3. Untuk perubahan bersama seperti autentikasi, migrasi, konfigurasi, dependensi, navigasi atau layanan stok, sebutkan modul pemakai dan uji regresi. Bila di luar cakupan, gunakan CATATAN.

## Implementasi

- Ikuti gaya PHP dan TypeScript repositori. Validasi permintaan di server. Gunakan Form Request yang tersedia atau validasi controller yang sudah ada. Gunakan tipe eksplisit untuk properti baru dan samakan nama bidang dengan kontrak Inertia.
- Gunakan middleware autentikasi dan pemeriksaan peran serta cabang di server. Batasi data sebelum dikirim ke UI. Periksa rute web dan API secara terpisah. Tombol tersembunyi saja tidak menjamin izin.
- Gunakan transaksi database untuk perubahan yang harus berhasil bersama. Untuk stok, kunci baris sebelum validasi akhir, jumlahkan kebutuhan per barang dan rak, lalu gunakan `InventoryService`. Hindari menulis saldo kedua kali lewat jalur lain. Cegah mutasi berulang dengan rujukan sumber.
- Gunakan `PengajuanKebutuhanService::buat` untuk pengajuan terkait. Pertahankan rujukan dari kebutuhan servis sampai realisasi. Notifikasi keberhasilan hanya untuk transaksi yang berhasil. Gunakan galat validasi Inertia untuk penolakan yang perlu ditampilkan di form. Jangan tampilkan detail exception internal.
- Buat migrasi Laravel baru dalam `database/migrations`. Jangan edit migrasi yang sudah diterapkan. Uji data lama, FK, indeks, pengisian kolom lama dan risiko rollback di database terpisah. Jangan menjalankan reset atau seed pada database operasional.
- Jangan menyimpan kredensial, data pelanggan, nilai rahasia Postman, dump atau isi `.env` dalam Git, dokumentasi atau keluaran tes.

## Pemeriksaan sebelum selesai

| Dampak | Verifikasi |
|---|---|
| PHP | `php -l <berkas.php>` dan tes fitur terkait dengan database terisolasi |
| Peran dan akses | `php artisan test tests/Feature/AksesPeranCabangTest.php tests/Feature/StokAntarcabangTest.php tests/Feature/Auth/StaffLoginRedirectTest.php` |
| React | `npm run types:check`, `npm run build`, lalu uji kondisi normal, kosong dan gagal di browser |
| Saldo dan pembayaran | Bandingkan saldo sebelum/sesudah dan mutasi. Uji pengulangan serta dua proses paralel pada MySQL uji |
| Dokumen | Periksa tautan, nama kolom, rute dan versi pembanding. Cocokkan diagram dengan FK |
| Semua | Periksa diff terbatas pada tugas. Catat bukti dan batas verifikasi |

Pastikan koneksi efektif mengarah ke database uji sebelum tes yang menulis data. SQLite memori cocok untuk uji aturan terisolasi. Uji penguncian dengan mesin MySQL yang setara.
