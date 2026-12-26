<?php

namespace Tests\Feature;

use App\Models\Barang;
use App\Models\LokasiPenyimpanan;
use App\Models\MutasiStok;
use App\Models\Pembelian;
use App\Models\StockOpname;
use App\Models\Toko;
use App\Models\TransferBarang;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Support\Facades\DB;
use Tests\OperationalTestCase;

class InventoryModuleTest extends OperationalTestCase
{
    private Barang $item;
    private LokasiPenyimpanan $source;
    private User $warehouse;

    protected function setUp(): void
    {
        parent::setUp();
        $this->item = Barang::firstOrFail();
        $this->source = LokasiPenyimpanan::where('id_cabang', 'BANTUL')->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $this->warehouse = User::whereRole('gudang')->where('id_cabang', 'BANTUL')->firstOrFail();
        $this->actingAs($this->warehouse);
    }

    private function balance(?LokasiPenyimpanan $rack = null): int
    {
        return InventoryService::getStokByLokasiPenyimpanan($this->item->id_barang, ($rack ?? $this->source)->id_lokasi);
    }

    private function receive(string $order, int $qty, int $rejected = 0)
    {
        return $this->post('/pengadaan/penerimaan', [
            'id_pembelian' => $order, 'id_barang' => $this->item->id_barang,
            'jumlah_datang' => $qty, 'jumlah_layak' => $qty - $rejected, 'jumlah_ditolak' => $rejected,
            'kondisi_barang' => 'Baik', 'lokasi_penerimaan' => Toko::getPusat()->nama_toko,
            'id_lokasi_penyimpanan' => $this->source->id_lokasi,
        ]);
    }

    public function test_pengajuan_stok_minimum_per_cabang(): void
    {
        $barang = $this->item->id_barang;
        DB::table('pengajuan_kebutuhan')->where('id_barang', $barang)
            ->where('id_cabang_pemohon', 'BANTUL')->update(['status' => 'selesai']);
        $data = ['id_barang' => $barang, 'jumlah' => 5, 'alasan' => 'Stok habis',
            'id_cabang_pemohon' => 'BANTUL', 'lokasi_pemohon' => Toko::getPusat()->nama_toko,
            'dari_stok' => true, 'status' => 'diajukan'];
        $url = '/stok?tab=kritis';
        $before = $this->balance();
        $this->from($url)->post('/pengadaan/pengajuan', $data)->assertSessionHasNoErrors()->assertRedirect($url);
        $this->get($url)->assertInertia(fn ($page) => $page->where('pengajuanAktif', fn ($rows) =>
            collect($rows)->contains(fn ($row) => $row['id_barang'] === $barang && $row['status'] === 'diajukan')));
        $this->post('/pengadaan/pengajuan', $data)->assertSessionHasErrors('status');
        $this->assertSame($before, $this->balance());
        DB::table('pengajuan_kebutuhan')->where('id_barang', $barang)
            ->where('id_cabang_pemohon', 'BANTUL')->update(['status' => 'selesai']);
        $this->get($url)->assertInertia(fn ($page) => $page->where('terpenuhiTerakhir', fn ($rows) =>
            collect($rows)->contains('id_barang', $barang)));
        $this->post('/pengadaan/pengajuan', $data)->assertSessionHasNoErrors();
        $this->actingAs(User::whereRole('pemilik')->firstOrFail())->post('/pengadaan/pengajuan', $data)->assertForbidden();
    }

    public function test_pengajuan_dan_po_tidak_mengubah_stok(): void
    {
        $initial = $this->balance();
        $order = $this->order($this->item, 10);
        $this->assertSame('disetujui', Pembelian::findOrFail($order->id_pembelian)->status);
        $this->assertSame($initial, $this->balance());
    }

    public function test_penerimaan_po_draf_dan_pemesanan_tanpa_alokasi_ditolak(): void
    {
        $initial = $this->balance();
        $this->post('/pengadaan/po', [
            'id_supplier' => DB::table('supplier')->where('is_active', 1)->value('id_supplier'),
            'tanggal_pembelian' => today()->toDateString(),
            'items' => [['id_barang' => $this->item->id_barang, 'jumlah' => 2, 'harga_beli' => 50000]],
        ])->assertSessionHasErrors('items.0.id_baris_pengajuan');
        $id = $this->order($this->item, 2, false)->id_pembelian;
        $this->receive($id, 2)->assertSessionHasErrors('penerimaan');
        $this->assertDatabaseMissing('penerimaan_barang', ['id_pembelian' => $id]);
        $this->assertSame($initial, $this->balance());
    }

    public function test_po_disetujui_harus_dipesan_sebelum_penerimaan_bertahap(): void
    {
        $initial = $this->balance();
        $id = $this->order($this->item, 6, false)->id_pembelian;
        DB::table('pembelian')->where('id_pembelian', $id)->update([
            'status' => 'disetujui', 'status_pesanan' => 'disetujui',
        ]);
        $this->receive($id, 4)->assertSessionHasErrors('penerimaan');
        $this->assertSame($initial, $this->balance());
        $this->assertDatabaseMissing('penerimaan_barang', ['id_pembelian' => $id]);
        $this->post("/pengadaan/po/{$id}/terbit")->assertSessionHas('success');
        $this->receive($id, 4)->assertSessionHas('success');
        $this->assertSame($initial + 4, $this->balance());
        $this->receive($id, 2)->assertSessionHas('success');
        $this->assertSame($initial + 6, $this->balance());
        $this->assertDatabaseHas('pembelian', ['id_pembelian' => $id, 'status' => 'diterima']);
    }

    public function test_penerimaan_sebagian_memperbarui_stok_layak_dan_sisa_pesanan(): void
    {
        $initial = $this->balance();
        $id = $this->order($this->item, 10)->id_pembelian;
        $this->receive($id, 6, 1)->assertSessionHas('success');
        $this->assertSame($initial + 5, $this->balance());
        $this->assertSame('diterima_sebagian', Pembelian::findOrFail($id)->status);
        $this->receive($id, 6)->assertSessionHasErrors('penerimaan');
        $this->assertSame($initial + 5, $this->balance());
        $this->receive($id, 5)->assertSessionHas('success');
        $this->assertSame($initial + 10, $this->balance());
        $this->assertSame('diterima', Pembelian::findOrFail($id)->status);
    }

    public function test_transfer_alur_lengkap_dan_penanganan_selisih(): void
    {
        $this->seedStock();
        $target = LokasiPenyimpanan::where('id_cabang', 'KOTAGEDE')->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $receiver = User::whereRole('gudang')->where('id_cabang', 'KOTAGEDE')->firstOrFail();
        $origin = $this->balance();
        $destination = $this->balance($target);
        $this->actingAs($receiver)->post('/stok/transfer', [
            'id_barang' => $this->item->id_barang, 'jumlah_minta' => 3,
            'lokasi_asal' => Toko::getPusat()->nama_toko, 'lokasi_tujuan' => 'Cabang Kotagede',
            'id_lokasi_asal' => $this->source->id_lokasi, 'id_lokasi_tujuan' => $target->id_lokasi,
            'catatan' => 'QA selisih kirim',
        ])->assertSessionHas('success');
        $id = TransferBarang::where('catatan', 'QA selisih kirim')->firstOrFail()->id_transfer;
        $url = "/stok/transfer/$id";
        $send = ['jumlah_kirim' => 3, 'kurir' => 'Kurir uji'];
        $this->actingAs($this->warehouse)->post("$url/kirim", $send)->assertSessionHasErrors('pengiriman');
        $this->assertSame($origin, $this->balance());
        $this->approveTransfer($id);
        $this->actingAs($this->warehouse)->post("$url/kirim", $send)->assertSessionHas('success');
        $this->assertSame($origin - 3, $this->balance());
        $this->actingAs($receiver)->post("$url/terima", [
            'jumlah_terima_layak' => 2, 'jumlah_rusak' => 1,
        ])->assertSessionHas('success');
        $this->assertSame($destination + 2, $this->balance($target));
        $this->actingAs(User::whereRole('pemilik')->firstOrFail())->post("$url/selesaikan-selisih", [
            'tindakan_penyelesaian' => 'Klaim', 'alasan' => 'Rusak saat transit',
        ])->assertSessionHas('success');
        $this->assertSame(2, MutasiStok::where('id_transfer', $id)->count());
    }

    public function test_koreksi_stock_opname_dan_jejak_mutasi(): void
    {
        $initial = $this->balance();
        $this->post('/stok/opname', [
            'id_barang' => $this->item->id_barang, 'lokasi' => Toko::getPusat()->nama_toko,
            'id_lokasi' => $this->source->id_lokasi, 'periode' => now()->format('Y-m'),
            'stok_fisik' => $initial + 2, 'alasan' => 'Audit stok fisik',
        ])->assertSessionHas('success');
        $id = StockOpname::latest()->firstOrFail()->id_opname;
        $this->assertSame($initial, $this->balance());
        $this->actingAs(User::whereRole('pemilik')->firstOrFail())->post("/stok/opname/$id/konfirmasi", [
            'keputusan' => 'setujui', 'catatan' => 'Sesuai audit',
        ])->assertSessionHas('success');
        $this->assertSame($initial + 2, $this->balance());
        $correction = DB::table('koreksi_persediaan')->where('id_opname', $id)->value('id_koreksi');
        $this->assertNotNull($correction);
        $movement = MutasiStok::where('id_koreksi', $correction)->firstOrFail();
        $this->assertEquals($initial, $movement->stok_sebelum);
        $this->assertEquals($initial + 2, $movement->stok_sesudah);
    }

    public function test_karyawan_tidak_dapat_menjalankan_tindakan_khusus_pemilik(): void
    {
        $owner = User::whereRole('pemilik')->firstOrFail();
        foreach (User::where('role', '!=', 'pemilik')->get() as $user) {
            $this->actingAs($user);
            foreach (['pengadaan/po/QA/approve', 'pengadaan/pengajuan/QA/periksa', 'stok/opname/QA/konfirmasi',
                'stok/transfer/QA/keputusan', 'stok/transfer/QA/selesaikan-selisih'] as $path) {
                $this->post('/'.$path)->assertForbidden();
            }
            $this->get('/pemilik/riwayat-keputusan')->assertForbidden();
            $this->put('/pengguna/'.$owner->getKey(), ['role' => 'admin'])->assertForbidden();
            $this->delete('/pengguna/'.$owner->getKey())->assertForbidden();
        }
        $this->actingAs($owner)->get('/pemilik/riwayat-keputusan')->assertOk();
    }

    private function seedStock(): void
    {
        InventoryService::adjustStock(
            idBarang: $this->item->id_barang, idToko: 'BANTUL', qtyDelta: 5,
            jenisMutasi: 'Penyesuaian Masuk', rujukanTransaksi: 'TEST-FAIL-1',
            keterangan: 'Uji transaksi', idLokasiPenyimpanan: $this->source->id_lokasi
        );
    }

    public function test_transaksi_basis_data_atomis_mencegah_perubahan_sebagian(): void
    {
        $initial = $this->balance();
        try {
            DB::transaction(function () use ($initial) {
                $this->seedStock();
                $this->assertSame($initial + 5, $this->balance());
                $this->assertDatabaseHas('mutasi_stok', ['rujukan_transaksi' => 'TEST-FAIL-1']);
                throw new \RuntimeException('Simulasi rollback');
            });
        } catch (\RuntimeException $e) {
            $this->assertSame('Simulasi rollback', $e->getMessage());
        }
        $this->assertSame($initial, $this->balance());
        $this->assertDatabaseMissing('mutasi_stok', ['rujukan_transaksi' => 'TEST-FAIL-1']);
    }
}
