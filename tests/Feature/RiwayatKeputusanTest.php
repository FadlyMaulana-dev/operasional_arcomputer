<?php

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;

test('riwayat pemilik mengarsipkan data lama dan mencatat keputusan yang berhasil saja', function () {
    config(['database.default' => 'riwayat_uji', 'database.connections.riwayat_uji' => [
        'driver' => 'sqlite', 'database' => ':memory:',
    ]]);
    $this->withoutMiddleware(NotifikasiOperasional::class);
    DB::unprepared(<<<'SQL'
        CREATE TABLE pengguna (id_pengguna TEXT, username TEXT);
        CREATE TABLE pengajuan_kebutuhan (id_pengajuan TEXT, status TEXT, hasil_pemeriksaan TEXT, versi_pengajuan INTEGER, updated_at TEXT);
        CREATE TABLE detail_pengajuan_kebutuhan (id_baris_pengajuan TEXT, id_pengajuan TEXT, id_pemutus TEXT, status_keputusan TEXT, waktu_keputusan TEXT, catatan_keputusan TEXT);
        CREATE TABLE transfer_barang (id_transfer TEXT, status TEXT, catatan TEXT, status_selisih TEXT, jumlah_kirim INTEGER, jumlah_disetujui INTEGER, updated_at TEXT, penyelesaian_selisih TEXT, catatan_keputusan TEXT, diselesaikan_oleh TEXT, id_pemutus_selisih TEXT, tanggal_selesai_selisih TEXT);
        CREATE TABLE stock_opname (id_opname TEXT, status TEXT, stok_fisik INTEGER, stok_sistem INTEGER, tanggal_konfirmasi TEXT, dikonfirmasi_oleh TEXT, alasan TEXT, updated_at TEXT);
        CREATE TABLE koreksi_persediaan (id_opname TEXT, waktu_keputusan TEXT, catatan_keputusan TEXT);
        CREATE TABLE pembelian (id_pembelian TEXT, status TEXT, status_pesanan TEXT, catatan TEXT);
        INSERT INTO pengajuan_kebutuhan VALUES ('PG1','diajukan','2026-10-02 11:00:00 owner meminta revisi: Jumlah salah',2,NULL);
        INSERT INTO pembelian VALUES ('PO1','menunggu_persetujuan',NULL,NULL),('PO2','disetujui',NULL,NULL),('PO3','ditolak',NULL,'[ACC Pemilik: Tidak sesuai]');
        INSERT INTO stock_opname (id_opname,status,stok_fisik,stok_sistem) VALUES ('O1','Menunggu Konfirmasi',1,2);
        INSERT INTO transfer_barang (id_transfer,status,catatan,jumlah_kirim,status_selisih) VALUES
            ('T1','Diajukan',NULL,0,NULL),('T2','Diterima Berselisih','[Disetujui oleh owner 2026-11-05 11:00:00] Sesuai',3,'menunggu_penyelesaian');
    SQL);
    $migration = require database_path('migrations/2026_12_17_000001_riwayat_keputusan_pemilik.php');
    $migration->up();
    $history = DB::table('riwayat_keputusan_pemilik');
    expect($history->count())->toBe(3);
    $this->assertDatabaseMissing('riwayat_keputusan_pemilik', ['referensi' => 'PO2']);
    $this->actingAs(new User(['role' => 'admin']))->get('/pemilik/riwayat-keputusan')->assertForbidden();
    $this->actingAs(new User(['id_pengguna' => 'P', 'username' => 'owner', 'role' => 'pemilik']));
    $this->post('/pengadaan/pengajuan/PG1/periksa', ['tindakan' => 'revisi', 'catatan' => 'Lengkapi'])->assertSessionHas('success');
    $this->post('/pengadaan/po/PO1/approve', ['status' => 'disetujui'])->assertSessionHas('success');
    $this->post('/pembelian/PO1/approve', ['status' => 'ditolak'])->assertSessionHas('error');
    $this->post('/stok/opname/O1/konfirmasi', ['keputusan' => 'tolak', 'catatan' => 'Hitung ulang'])->assertSessionHas('success');
    $this->post('/stok/transfer/T1/keputusan', ['keputusan' => 'ditolak', 'catatan' => 'Tidak perlu'])->assertSessionHas('success');
    $this->post('/stok/transfer/T2/selesaikan-selisih', ['tindakan_penyelesaian' => 'Cek', 'alasan' => 'Selesai'])->assertSessionHas('success');
    expect($history->count())->toBe(8);
    $this->assertDatabaseHas('riwayat_keputusan_pemilik', ['referensi' => 'O1', 'keputusan' => 'ditolak', 'catatan' => 'Hitung ulang', 'pelaku' => 'owner']);
    $this->get('/pemilik/riwayat-keputusan?jenis=pengajuan&keputusan=revisi&cari=PG1', ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request())])
        ->assertOk()->assertJsonCount(2, 'props.riwayat.data')->assertJsonPath('props.riwayat.data.0.catatan', 'Lengkapi');
    $migration->down();
});
