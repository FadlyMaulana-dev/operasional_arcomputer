<?php

use App\Http\Controllers\DashboardPemilikController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

test('analisis pemilik membandingkan hari setara dan memisahkan stok per cabang', function () {
    config(['database.default' => 'ringkasan', 'database.connections.ringkasan' => [
        'driver' => 'sqlite', 'database' => ':memory:',
    ]]);
    $this->travelTo(now()->setDate(2026, 3, 31));
    DB::unprepared(<<<'SQL'
        CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_pusat INTEGER, is_active INTEGER);
        CREATE TABLE barang (id_barang TEXT, nama_barang TEXT, satuan TEXT, id_kategori TEXT, stok_minimum INTEGER, harga_beli INTEGER, is_active INTEGER);
        CREATE TABLE kategori (id_kategori TEXT, nama_kategori TEXT);
        CREATE TABLE stok_per_toko (id_barang TEXT, id_toko TEXT, jumlah INTEGER);
        CREATE TABLE batas_minimum_stok (id_barang TEXT, id_cabang TEXT, jumlah_minimum INTEGER);
        CREATE TABLE persediaan_lokasi (id_barang TEXT, id_lokasi TEXT, jumlah_stok INTEGER);
        CREATE TABLE lokasi_penyimpanan (id_lokasi TEXT, id_cabang TEXT);
        CREATE TABLE penjualan (id_penjualan TEXT, id_cabang TEXT, tanggal_penjualan TEXT, id_pelanggan TEXT, total_bayar INTEGER, status_transaksi TEXT);
        CREATE TABLE detail_penjualan (id_penjualan TEXT, id_barang TEXT, jumlah INTEGER);
        CREATE TABLE servis (id_cabang TEXT, tanggal_servis TEXT, status_servis TEXT);
        CREATE TABLE pengajuan_kebutuhan (status TEXT);
        CREATE TABLE pembelian (status TEXT);
        CREATE TABLE transfer_barang (status TEXT, status_selisih TEXT);
        CREATE TABLE stock_opname (status TEXT, stok_fisik INTEGER, stok_sistem INTEGER);
        INSERT INTO toko VALUES ('A','Pusat',1,1),('B','Cabang',0,1),('C','Tutup',0,0);
    SQL);
    $request = Request::create('/dashboard');
    $request->headers->set('X-Inertia', 'true');
    $summary = fn () => app(DashboardPemilikController::class)()->toResponse($request)->getData(true)['props'];
    $empty = $summary()['analisis'];
    expect($empty['tren'])->toHaveCount(6);
    expect($empty['unit'])->toBe(0);
    expect($empty['pelanggan'])->toBe(0);
    DB::unprepared(<<<'SQL'
        INSERT INTO penjualan VALUES
            ('P1','A','2026-02-28','X',100,'selesai'),
            ('P2','A','2026-03-02','X',150,'selesai'),
            ('P3','A','2026-03-28','X',50,'selesai'),
            ('P4','B','2026-03-31',NULL,80,'selesai'),
            ('P5','B','2026-03-15','Y',900,'batal'),
            ('P6','C','2026-03-09','Z',500,'selesai');
        INSERT INTO barang VALUES ('K','Keyboard','unit',NULL,2,40,1);
        INSERT INTO stok_per_toko VALUES ('K','A',2),('K','B',3);
        INSERT INTO detail_penjualan VALUES ('P2','K',3),('P3','K',1),('P5','K',10);
        INSERT INTO lokasi_penyimpanan VALUES ('RA','A'),('RB','B'),('RC','C');
        INSERT INTO persediaan_lokasi VALUES ('K','RA',2),('K','RB',3),('K','RC',5);
        INSERT INTO servis VALUES ('A','2026-03-10','Diserahkan'),('B','2026-03-12','Menunggu'),('C','2026-03-14','Diserahkan');
    SQL);
    $props = $summary();
    $data = $props['analisis'];
    expect($data['kini'])->toBe(['omzet' => 200, 'transaksi' => 2]);
    expect($data['lalu'])->toBe(['omzet' => 100, 'transaksi' => 1]);
    expect($props['cabang'][0]['selisih'])->toBe(100);
    expect($props['cabang'][1]['omzet'])->toBe(80);
    expect($data['tren'][5]['omzet'])->toBe(280);
    expect($data['pelanggan'])->toBe(1);
    expect($data['berulang'])->toBe(1);
    expect($data['terlaris'])->toBe([['nama' => 'Keyboard', 'unit' => 4]]);
    expect($data['prioritas'])->toBe(['barang' => 'Keyboard', 'cabang' => 'Pusat', 'stok' => 2, 'batas' => 2, 'unit' => 4]);
    expect($data['servis'])->toBe(2);
    expect($data['selesai'])->toBe(1);
    expect($props['aset'])->toBe(200);
    expect($data['tanpaPenjualan'])->toBe(120);
    $this->travelBack();
});
