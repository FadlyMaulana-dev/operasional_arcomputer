# Panduan deploy VPS AR Computer

[Indeks arsitektur](../doc.md) · [Panduan uji](../TESTING.md) · [Hasil pengujian](06-hasil-uji.md)

Catatan tahapan deploy aplikasi Laravel AR Computer dengan prioritas **GitHub → VPS → browser** hingga landing page dan halaman login dapat diakses melalui IP publik, sebelum pemasangan layanan tambahan (seperti Hermes dan bot Telegram).

- Untuk tahap pengecekan awal, domain belum wajib dibeli selama VPS memiliki IP publik (`http://IP_PUBLIK_VPS` setelah Nginx dikonfigurasi).
- **Aktifkan HTTPS sebelum memakai akun dan data asli.**

## Status persiapan saat dicatat (21 Desember 2026)

- **Tahap 1 (Verifikasi GitHub):** Sudah selesai. Commit final `79da9cedf41c8be930b05d1a34b796859085a851` (`79da9ce`) pada branch `main` sudah di-push dan sejajar dengan `origin/main`.
- **Hasil verifikasi pra-deploy:** `npm run build` selesai dan `php artisan test` lulus (**79 tes lulus, 0 gagal, 1.418 asersi**).

## Tahapan deploy

| Tahap | Yang dikerjakan | Tanda berhasil |
|---|---|---|
| **1. Verifikasi GitHub** | Pastikan commit final sudah di-push ke branch deploy (`main`). | Hash commit lokal sama dengan yang di GitHub (`79da9ce`). |
| **2. Aktifkan VPS** | Jika belum membeli VPS, pilih SumoPod VPS reguler, Ubuntu 24.04 LTS, 2 vCPU / 4 GB RAM / 60 GB SSD, dan IP publik. Ambil IP serta username dari tab Access, lalu login lewat SSH ([panduan SSH SumoPod](https://docs.sumopod.com/guides/vps/ssh)). | Terminal VPS bisa diakses. |
| **3. Pasang Laravel** | Pasang Nginx, PHP-FPM, MySQL, Composer, dan Node sesuai kebutuhan repo. Clone commit final, buat `.env` di VPS, siapkan database, lalu install dependensi dan build frontend. | Aplikasi bisa membaca konfigurasi dan terhubung ke database. |
| **4. Buka link** | Arahkan Nginx ke folder `public` Laravel dan izinkan akses web pada firewall VPS. Cek landing page dan pastikan halaman login tampil dari browser perangkat lain ([dokumentasi deploy Laravel 12](https://laravel.com/php/docs/12.x/deployment)). | `http://IP_PUBLIK_VPS` membuka AR Computer. |
| **5. Siapkan pemakaian** | Pasang HTTPS, lalu uji login dan satu alur utama. Jika memakai Midtrans untuk demo, gunakan konfigurasi Sandbox. | Aplikasi bisa dipakai melalui link HTTPS. |

## Catatan data dan risiko

- Untuk deploy pertama disarankan memakai data demo terlebih dahulu.
- Jika ingin memindahkan data Laragon lokal ke VPS, siapkan ekspor SQL dan salinan berkas unggahan sebelum menyiapkan database di VPS.

## Langkah berikutnya (saat VPS siap)

1. Buka tab **Access** pada panel VPS dan login dari PowerShell dengan username dan IP yang tertera:
   ```powershell
   ssh USERNAME@IP_PUBLIK_VPS
   ```
2. Setelah masuk ke terminal VPS, verifikasi user dan sistem operasi:
   ```bash
   whoami
   cat /etc/os-release
   ```
3. Lanjutkan ke **Tahap 3 (Pasang Laravel)** menggunakan commit final `79da9ce` pada branch `main`.
