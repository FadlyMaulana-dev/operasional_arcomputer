<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StokAntarcabangTest extends TestCase
{
    public function test_akses_dan_saldo_per_cabang(): void
    {
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        $this->withoutVite();
        DB::unprepared(<<<'SQL'
            CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_active INTEGER, is_pusat INTEGER);
            INSERT INTO toko VALUES ('A','Bantul',1,1),('B','Kotagede',1,0),('C','Tutup',0,0);
            CREATE TABLE lokasi_penyimpanan (id_lokasi TEXT, id_cabang TEXT, is_active INTEGER);
            INSERT INTO lokasi_penyimpanan VALUES ('1','A',1),('2','A',1),('3','B',1),('4','B',0);
            CREATE TABLE persediaan_lokasi (id_lokasi TEXT, id_barang TEXT, jumlah_stok INTEGER);
            INSERT INTO persediaan_lokasi VALUES ('1','SSD',4),('2','SSD',3),('4','SSD',10);
            CREATE TABLE kategori (id_kategori TEXT, nama_kategori TEXT);
            CREATE TABLE barang (id_barang TEXT, barcode TEXT, nama_barang TEXT, merek TEXT, tipe TEXT,
                spesifikasi TEXT, satuan TEXT, id_kategori TEXT, stok_minimum INTEGER, is_active INTEGER, harga_modal INTEGER);
            INSERT INTO barang VALUES ('SSD',NULL,'SSD',NULL,NULL,'256 GB','pcs',NULL,2,1,999);
            CREATE TABLE batas_minimum_stok (id_barang TEXT, id_cabang TEXT, jumlah_minimum INTEGER);
            INSERT INTO batas_minimum_stok VALUES ('SSD','A',7);
        SQL);
        $url = '/stok-antarcabang';
        $this->get($url)->assertRedirect();
        foreach (['pemilik' => null, 'gudang' => 'A', 'penjualan' => 'B', 'service' => 'B', 'servise' => 'A'] as $role => $branch) {
            $user = new User(['role' => $role, 'id_cabang' => $branch, 'id_pengguna' => 'U']);
            $this->actingAs($user)->get($url.'?id_cabang=C')->assertOk()
                ->assertInertia(fn ($page) => $page->component('stok/antarcabang')
                    ->where('cabangKerja', $branch)->has('cabang', 2)
                    ->has('barang', 1)->missing('barang.0.harga_modal')->missing('barang.0.stok_minimum')
                    ->where('barang.0.stok.0.jumlah', 7)->where('barang.0.stok.0.status', 'Menipis')
                    ->where('barang.0.stok.1.jumlah', 0)->where('barang.0.stok.1.status', 'Habis'));
        }
        $this->post($url)->assertStatus(405);
        $this->post('/stok/transfer')->assertForbidden();
        DB::table('persediaan_lokasi')->insert(['id_lokasi' => '3', 'id_barang' => 'SSD', 'jumlah_stok' => 3]);
        $this->get($url)->assertInertia(fn ($page) => $page->where('barang.0.stok.1.status', 'Tersedia'));
        $this->actingAs(new User(['role' => 'gudang', 'id_cabang' => 'C']))->get($url)->assertForbidden();
    }
}
