<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\LoginController;
use App\Http\Controllers\Api\PenggunaController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\PelangganController;
use App\Http\Controllers\Api\KategoriController;
use App\Http\Controllers\Api\BarangController;
use App\Http\Controllers\Api\ServisController;
use App\Http\Controllers\Api\PembelianController;
use App\Http\Controllers\Api\PenjualanController;

// Login
Route::post('/login', [LoginController::class, 'login']);

// Master Data & Transaksi (Dikelompokkan berdasarkan Role)
// Catatan: Anda perlu mengaktifkan middleware 'auth:sanctum' agar middleware 'role' bisa membaca data user yang sedang login.
// Route::middleware('auth:sanctum')->group(function () {

    // 1. Role: Pemilik (Memiliki akses ke semuanya by default di middleware, tapi kita bisa definisikan route khusus jika ada)
    Route::middleware('role:pemilik')->group(function () {
        Route::apiResource('pengguna',  PenggunaController::class)->except(['show']);
    });

    // 2. Role: Pengelola Barang / Gudang
    // (Bisa diakses oleh gudang, dan otomatis pemilik)
    Route::middleware('role:gudang')->group(function () {
        Route::apiResource('kategori',  KategoriController::class)->except(['show']);
        Route::apiResource('barang',    BarangController::class)->except(['show']);
        Route::apiResource('supplier',  SupplierController::class)->except(['show']);
        Route::apiResource('mutasi_stok', App\Http\Controllers\Api\MutasiStokController::class)->except(['show', 'update', 'destroy']);
        Route::apiResource('pembelian', PembelianController::class)->except(['show', 'update']); // Kulakan barang masuk
    });

    // 3. Role: Service
    // (Bisa diakses oleh service, dan otomatis pemilik)
    Route::middleware('role:service')->group(function () {
        Route::apiResource('servis',    ServisController::class)->except(['show']);
    });

    // 4. Role: Penjualan
    // (Bisa diakses oleh penjualan, dan otomatis pemilik)
    Route::middleware('role:penjualan')->group(function () {
        Route::apiResource('pelanggan', PelangganController::class)->except(['show']);
        Route::apiResource('penjualan', PenjualanController::class)->except(['show', 'update']);
    });

// });
