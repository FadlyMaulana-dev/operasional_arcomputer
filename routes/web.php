<?php

use App\Http\Controllers\BarangController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KategoriController;
use App\Http\Controllers\LaporanController;
use App\Http\Controllers\LokasiController;
use App\Http\Controllers\MutasiStokController;
use App\Http\Controllers\NotifikasiController;
use App\Http\Controllers\PelangganController;
use App\Http\Controllers\PengadaanController;
use App\Http\Controllers\PenggunaController;
use App\Http\Controllers\PenjualanController;
use App\Http\Controllers\ServisController;
use App\Http\Controllers\StokBarangController;
use App\Http\Controllers\SuratJalanController;
use App\Http\Controllers\SupplierController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', \App\Http\Middleware\AksesCabang::class, \App\Http\Middleware\NotifikasiOperasional::class])->group(function () {
    Route::get('notifikasi', [NotifikasiController::class, 'index'])->name('notifikasi.index');
    Route::post('notifikasi/baca', [NotifikasiController::class, 'baca'])->name('notifikasi.baca');


    // 1. Dashboard Gudang / Utama
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('pemilik/riwayat-keputusan', \App\Http\Controllers\RiwayatKeputusanController::class)->name('pemilik.riwayat');

    // 2. Data Master
    // 2a. Barang
    Route::get('barang', [BarangController::class, 'index'])->name('barang.index');
    Route::post('barang', [BarangController::class, 'store'])->name('barang.store');
    Route::put('barang/{barang}', [BarangController::class, 'update'])->name('barang.update');
    Route::post('barang/{barang}/toggle', [BarangController::class, 'toggleActive'])->name('barang.toggle');
    Route::delete('barang/{barang}', [BarangController::class, 'destroy'])->name('barang.destroy');

    // 2b. Kategori Barang
    Route::get('kategori', [KategoriController::class, 'index'])->name('kategori.index');
    Route::post('kategori', [KategoriController::class, 'store'])->name('kategori.store');
    Route::put('kategori/{kategori}', [KategoriController::class, 'update'])->name('kategori.update');
    Route::delete('kategori/{kategori}', [KategoriController::class, 'destroy'])->name('kategori.destroy');

    // 2c. Supplier
    Route::get('supplier', [SupplierController::class, 'index'])->name('supplier.index');
    Route::post('supplier', [SupplierController::class, 'store'])->name('supplier.store');
    Route::put('supplier/{supplier}', [SupplierController::class, 'update'])->name('supplier.update');
    Route::post('supplier/{supplier}/toggle', [SupplierController::class, 'toggleActive'])->name('supplier.toggle');
    Route::delete('supplier/{supplier}', [SupplierController::class, 'destroy'])->name('supplier.destroy');

    // 2d. Cabang & Lokasi Penyimpanan
    Route::get('lokasi', [LokasiController::class, 'index'])->name('lokasi.index');
    Route::post('lokasi', [LokasiController::class, 'store'])->name('lokasi.store');
    Route::put('lokasi/{lokasi}', [LokasiController::class, 'update'])->name('lokasi.update');
    Route::post('lokasi/{lokasi}/toggle', [LokasiController::class, 'toggleActive'])->name('lokasi.toggle');
    Route::post('lokasi/{lokasi}/set-pusat', [LokasiController::class, 'setPusat'])->name('lokasi.set-pusat');
    Route::post('lokasi/penyimpanan', [LokasiController::class, 'storePenyimpanan'])->name('lokasi.penyimpanan.store');
    Route::put('lokasi/penyimpanan/{idLokasi}', [LokasiController::class, 'updatePenyimpanan'])->name('lokasi.penyimpanan.update');
    Route::post('lokasi/penyimpanan/{idLokasi}/toggle', [LokasiController::class, 'togglePenyimpanan'])->name('lokasi.penyimpanan.toggle');

    // 2e. Pelanggan & Perangkat Pelanggan
    Route::get('pelanggan', [PelangganController::class, 'index'])->name('pelanggan.index');
    Route::get('pelanggan/{pelanggan}', [PelangganController::class, 'show'])->name('pelanggan.show');
    Route::post('pelanggan', [PelangganController::class, 'store'])->name('pelanggan.store');
    Route::put('pelanggan/{pelanggan}', [PelangganController::class, 'update'])->name('pelanggan.update');
    Route::delete('pelanggan/{pelanggan}', [PelangganController::class, 'destroy'])->name('pelanggan.destroy');
    Route::post('pelanggan/{pelanggan}/perangkat', [PelangganController::class, 'storePerangkat'])->name('pelanggan.perangkat.store');
    Route::delete('perangkat/{perangkat}', [PelangganController::class, 'destroyPerangkat'])->name('pelanggan.perangkat.destroy');

    // 3. Persediaan
    Route::get('stok-antarcabang', \App\Http\Controllers\StokAntarcabangController::class)->name('stok.antarcabang');
    Route::get('stok', [StokBarangController::class, 'index'])->name('stok.index');
    Route::post('stok/minimum', [StokBarangController::class, 'updateMinimum'])->name('stok.minimum');
    Route::post('stok/distribusi', [StokBarangController::class, 'distribusi'])->name('stok.distribusi');
    Route::post('stok/transfer', [StokBarangController::class, 'transferRequest'])->name('stok.transfer.request');
    Route::post('stok/transfer/{transfer}/keputusan', [StokBarangController::class, 'keputusanTransfer'])->name('stok.transfer.keputusan');
    Route::post('stok/transfer/{transfer}/kirim', [StokBarangController::class, 'kirimTransfer'])->name('stok.transfer.kirim');
    Route::post('stok/transfer/{transfer}/terima', [StokBarangController::class, 'terimaTransfer'])->name('stok.transfer.terima');
    Route::post('stok/transfer/{transfer}/selesaikan-selisih', [StokBarangController::class, 'selesaikanSelisih'])->name('stok.transfer.selesai-selisih');
    Route::post('stok/opname', [StokBarangController::class, 'simpanOpname'])->name('stok.opname.simpan');
    Route::post('stok/opname/{opname}/konfirmasi', [StokBarangController::class, 'konfirmasiOpname'])->name('stok.opname.konfirmasi');

    // 3e. Riwayat Mutasi Stok
    Route::get('mutasi-stok', [MutasiStokController::class, 'index'])->name('mutasistok.index');
    Route::post('mutasi-stok', [MutasiStokController::class, 'store'])->name('mutasistok.store');

    // 4. Pengadaan (Pengajuan, Persetujuan, PO, Penerimaan)
    Route::get('pengadaan', [PengadaanController::class, 'index'])->name('pengadaan.index');
    Route::get('pembelian', [PengadaanController::class, 'index'])->name('pembelian.index');
    Route::post('pengadaan/pengajuan', [PengadaanController::class, 'simpanPengajuan'])->name('pengadaan.pengajuan.store');
    Route::post('pengadaan/pengajuan/{pengajuan}/periksa', [PengadaanController::class, 'periksaPengajuan'])->name('pengadaan.pengajuan.periksa');
    Route::post('pengadaan/pengajuan/{pengajuan}/revisi', [PengadaanController::class, 'revisiPengajuan'])->name('pengadaan.pengajuan.revisi');
    Route::get('pengadaan/riwayat', [PengadaanController::class, 'riwayat'])->name('pengadaan.riwayat');
    Route::get('pengadaan/po/{po}/bukti', [PengadaanController::class, 'buktiPesanan'])->name('pengadaan.po.bukti');
    Route::post('pengadaan/po/{po}/terbit', [PengadaanController::class, 'terbit'])->name('pengadaan.po.terbit');
    Route::post('pengadaan/po', [PengadaanController::class, 'buatPo'])->name('pengadaan.po.store');
    Route::post('pembelian', [PengadaanController::class, 'buatPo'])->name('pembelian.store');
    Route::post('pengadaan/po/{po}/approve', [PengadaanController::class, 'approve'])->name('pengadaan.po.approve');
    Route::post('pembelian/{pembelian}/approve', [PengadaanController::class, 'approve'])->name('pembelian.approve');
    Route::controller(SuratJalanController::class)->prefix('surat-jalan')->name('surat-jalan.')->group(function () {
        Route::post('supplier/{penerimaan}', 'supplier')->name('supplier');
        Route::get('{id}/unduh', 'unduh')->whereNumber('id')->name('unduh');
        Route::delete('{id}', 'sampah')->whereNumber('id')->name('sampah');
        Route::post('{id}/pulihkan', 'pulihkan')->whereNumber('id')->name('pulihkan');
        Route::delete('{id}/permanen', 'permanen')->whereNumber('id')->name('permanen');
    });

    Route::post('pengadaan/penerimaan', [PengadaanController::class, 'simpanPenerimaan'])->name('pengadaan.penerimaan.store');

    // 5. Penjualan & Ketentuan Diskon
    Route::get('penjualan', [PenjualanController::class, 'index'])->name('penjualan.index');
    Route::post('penjualan', [PenjualanController::class, 'store'])->name('penjualan.store');
    Route::post('penjualan/diskon', [PenjualanController::class, 'storeDiskon'])->name('penjualan.diskon.store');
    Route::post('penjualan/diskon/{diskon}/toggle', [PenjualanController::class, 'toggleDiskon'])->name('penjualan.diskon.toggle');

    // 6. Layanan Servis (12 Entitas Servis + Tagihan & Pembayaran Servis)
    Route::get('servis', [ServisController::class, 'index'])->name('servis.index');
    Route::get('servis/riwayat', [ServisController::class, 'riwayat'])->name('servis.riwayat');
    Route::get('servis/{servis}/nota', [ServisController::class, 'nota'])->name('servis.nota');
    Route::post('servis/{servis}/teruskan-kasir', [ServisController::class, 'teruskanKeKasir'])->name('servis.teruskan-kasir');
    Route::post('servis', [ServisController::class, 'store'])->name('servis.store');
    Route::get('servis/{servis}', [ServisController::class, 'show'])->name('servis.show');
    Route::post('servis/{servis}/pemeriksaan', [ServisController::class, 'storePemeriksaan'])->name('servis.pemeriksaan.store');
    Route::get('servis/{servis}/foto/{foto}', [ServisController::class, 'foto'])->name('servis.foto');
    Route::post('servis/pemeriksaan/{pemeriksaan}/rekomendasi', [ServisController::class, 'storeRekomendasi'])->name('servis.rekomendasi.store');
    Route::post('servis/rekomendasi/{rekomendasi}/pilihan', [ServisController::class, 'updatePilihanRekomendasi'])->name('servis.rekomendasi.pilihan');
    Route::post('servis/{servis}/estimasi', [ServisController::class, 'storeEstimasi'])->name('servis.estimasi.store');
    Route::post('servis/estimasi/{estimasi}/keputusan', [ServisController::class, 'keputusanEstimasi'])->name('servis.estimasi.keputusan');
    Route::post('servis/{servis}/kebutuhan-sparepart', [ServisController::class, 'storeKebutuhanSparepart'])->name('servis.kebutuhan.store');
    Route::post('servis/kebutuhan-sparepart/{kebutuhan}/pakai', [ServisController::class, 'pakaiSparepart'])->name('servis.kebutuhan.pakai');
    Route::post('servis/{servis}/tindakan', [ServisController::class, 'storeTindakan'])->name('servis.tindakan.store');
    Route::post('servis/{servis}/pemeriksaan-akhir', [ServisController::class, 'storePemeriksaanAkhir'])->name('servis.pemeriksaan-akhir.store');
    Route::post('servis/{servis}/verifikasi-biaya', [ServisController::class, 'storeVerifikasiBiaya'])->name('servis.verifikasi.store');
    Route::post('servis/{servis}/tagihan', [ServisController::class, 'buatTagihan'])->name('servis.tagihan.store');
    Route::post('servis/tagihan/{tagihan}/bayar', [ServisController::class, 'bayarTagihan'])->name('servis.tagihan.bayar');
    Route::post('servis/{servis}/penyerahan', [ServisController::class, 'serahkanUnit'])->name('servis.penyerahan.store');

    // 7. Data Pengguna
    Route::get('pengguna', [PenggunaController::class, 'index'])->name('pengguna.index');
    Route::post('pengguna', [PenggunaController::class, 'store'])->name('pengguna.store');
    Route::put('pengguna/{pengguna}', [PenggunaController::class, 'update'])->name('pengguna.update');
    Route::delete('pengguna/{pengguna}', [PenggunaController::class, 'destroy'])->name('pengguna.destroy');

    // 8. Laporan Operasional
    Route::get('laporan/penjualan', [LaporanController::class, 'penjualan'])->name('laporan.penjualan');
    Route::get('laporan/pembelian', [LaporanController::class, 'pembelian'])->name('laporan.pembelian');
    Route::get('laporan/servis', [LaporanController::class, 'servis'])->name('laporan.servis');
    Route::get('laporan/stok', [LaporanController::class, 'stok'])->name('laporan.stok');
});

require __DIR__.'/settings.php';
