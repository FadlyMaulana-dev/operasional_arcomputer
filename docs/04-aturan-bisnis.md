# Aturan bisnis operasional

[PRD](../PRD-Relasi-ERD-Operasional-AR-Computer.md) · [Struktur aplikasi](../doc.md) · [Pengujian](../TESTING.md)

## Wewenang dan batas cabang

| Peran | Tanggung jawab | Batas |
|---|---|---|
| Pemilik | Ringkasan omzet, aset, stok menipis dan performa cabang. Keputusan pengajuan, PO yang menunggu persetujuan, transfer, selisih dan koreksi opname | Menu difokuskan pada keputusan. Hak akses lama tetap berlaku. |
| Admin | Operasional web lintas cabang, pengelolaan akun staf, batas minimum dan laporan | Tidak boleh memutuskan pengajuan, menyetujui PO, transfer atau koreksi opname, menyelesaikan selisih, maupun membuat, mengubah atau menghapus akun Pemilik. |
| Gudang | Ajukan kebutuhan, siapkan PO, terima barang, distribusi, transfer dan hitung fisik | Cabang sendiri. PO mengikuti alokasi Pemilik |
| Kasir | Penjualan, pembayaran servis dan cetak nota | Transaksi cabang sendiri, akses nota tidak memberi hak mengubah pekerjaan teknisi |
| Teknisi | Keluhan, pemeriksaan, estimasi, sparepart, QC dan penyerahan | Cabang sendiri. Pembayaran diteruskan ke kasir |

Empat peran dapat membandingkan stok cabang aktif. Hak baca tersebut tidak memberi izin mengubah saldo cabang lain atau melihat nilai aset. Periksa cabang pada server termasuk untuk objek terkait seperti rak, servis dan tagihan.

## Ketentuan transaksi

- **Penjualan.** Identitas pembeli opsional. Transaksi selesai bersifat final. Tidak tersedia edit, hapus, pembatalan atau pengembalian stok melalui pembatalan. Tombol Batal pada formulir hanya menutup input yang belum disimpan.
- **Stok.** Jumlah seluruh baris untuk barang dan rak yang sama tidak boleh melebihi stok rak. Bila etalase berisi 2 dan gudang 11, permintaan 3 dari etalase harus ditolak. Tampilkan pesan dan pertahankan formulir. Penolakan tidak menghasilkan penjualan atau mutasi.
- **Distribusi dan transfer.** Distribusi internal mempertahankan total cabang. Transfer mengurangi stok asal saat dikirim. Hanya unit layak menambah tujuan. Penyelesaian barang rusak tidak boleh memotong stok dua kali.
- **Opname.** Selisih = fisik dikurangi sistem. Tunggu keputusan pemilik dan periksa perubahan saldo sebelum koreksi. Catat satu mutasi per koreksi yang disetujui.
- **Pengadaan.** Pemilik memutuskan alokasi sebelum pembuatan PO. Gudang mengonfirmasi pemesanan sebelum penerimaan. PO lama yang masih menunggu persetujuan tetap membutuhkan keputusan Pemilik. Lihat [penyesuaian SRS](09-penyesuaian-srs.md).
- **Servis.** Catat keluhan dan perangkat. Hanya estimasi terbaru yang disetujui menjadi dasar pekerjaan. Tautkan pengajuan aktif agar kebutuhan tidak dipesan dua kali. Pemakaian mengurangi stok. Setelah QC, verifikasi tagihan, pelunasan dan penyerahan, simpan cakupan dan masa garansi.
- **Laporan.** Gunakan tanggal transaksi sesuai modul. Tanggal servis dan tanggal pembayaran dapat berbeda. Pisahkan stok fisik dari nilai aset per lokasi (jumlah × harga beli). Pertahankan riwayat koreksi.

## Persediaan per lokasi

Satu cabang memiliki lima lokasi standar (GDG, R01, R02, R03, R04) dan satu etalase tambahan (ETL). Dua cabang memiliki 10 lokasi standar dan 2 etalase. Kode lengkap ada di [master lokasi PRD](../PRD-Relasi-ERD-Operasional-AR-Computer.md#lokasi-standar-bantul-dan-kotagede).

| Fitur | Aturan dan dampak pada saldo |
|---|---|
| Data Barang | Target stok awal adalah gudang pusat. Saat ini akun bercabang memakai gudangnya sendiri. Lihat [STK-01](../task/CATATAN.md#stk-01). |
| Penerimaan Supplier | Alokasikan hanya unit layak ke rak aktif cabang PO. Jika penempatan dikosongkan, seluruh unit layak masuk gudang cabang tersebut. |
| Persediaan Lokasi | Setiap pasangan barang dan lokasi mempunyai satu saldo. Cabang ditentukan oleh lokasi. |
| Distribusi Internal | Pindahkan barang antar lokasi aktif yang berbeda dalam satu cabang. Kurangi asal dan tambah tujuan dalam satu transaksi. Total cabang tetap. |
| Transfer Barang | Pilih rak asal dan tujuan lintas cabang untuk kedua arah. Kurangi asal saat kirim dan tambah tujuan sesuai jumlah layak saat diterima. |
| Penjualan | Prioritaskan etalase berstok, lalu rak penjualan R01–R03, gudang dan lokasi lain yang berstok. Validasi jumlah terhadap lokasi yang dipilih. |
| Servis | Prioritaskan rak sparepart R04 yang berstok. Bila kosong, pilih lokasi berstok lain di cabang servis. Pencatatan kebutuhan belum memotong saldo. |
| Stock Opname | Bandingkan jumlah fisik dengan saldo barang di lokasi yang dihitung. Koreksi yang disetujui berlaku pada lokasi tersebut. |
| Mutasi Stok | Catat Distribusi Keluar (−) dan Distribusi Masuk (+) dengan satu rujukan pemindahan. |
| Stok Minimum | Bandingkan total cabang dengan batas cabang. Jika batas belum diatur, gunakan minimum barang lalu nilai cadangan 5. Status kritis berlaku saat total ≤ batas. |
| Dashboard | Kecualikan kedua jenis distribusi internal dari angka pergerakan eksternal. |
| Laporan | Sajikan stok per lokasi beserta total dan minimum cabang. Pisahkan nilai aset per lokasi ke tabel tersendiri. |
| Lokasi Penyimpanan | Tolak penonaktifan jika masih ada barang bersaldo positif, baik melalui edit maupun tombol status. Pindahkan stok dahulu. |

**Contoh.** Jika gudang menyimpan 11 mouse dan etalase menyimpan 2 mouse, distribusi 3 mouse dari gudang ke etalase menghasilkan saldo 8 dan 5. Total cabang tetap 13. Batas minimum 5 tidak memicu peringatan. Riwayat mutasi mencatat −3 dan +3 tanpa menambah pergerakan eksternal.

## Di luar cakupan yang disepakati

Klaim garansi, bot Telegram dan pembatalan penjualan selesai tidak dijadwalkan. Pencatatan masa garansi tetap tersedia.
