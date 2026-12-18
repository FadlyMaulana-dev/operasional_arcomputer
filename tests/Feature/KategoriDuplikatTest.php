<?php

namespace Tests\Feature;

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class KategoriDuplikatTest extends TestCase
{
    public function test_pesan_duplikat_saat_tambah_dan_edit(): void
    {
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        DB::statement('CREATE TABLE kategori (id_kategori TEXT PRIMARY KEY, nama_kategori TEXT UNIQUE, deskripsi TEXT)');
        DB::table('kategori')->insert([
            ['id_kategori' => 'A', 'nama_kategori' => 'SSD'],
            ['id_kategori' => 'B', 'nama_kategori' => 'RAM'],
        ]);
        $this->withoutMiddleware(NotifikasiOperasional::class);
        $this->actingAs(new User(['role' => 'pemilik', 'id_pengguna' => 'U']));
        $nama = ['nama_kategori' => 'Nama kategori sudah ada. Gunakan nama lain.'];
        $this->post('/kategori', ['id_kategori' => 'C', 'nama_kategori' => ' SSD '])
            ->assertSessionHasErrors($nama);
        $this->post('/kategori', ['id_kategori' => 'A', 'nama_kategori' => 'CPU'])
            ->assertSessionHasErrors(['id_kategori' => 'ID kategori sudah digunakan. Masukkan ID lain.']);
        $this->put('/kategori/B', ['nama_kategori' => 'SSD'])->assertSessionHasErrors($nama);
        $this->assertDatabaseCount('kategori', 2);
        $this->put('/kategori/B', ['nama_kategori' => 'RAM', 'deskripsi' => 'Baru'])
            ->assertSessionHasNoErrors();
        $this->assertDatabaseHas('kategori', ['id_kategori' => 'B', 'deskripsi' => 'Baru']);
    }
}
