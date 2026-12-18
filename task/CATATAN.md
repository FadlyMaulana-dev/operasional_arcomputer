# Catatan lintas modul

[Daftar tugas](05-tugas.md) · [Aturan coding](../docs/05-aturan-coding.md)

Gunakan satu entri per keputusan. Usulan tidak memberi izin mengubah modul lain. Jangan menyalin data transaksi pelanggan.

## STK-01

15 Desember 2026 · Dokumentasi selesai · Penyelarasan kode stok awal belum dilakukan.

- **Cakupan** — Data Barang, persediaan dan hak akses cabang. Aturan yang diminta menempatkan stok awal di gudang pusat.
- **Perilaku sekarang** — [BarangController](../app/Http/Controllers/BarangController.php) menggunakan cabang akun bila tersedia. [Form barang](../resources/js/pages/barang/index.tsx) menampilkan gudang sesuai akun. Akun tanpa cabang menggunakan pusat.
- **Usulan bila diterapkan** — Batasi input saldo awal positif kepada petugas yang berwenang atas gudang pusat. Staf cabang tetap dapat mendaftarkan barang bersaldo nol sesuai hak akses. Jangan memberi staf cabang hak menulis ke pusat secara otomatis.
- **Dampak** — Tidak perlu atribut atau FK baru. Pertahankan saldo lama dan riwayat mutasi. Uji akun pemilik, gudang pusat dan gudang cabang pada database uji sebelum mengubah perilaku.

## Format entri

- Tanggal, ID tugas dan status keputusan
- Modul asal dan modul terdampak
- Kebutuhan serta alasan batas saat ini tidak mencukupi
- Berkas, endpoint, middleware atau skema yang perlu berubah
- Atribut, tipe, NULL dan FK bila ada
- Opsi, risiko data lama, rencana uji dan pemulihan
- Keputusan pengguna serta cakupan yang disetujui
