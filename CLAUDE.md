# Konteks kerja AR Computer

1. Baca [indeks arsitektur](doc.md), [PRD](PRD-Relasi-ERD-Operasional-AR-Computer.md), [keputusan bisnis](docs/04-aturan-bisnis.md) dan [aturan coding](docs/05-aturan-coding.md). Gunakan [daftar modul dan tugas](task/05-tugas.md) untuk memilih `task/<modul>/CLAUDE.md`. Baca manual karena kode Laravel tersebar di beberapa folder.
2. Aplikasi ini satu proyek Laravel, Inertia, React dan MySQL. URL pengembangan contoh `http://127.0.0.1:8000`. Ambil konfigurasi dari lingkungan setempat. Jangan menyalin rahasia ke dokumentasi.
3. Kerjakan ID yang diminta. Untuk permintaan baru, catat ID berikutnya pada modul terkait beserta kriteria selesai. Jangan mulai tugas lain hanya karena tercantum di daftar.
4. Batasi perubahan pada berkas yang diperlukan dalam modul dan pengujian terkait. Untuk kebutuhan lintas modul di luar permintaan, tulis usulan di [CATATAN](task/CATATAN.md) dan tunda bagian itu. Lanjutkan bagian yang tidak tergantung padanya. Jika pengguna sudah menyetujui cakupan lintas modul, catat cakupannya dan lanjutkan.
5. Pertahankan URL, metode HTTP, nama rute, middleware, aturan peran dan kontrak data kecuali tugas secara eksplisit mengubahnya. Jangan menambah fitur hanya berdasarkan usulan di PRD.
6. Perubahan skema memakai migrasi baru. Perbarui ERD, kamus, catatan perubahan dan PRD terkait. Beri tahu pengguna entitas, atribut, tipe, NULL, relasi, alasan dan dampak data lama. Jika tidak ada, tulis “Tidak ada perubahan skema”.
7. Jalankan uji sesuai risiko. Tandai ✅ hanya setelah kriteria terpenuhi dan catat bukti. Laporkan bagian yang belum diuji. Jangan mencampurkan hasil simulasi dengan transaksi nyata.
