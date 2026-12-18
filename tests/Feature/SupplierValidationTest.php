<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SupplierValidationTest extends TestCase
{
    public function test_validasi_dan_email_supplier(): void
    {
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        DB::statement('CREATE TABLE supplier (id_supplier TEXT PRIMARY KEY, nama_supplier TEXT, no_hp TEXT, alamat TEXT, is_active INTEGER)');
        (require database_path('migrations/2026_12_14_000003_add_email_to_supplier.php'))->up();
        DB::statement('CREATE TABLE pengguna (id_pengguna TEXT, role TEXT)');
        DB::table('pengguna')->insert(['id_pengguna' => 'U', 'role' => 'pemilik']);
        DB::statement('CREATE TABLE notifikasi_operasional (id_pengguna TEXT, modul TEXT, pelaku TEXT, pesan TEXT, created_at TEXT)');
        DB::statement('CREATE TABLE pembelian (id_supplier TEXT, id_pembelian TEXT, tanggal_pembelian TEXT, total_pembelian INTEGER, status TEXT)');
        $this->withoutVite();
        $this->actingAs(new User(['role' => 'pemilik', 'id_pengguna' => 'U', 'username' => 'uji']));
        $data = ['nama_supplier' => 'PT Maju', 'email' => 'uji@example.com', 'no_hp' => '+62 812-3456'];
        $this->from('/supplier?search=lain')->post('/supplier', $data)->assertSessionHasNoErrors()->assertRedirect('/supplier');
        $this->assertDatabaseHas('notifikasi_operasional', ['pesan' => 'Supplier PT Maju (SUP-001) berhasil ditambahkan.']);
        $this->get('/supplier')->assertInertia(fn ($page) => $page->where('supplier.0.id_supplier', 'SUP-001'));
        $this->assertDatabaseHas('supplier', $data + ['id_supplier' => 'SUP-001']);
        $this->post('/supplier', $data)->assertSessionHasErrors('nama_supplier');
        $this->post('/supplier', ['nama_supplier' => ' pt   MAJU '])->assertSessionHasErrors([
            'nama_supplier' => 'Supplier sudah terdaftar dengan ID SUP-001. Data baru tidak disimpan.',
        ]);
        $this->assertDatabaseCount('notifikasi_operasional', 1);
        $this->get('/supplier?search=pt%20%20MAJU')->assertInertia(fn ($page) => $page->where('supplier.0.nama_supplier', 'PT Maju'));
        $this->post('/supplier', ['nama_supplier' => '', 'email' => 'salah', 'no_hp' => 'abc'])
            ->assertSessionHasErrors(['nama_supplier', 'email', 'no_hp']);
        $this->assertDatabaseCount('supplier', 1);
        $this->post('/supplier', ['nama_supplier' => 'PT Baru'])->assertSessionHasErrors('no_hp');
        $this->post('/supplier', ['nama_supplier' => 'PT Baru', 'no_hp' => '08123456789'])->assertSessionHasNoErrors();
        $this->put('/supplier/SUP-002', $data + ['is_active' => true])->assertSessionHasErrors('nama_supplier');
        $edit = ['nama_supplier' => 'PT Maju', 'email' => 'baru@example.com', 'is_active' => false];
        $this->put('/supplier/SUP-001', $edit)->assertSessionHasErrors('no_hp');
        $edit['no_hp'] = $data['no_hp'];
        $this->put('/supplier/SUP-001', $edit)->assertSessionHasNoErrors();
        $this->assertDatabaseHas('supplier', $edit);
        $this->post('/supplier', $data)->assertSessionHasErrors('nama_supplier');
        $this->put('/supplier/SUP-001', ['email' => ''] + $edit)->assertSessionHasNoErrors();
        $this->assertDatabaseHas('supplier', ['id_supplier' => 'SUP-001', 'email' => null]);
    }
}
