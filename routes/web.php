<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\BarangController;
use App\Http\Controllers\KategoriController;
use App\Http\Controllers\SupplierController;
use App\Http\Controllers\LokasiController;
use App\Http\Controllers\StokBarangController;
use App\Http\Controllers\MutasiStokController;
use App\Http\Controllers\PengadaanController;
use App\Http\Controllers\PenjualanController;
use App\Http\Controllers\ServisController;
use App\Http\Controllers\PelangganController;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    // 1. Dashboard Gudang / Utama
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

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

    // 2d. Lokasi Penyimpanan (Gudang & Cabang)
    Route::get('lokasi', [LokasiController::class, 'index'])->name('lokasi.index');
    Route::post('lokasi', [LokasiController::class, 'store'])->name('lokasi.store');
    Route::put('lokasi/{lokasi}', [LokasiController::class, 'update'])->name('lokasi.update');
    Route::post('lokasi/{lokasi}/toggle', [LokasiController::class, 'toggleActive'])->name('lokasi.toggle');
    Route::post('lokasi/{lokasi}/set-pusat', [LokasiController::class, 'setPusat'])->name('lokasi.set-pusat');

    Route::get('pelanggan', [PelangganController::class, 'index'])->name('pelanggan.index');

    // 3. Persediaan
    // 3a & 3b. Stok Multi-Lokasi & Peringatan Stok Minimum & Transfer & Stock Opname
    Route::get('stok', [StokBarangController::class, 'index'])->name('stok.index');
    Route::post('stok/minimum', [StokBarangController::class, 'updateMinimum'])->name('stok.minimum');
    Route::post('stok/transfer', [StokBarangController::class, 'transferRequest'])->name('stok.transfer.request');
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
    Route::get('pembelian', [PengadaanController::class, 'index'])->name('pembelian.index'); // kompatibilitas route pembelian
    Route::post('pengadaan/pengajuan', [PengadaanController::class, 'simpanPengajuan'])->name('pengadaan.pengajuan.store');
    Route::post('pengadaan/pengajuan/{pengajuan}/periksa', [PengadaanController::class, 'periksaPengajuan'])->name('pengadaan.pengajuan.periksa');
    Route::post('pengadaan/po', [PengadaanController::class, 'buatPo'])->name('pengadaan.po.store');
    Route::post('pembelian', [PengadaanController::class, 'buatPo'])->name('pembelian.store');
    Route::post('pengadaan/po/{po}/approve', [PengadaanController::class, 'approve'])->name('pengadaan.po.approve');
    Route::post('pembelian/{pembelian}/approve', [PengadaanController::class, 'approve'])->name('pembelian.approve');
    Route::post('pengadaan/penerimaan', [PengadaanController::class, 'simpanPenerimaan'])->name('pengadaan.penerimaan.store');

    // 5. Transaksi Kasir & Servis
    Route::get('penjualan', [PenjualanController::class, 'index'])->name('penjualan.index');
    Route::get('servis', [ServisController::class, 'index'])->name('servis.index');

    // Placeholder routes
    $features = [
        'pengguna'          => 'Pengguna',
        'laporan/penjualan' => 'Laporan Penjualan',
        'laporan/pembelian' => 'Laporan Pembelian',
        'laporan/servis'    => 'Laporan Servis',
        'laporan/stok'      => 'Laporan Stok',
    ];

    foreach ($features as $route => $title) {
        Route::get($route, function () use ($title) {
            return inertia('placeholder', ['title' => $title]);
        });
    }
});

require __DIR__.'/settings.php';
