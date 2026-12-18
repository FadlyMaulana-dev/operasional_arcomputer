# Penyesuaian SRS operasional AR Computer

Usulan redaksi untuk bagian 3.1.1. Dokumen ini membedakan perubahan redaksi dari perubahan program. Lampiran SRS asli tetap utuh.

## Bagian yang perlu diselaraskan

| Bagian | Redaksi yang disarankan |
|---|---|
| Pengantar Modul A dan aktor FR-BRG-01 | Pemilik memeriksa kebutuhan dan memutuskan alokasi. Staf Pengelola Barang cabang penerima menyiapkan dan mencatat pesanan kepada supplier. Pemilik dapat melakukan pemesanan langsung dan memantau pemenuhannya. |
| FR-BRG-02, kriteria 3–6 dan 9–12 | Hanya Pemilik yang dapat mengubah batas minimum barang per cabang. Staf dapat melihat stok saat ini, batas minimum, jumlah terjual, dan jumlah yang dipakai untuk servis pada rentang tanggal pilihan. Periode awal mencakup hari ini dan 29 hari sebelumnya. Jika belum ada penggunaan, sistem menampilkan keterangan tersebut. Staf menentukan jumlah positif dan alasan pengajuan, termasuk untuk kebutuhan khusus saat stok masih di atas batas minimum. Draf yang dikirim berstatus Menunggu Pemeriksaan. |
| FR-BRG-03 | Pemilik dapat meminta revisi, menolak, atau menyetujui seluruh atau sebagian kebutuhan. Pemilik membagi jumlah yang disetujui untuk transfer dan pembelian. Jumlah keduanya tidak boleh melebihi permintaan. Persetujuan tidak otomatis membuat PO atau mengubah saldo. |
| FR-BRG-04 | Staf cabang penerima atau Pemilik membuat draf PO untuk satu barang sesuai seluruh jumlah yang dialokasikan untuk pembelian pada satu pengajuan. Petugas mengunduh PDF, melampirkannya secara manual melalui WhatsApp atau email, lalu mengonfirmasi pemesanan. Satu alokasi hanya dapat digunakan sekali. |
| FR-BRG-05 dan FR-BRG-06 | Petugas mencatat kedatangan bertahap dan memisahkan unit layak dari unit ditolak. Petugas dapat membagi unit layak ke lokasi aktif cabang penerima. Tanpa pembagian, seluruh unit layak masuk ke gudang cabang PO. Pemilik menentukan harga jual dan petugas yang berwenang mencatatnya. |
| FR-BRG-07 | Permintaan transfer langsung menunggu keputusan Pemilik sebelum pengiriman. Transfer hasil alokasi Pemilik sudah disetujui. Saldo asal berkurang saat dikirim dan saldo tujuan bertambah saat unit layak diterima. |
| FR-BRG-09 | Petugas menentukan periode dan lokasi fisik. Jika stok fisik kurang, petugas wajib menghitung ulang sampai hasilnya konsisten dan mencatat hasil penelusuran sebelum mengajukan koreksi. |
| FR-PJL-02, FR-PJL-04 dan FR-PJL-05 | Sistem memakai harga jual katalog saat transaksi diproses dan menampilkan waktu pencatatan transaksi pada riwayat, detail dan struk jika tersedia. |
| FR-SRV-01 dan FR-SRV-02 | Teknisi dapat melampirkan foto perangkat pada pemeriksaan. Bukti penerimaan PDF tersedia setelah kondisi awal dan kelengkapan dicatat. |
| FR-SRV-03 | Teknisi dapat menyimpan draf, menentukan durasi, memilih Ditunggu atau Ditinggal, serta mencantumkan tanggal target. Pengiriman revisi menghasilkan versi baru. Hanya versi terbaru yang diajukan dapat disetujui. Draf terbaru juga menahan pekerjaan sampai estimasi diajukan dan disetujui. |
| FR-SRV-05, FR-SRV-06 dan FR-PJL-06 | Setelah QC lulus, teknisi dapat mengunduh nota PDF dan meneruskannya ke kasir. Kasir dapat mengembalikan tagihan yang belum dibayar dengan alasan wajib. Pembayaran tertahan hingga teknisi mengirim ulang rincian dan penjelasan koreksi. Total tidak boleh melampaui estimasi yang disetujui. Riwayat verifikasi dipertahankan. |
| FR-SRV-07 | Tanggal serah terima dihitung sebagai hari pertama garansi. Bukti penyerahan dapat diunduh sebagai PDF. Unit dapat dikembalikan tanpa tagihan dan tanpa garansi jika estimasi ditolak sebelum ada tindakan maupun pemakaian sparepart. |
| FR-SRV-8 → FR-SRV-08 | Pemilik dapat membandingkan jumlah servis yang lulus berdasarkan tanggal QC terakhir, cabang, dan jenis tindakan dalam tabel dan diagram. Satu servis dihitung satu kali per jenis tindakan. Antrean menandai pekerjaan aktif yang melewati tanggal target jika tanggal tersebut diisi. |

**Prioritas revisi.** Selaraskan pengantar A dan FR-BRG-01 dengan FR-BRG-04. FR-BRG-02 sudah memuat prinsip yang benar. Kalimat di atas memperjelas periode awal dan kewenangan. Pertahankan kriteria lain pada SRS. Jika satu persetujuan perlu dipecah menjadi beberapa PO, pertahankan kebutuhan itu sebagai pekerjaan lanjutan. Implementasi saat ini membatasi satu PO per pengajuan.

## Contoh FR-BRG-02

Pada 15 Desember 2026, Kotagede memiliki 13 mouse dengan batas minimum 5. Selama 16 November sampai 15 Desember, 12 terjual dan 2 digunakan untuk servis. Ada 2 unit pesanan yang belum diterima. Riwayat pemakaian adalah 14 unit. Stok saat ini tetap 13 karena transaksi sudah tercermin dalam saldo. Distribusi antarrak tidak dihitung sebagai pemakaian.

Staf dapat mengajukan 10 unit dengan alasan “Persiapan pesanan sekolah minggu depan”. Pemilik dapat menyetujui 8 unit, misalnya 3 melalui transfer dan 5 untuk pembelian. Gudang membuat PO untuk 5 unit. Angka 10 adalah pilihan staf. Sistem tidak mengurangkan 14 lagi atau memesan otomatis.

## Dampak ERD

Tidak ada tabel, kolom, PK, FK atau kardinalitas baru. Acuan tetap [50 tabel dan 514 atribut fisik](07-entitas.md) serta [102 FK dan kata penghubung](08-relasi.md). Tidak perlu menjalankan migrasi untuk penyesuaian ini.

| Entitas yang sudah ada | Atribut yang dimanfaatkan | Kata penghubung dan kardinalitas dari induk ke anak |
|---|---|---|
| batas_minimum_stok | id_barang, id_cabang, jumlah_minimum, ditetapkan_oleh | Pengguna **menetapkan** 0..N batas. Barang dan Toko masing-masing **memiliki** 0..N batas. |
| pengajuan_kebutuhan, detail_pengajuan_kebutuhan | versi_pengajuan, hasil_pemeriksaan, status, id_pengaju, id_pemutus, status_keputusan, jumlah_untuk_transfer, jumlah_untuk_pembelian | Pengguna **mengajukan** 0..N pengajuan. Pengajuan **memuat** detail. Pengguna **memutuskan** 0..N detail. |
| detail_pembelian, transfer_barang | id_baris_pengajuan, jumlah, jumlah_disetujui, status, catatan | Detail pengajuan **menjadi dasar** 0..N detail pembelian dan 0..N transfer secara struktur. Batas satu PO berlaku dalam alur aplikasi. |
| penerimaan_barang, mutasi_stok | jumlah_layak, jumlah_ditolak, id_penerimaan, id_lokasi_tujuan, kunci_idempotensi | Penerimaan **menghasilkan** 0..N mutasi. Lokasi penyimpanan **menjadi tujuan** 0..N mutasi. |
| stock_opname | periode, stok_fisik, hasil_penelusuran | Lokasi penyimpanan **menjadi tempat** 0..N penghitungan. Hitung ulang hanya untuk validasi. |
| pemeriksaan_servis, estimasi_servis | rujukan_foto, status_estimasi, estimasi_waktu | Servis **menjalani** 0..N pemeriksaan dan **memiliki** 0..N versi estimasi. Foto disimpan privat. Durasi, jenis pengerjaan dan target memakai teks yang sama, misalnya “2 hari · Ditinggal · 2026-12-17”. |
| tagihan_servis, riwayat_verifikasi_biaya_servis | status_tagihan, jenis_peristiwa, catatan_koreksi, biaya_akhir | Servis **memiliki** paling banyak satu tagihan final dalam alur aplikasi dan **menghasilkan** 0..N peristiwa verifikasi. |
| penyerahan_unit | waktu_penyerahan, durasi_garansi, tanggal_akhir_garansi | Servis **diakhiri dengan** 0..1 penyerahan dalam alur aplikasi. |

Nilai “revisi”, “draf” dan “koreksi” menggunakan kolom status yang sudah ada. Rentang riwayat, rincian penempatan pada formulir, hitung ulang, hasil agregasi dan penanda keterlambatan tidak membuat kolom baru. Garansi yang sudah tersimpan tidak dihitung ulang.

## Verifikasi lanjutan di browser

1. Buka Pengajuan Kebutuhan sebagai gudang Kotagede, cari mouse dan cocokkan angka dengan transaksi pada rentang pilihan. Coba juga periode kosong. Simpan draf, buka kembali dan kirim.
2. Sebagai Pemilik, minta revisi, lalu setelah diajukan ulang setujui sebagian untuk pembelian dan transfer. Pastikan pengajuan tidak langsung mengubah saldo.
3. Sebagai gudang, buat PO, unduh PDF dan periksa isinya tanpa mengirim ke supplier sungguhan. Konfirmasi pemesanan. Untuk 5 unit, uji penerimaan 3 lalu 2 dan cocokkan saldo per rak dengan mutasi.
4. Uji foto dan bukti penerimaan, draf estimasi, tanggal target, nota, koreksi kasir dan PDF penyerahan. Garansi 30 hari mulai 15 Desember 2026 berakhir 13 Januari 2027.
5. Cocokkan laporan servis dengan tanggal QC terakhir. Periode tanpa data harus menampilkan keterangan. Servis dengan dua jenis tindakan muncul dalam dua kelompok.

Uji otomatis terpilih tidak membuktikan semua kriteria dari 24 FR. Uji manual yang dilakukan sebelum perubahan tidak menggantikan pengujian ulang alur baru.
