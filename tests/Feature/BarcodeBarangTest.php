<?php

namespace Tests\Feature;

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class BarcodeBarangTest extends TestCase
{
    public function test_barcode_otomatis_pabrik_dan_validasi_kasir(): void
    {
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        DB::statement('CREATE TABLE barang (id_barang TEXT PRIMARY KEY, barcode TEXT, nama_barang TEXT,
            is_active INTEGER, id_kategori TEXT, merek TEXT, tipe TEXT, satuan TEXT, spesifikasi TEXT,
            harga_beli INTEGER, harga_jual INTEGER, stok_gudang INTEGER, stok_toko INTEGER,
            total_stok INTEGER, stok_minimum INTEGER)');
        $this->withoutMiddleware(NotifikasiOperasional::class);
        $this->actingAs(new User(['role' => 'pemilik', 'id_pengguna' => 'U']));
        $data = ['nama_barang' => 'SSD', 'harga_beli' => 1, 'harga_jual' => 2];
        $this->post('/barang', $data + ['id_barang' => 'BRG-008', 'barcode' => ''])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('barang', ['id_barang' => 'BRG-008', 'barcode' => 'BRG-008']);
        $this->post('/barang', $data + ['id_barang' => 'B', 'barcode' => '00123'])->assertSessionHasNoErrors();
        $this->put('/barang/B', $data + ['barcode' => '00123'])->assertSessionHasNoErrors();
        $this->post('/barang', $data + ['id_barang' => 'C', 'barcode' => '00123'])->assertSessionHasErrors('barcode');
        $this->post('/barang', $data + ['id_barang' => '00123', 'barcode' => 'D'])->assertSessionHasErrors('id_barang');
        $this->put('/barang/B', $data + ['barcode' => 'brg-008'])->assertSessionHasErrors('barcode');
        $this->assertDatabaseHas('barang', ['id_barang' => 'B', 'barcode' => '00123']);
        $this->assertDatabaseCount('barang', 2);
        $this->put('/barang/B', $data + ['barcode' => ''])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('barang', ['id_barang' => 'B', 'barcode' => 'B']);
    }
}
