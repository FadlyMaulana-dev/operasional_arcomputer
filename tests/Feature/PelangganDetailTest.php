<?php

namespace Tests\Feature;

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PelangganDetailTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        $this->withoutVite();
        $this->withoutMiddleware(NotifikasiOperasional::class);
        $this->actingAs(new User(['role' => 'pemilik', 'id_pengguna' => 'U']));
        DB::statement('CREATE TABLE pelanggan (id_pelanggan TEXT PRIMARY KEY, nama_pelanggan TEXT, no_hp TEXT, email TEXT, alamat TEXT)');
        DB::table('pelanggan')->insert(['id_pelanggan' => 'P', 'nama_pelanggan' => 'Budi', 'no_hp' => '081234567899']);
    }

    public function test_nomor_dan_profil_tanpa_nomor(): void
    {
        foreach (['081234567899', '+62 812-3456-7899', '6281234567899', '08123ABC456', '0812'] as $phone) {
            $this->post('/pelanggan', ['nama_pelanggan' => 'Andi', 'no_hp' => $phone])->assertSessionHasErrors('no_hp');
        }
        $this->put('/pelanggan/P', ['nama_pelanggan' => 'Budi', 'no_hp' => '+6281234567899'])->assertSessionHasNoErrors();
        $this->post('/pelanggan', ['nama_pelanggan' => 'Budi', 'no_hp' => '+6281234567800'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('pelanggan', ['no_hp' => '081234567800']);
        $this->put('/pelanggan/P', ['nama_pelanggan' => 'Budi', 'no_hp' => '081234567800'])->assertSessionHasErrors('no_hp');
        $this->post('/pelanggan', ['nama_pelanggan' => 'Adi'])->assertSessionHasNoErrors();
        $this->post('/pelanggan', ['nama_pelanggan' => ' ADI '])->assertSessionHasErrors('nama_pelanggan');
        $this->post('/pelanggan', ['nama_pelanggan' => '', 'email' => 'abc'])->assertSessionHasErrors(['email','nama_pelanggan']);
        $this->assertDatabaseCount('pelanggan', 3);
    }

    public function test_riwayat_dan_jumlah_dibatasi_cabang_dan_pelanggan(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_active INTEGER);
            INSERT INTO toko VALUES ('A','Bantul',1),('B','Kotagede',1);
            CREATE TABLE perangkat_pelanggan (id_perangkat TEXT,id_pelanggan TEXT,jenis_perangkat TEXT,merek TEXT,tipe TEXT,nomor_seri TEXT,created_at TEXT);
            CREATE TABLE penjualan (id_penjualan TEXT,id_pelanggan TEXT,id_cabang TEXT,nomor_transaksi TEXT,tanggal_penjualan TEXT,total_bayar INTEGER,status_transaksi TEXT,status_pembayaran TEXT);
            INSERT INTO penjualan (id_penjualan,id_pelanggan,id_cabang) VALUES ('1','P','A'),('2','P','B'),('3',NULL,'A'),('4','Lain','A');
            CREATE TABLE detail_penjualan (id_penjualan TEXT, id_barang TEXT, jumlah INTEGER);
            CREATE TABLE barang (id_barang TEXT,nama_barang TEXT);
            INSERT INTO detail_penjualan VALUES ('1','SSD',2);
            CREATE TABLE servis (id_servis TEXT,id_pelanggan TEXT,id_cabang TEXT,nomor_servis TEXT,id_perangkat TEXT,tanggal_servis TEXT,keluhan TEXT,status_servis TEXT);
            INSERT INTO servis (id_servis,id_pelanggan,id_cabang,keluhan) VALUES ('S','P','A','Mati'),('T','P','B','Lambat'),('U','Lain','A','Error');
            CREATE TABLE tagihan_servis (id_servis TEXT,total_tagihan INTEGER,created_at TEXT);
            INSERT INTO tagihan_servis VALUES ('S',10000,'2026-12-14');
        SQL);
        $this->get('/pelanggan/P')->assertInertia(fn ($p) => $p->has('sales', 2)->has('services', 2));
        $this->actingAs(new User(['role' => 'penjualan', 'id_pengguna' => 'K', 'id_cabang' => 'A']));
        $this->get('/pelanggan/P?id_cabang=B')->assertInertia(fn ($p) => $p->component('pelanggan/show')
            ->has('sales', 1)->where('sales.0.items.0.jumlah', 2)->has('services', 1)
            ->where('services.0.keluhan', 'Mati')->where('services.0.total_tagihan', 10000)->where('canOpenService', false));
        $this->get('/pelanggan?search=%2B6281234567899')->assertInertia(fn ($p) => $p
            ->where('pelanggan.0.total_transaksi', 1)->where('pelanggan.0.total_servis', 1));
    }
}
