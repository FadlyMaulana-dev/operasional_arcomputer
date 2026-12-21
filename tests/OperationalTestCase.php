<?php

namespace Tests;

use App\Models\Barang;
use App\Models\DetailPengajuanKebutuhan;
use App\Models\PengajuanKebutuhan;
use App\Models\Toko;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

abstract class OperationalTestCase extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        try {
            Config::set('database.default', 'mysql');
            Config::set('database.connections.mysql.url', null);
            Config::set('database.connections.mysql.database', 'db_operasional_arcomputer_test');
            DB::purge('mysql');
            DB::reconnect('mysql');
            DB::connection('mysql')->getPdo();
        } catch (\Throwable $e) {
            $this->markTestSkipped('MySQL test database db_operasional_arcomputer_test is not available: ' . $e->getMessage());
        }

        // Jalankan tiap test di dalam transaksi rollback agar DB test tetap bersih
        DB::beginTransaction();
        User::firstOrCreate(['role' => 'admin'], [
            'id_pengguna' => 'ADMTEST', 'username' => 'admin_test', 'password' => bin2hex(random_bytes(16)),
        ]);
    }

    protected function tearDown(): void
    {
        if (DB::connection('mysql')->transactionLevel() > 0) {
            DB::rollBack();
        }
        parent::tearDown();
    }

    protected function approveTransfer(string $id): void
    {
        $url = "/stok/transfer/$id/keputusan";
        $data = ['keputusan' => 'disetujui'];
        $this->actingAs(User::whereRole('admin')->firstOrFail())->post($url, $data)->assertForbidden();
        $this->actingAs(User::whereRole('pemilik')->firstOrFail())->post($url, $data)->assertSessionHas('success');
    }

    protected function order(Barang $barang, int $qty, bool $publish = true): PengajuanKebutuhan
    {
        $pusat = Toko::getPusat();
        $warehouse = User::whereRole('gudang')->where('id_cabang', $pusat->id_toko)->firstOrFail();
        $this->actingAs($warehouse);
        $resPengajuan = $this->post('/pengadaan/pengajuan', [
            'id_barang' => $barang->id_barang,
            'jumlah' => $qty,
            'lokasi_pemohon' => $pusat->nama_toko,
            'id_cabang_pemohon' => $pusat->id_toko,
            'alasan' => 'Test traceability pengadaan',
            'status' => 'diajukan',
        ]);
        $resPengajuan->assertSessionHas('success');

        $pengajuan = PengajuanKebutuhan::where('alasan', 'Test traceability pengadaan')->latest()->firstOrFail();
        $detailPengajuan = DetailPengajuanKebutuhan::where('id_pengajuan', $pengajuan->id_pengajuan)->firstOrFail();
        $this->assertEquals($qty, $detailPengajuan->jumlah_diminta);

        // 2. Periksa pengajuan -> alokasikan ke pembelian (PO)
        $url = "/pengadaan/pengajuan/{$pengajuan->id_pengajuan}/periksa";
        $this->actingAs(User::whereRole('admin')->firstOrFail())->post($url)->assertForbidden();
        $resPeriksa = $this->actingAs(User::whereRole('pemilik')->firstOrFail())->post($url, [
            'tindakan' => 'alokasi',
            'jumlah_transfer' => 0,
            'jumlah_pembelian' => $qty,
            'id_supplier' => DB::table('supplier')->value('id_supplier'),
            'harga_satuan' => 50000,
            'catatan' => 'Beli semua',
        ]);
        $resPeriksa->assertSessionHas('success');

        $this->assertNull($pengajuan->refresh()->id_pembelian);
        $this->actingAs($warehouse)->post('/pengadaan/po', [
            'id_supplier' => DB::table('supplier')->where('is_active', 1)->value('id_supplier'),
            'tanggal_pembelian' => today()->toDateString(),
            'items' => [['id_barang' => $barang->id_barang, 'jumlah' => $qty, 'harga_beli' => 50000,
                'id_baris_pengajuan' => $detailPengajuan->id_baris_pengajuan]],
        ])->assertSessionHas('success');
        $pengajuan->refresh();
        if ($publish) {
            $this->post("/pengadaan/po/{$pengajuan->id_pembelian}/terbit")->assertSessionHas('success');
        }

        return $pengajuan;
    }
}
