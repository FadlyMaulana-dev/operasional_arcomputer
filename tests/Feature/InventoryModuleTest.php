<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Toko;
use App\Models\Barang;
use App\Models\PengajuanKebutuhan;
use App\Models\Pembelian;
use App\Models\TransferBarang;
use App\Models\StockOpname;
use App\Models\MutasiStok;
use App\Services\InventoryService;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class InventoryModuleTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
    }

    /**
     * 1. Pengajuan dan PO tidak mengubah stok awal
     */
    public function test_pengajuan_dan_po_tidak_mengubah_stok()
    {
        $pemilik = User::where('role', 'pemilik')->first();
        if (!$pemilik) {
            $pemilik = User::first();
        }

        $barang = Barang::first();
        $this->assertNotNull($barang, 'Barang must exist');

        $gudangPusat = Toko::getPusat();
        $this->assertNotNull($gudangPusat, 'Gudang Pusat must exist');

        $stokAwal = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);

        // Buat pengajuan kebutuhan
        $pengajuanId = 'REQ-TEST-' . rand(100, 999);
        DB::table('pengajuan_kebutuhan')->insert([
            'id_pengajuan' => $pengajuanId,
            'id_toko' => $gudangPusat->id_toko,
            'id_barang' => $barang->id_barang,
            'jumlah' => 10,
            'alasan' => 'Uji Coba Pengajuan Stok',
            'status' => 'diajukan',
            'tanggal_pengajuan' => now()
        ]);

        $stokSetelahPengajuan = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokAwal, $stokSetelahPengajuan, 'Pengajuan kebutuhan tidak boleh mengubah stok');

        // Buat PO Draft / Pending
        $poId = 'PO-TEST-' . rand(100, 999);
        DB::table('pembelian')->insert([
            'id_pembelian' => $poId,
            'id_supplier' => 'SUP-001',
            'id_pengguna' => $pemilik->id_pengguna,
            'tanggal_pembelian' => now(),
            'total_biaya' => 500000,
            'status' => 'menunggu_persetujuan'
        ]);

        $stokSetelahPo = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokAwal, $stokSetelahPo, 'PO sebelum diterima tidak boleh mengubah stok');

        // Cleanup
        DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuanId)->delete();
        DB::table('pembelian')->where('id_pembelian', $poId)->delete();
    }

    /**
     * 2. Pembelian tanpa persetujuan pemilik ditolak penerimaannya
     */
    public function test_penerimaan_po_tanpa_persetujuan_pemilik_ditolak()
    {
        $gudangUser = User::where('role', 'gudang')->first() ?? User::where('role', 'karyawan')->first() ?? User::first();
        $this->actingAs($gudangUser);

        $poId = 'PO-UNAPPROVED-' . rand(100, 999);
        DB::table('pembelian')->insert([
            'id_pembelian' => $poId,
            'id_supplier' => 'SUP-001',
            'id_pengguna' => $gudangUser->id_pengguna,
            'tanggal_pembelian' => now(),
            'total_biaya' => 200000,
            'status' => 'menunggu_persetujuan'
        ]);

        $barang = Barang::first();
        DB::table('detail_pembelian')->insert([
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'jumlah' => 5,
            'harga_satuan' => 40000,
            'subtotal' => 200000
        ]);

        // Coba terima barang langsung padahal belum disetujui pemilik
        $response = $this->post(route('pembelian.terima'), [
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'jumlah_datang' => 5,
            'jumlah_layak' => 5,
            'jumlah_ditolak' => 0,
            'kondisi_barang' => 'Baik'
        ]);

        // Harus redirect back dengan error
        $response->assertSessionHas('error');

        // Cleanup
        DB::table('detail_pembelian')->where('id_pembelian', $poId)->delete();
        DB::table('pembelian')->where('id_pembelian', $poId)->delete();
    }

    /**
     * 3. Penerimaan sebagian memperbarui stok layak dan sisa pesanan dengan benar
     */
    public function test_penerimaan_sebagian_memperbarui_stok_layak_dan_sisa_pesanan()
    {
        $pemilik = User::where('role', 'pemilik')->first() ?? User::first();
        $this->actingAs($pemilik);

        $barang = Barang::first();
        $gudangPusat = Toko::getPusat();
        $stokAwal = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);

        $poId = 'PO-PARTIAL-' . rand(100, 999);
        DB::table('pembelian')->insert([
            'id_pembelian' => $poId,
            'id_supplier' => 'SUP-001',
            'id_pengguna' => $pemilik->id_pengguna,
            'tanggal_pembelian' => now(),
            'total_biaya' => 1000000,
            'status' => 'disetujui' // Sudah disetujui pemilik
        ]);

        DB::table('detail_pembelian')->insert([
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'jumlah' => 10,
            'harga_satuan' => 100000,
            'subtotal' => 1000000
        ]);

        // Penerimaan tahap 1: Datang 6, Layak 5, Rusak/Ditolak 1
        $response1 = $this->post(route('pembelian.terima'), [
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'id_toko' => $gudangPusat->id_toko,
            'jumlah_datang' => 6,
            'jumlah_layak' => 5,
            'jumlah_ditolak' => 1,
            'kondisi_barang' => '5 Unit Baik, 1 Unit Rusak Dus Basah'
        ]);
        $response1->assertSessionHas('success');

        // Cek stok bertambah HANYA sebesar jumlah_layak (5 unit)
        $stokSetelahTahap1 = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokAwal + 5, $stokSetelahTahap1, 'Hanya jumlah_layak yang boleh menambah stok');

        // Status PO harus 'sebagian'
        $poUpdated = DB::table('pembelian')->where('id_pembelian', $poId)->first();
        $this->assertEquals('sebagian', $poUpdated->status);

        // Penerimaan tahap 2: Sisa pesanan adalah 5 (10 - 5 layak). Coba terima 6 layak (melebihi sisa) -> Harus ditolak
        $responseOver = $this->post(route('pembelian.terima'), [
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'id_toko' => $gudangPusat->id_toko,
            'jumlah_datang' => 6,
            'jumlah_layak' => 6,
            'jumlah_ditolak' => 0,
            'kondisi_barang' => 'Baik'
        ]);
        $responseOver->assertSessionHas('error');

        // Terima tepat sisa (5 unit layak)
        $response2 = $this->post(route('pembelian.terima'), [
            'id_pembelian' => $poId,
            'id_barang' => $barang->id_barang,
            'id_toko' => $gudangPusat->id_toko,
            'jumlah_datang' => 5,
            'jumlah_layak' => 5,
            'jumlah_ditolak' => 0,
            'kondisi_barang' => '5 Unit Lengkap & Mulus'
        ]);
        $response2->assertSessionHas('success');

        // Cek stok akhir bertambah total 10 unit layak
        $stokAkhir = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokAwal + 10, $stokAkhir);

        // Status PO harus 'diterima'
        $poCompleted = DB::table('pembelian')->where('id_pembelian', $poId)->first();
        $this->assertEquals('diterima', $poCompleted->status);

        // Rollback stok yang ditambahkan selama pengujian ini
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $gudangPusat->id_toko,
            qtyDelta: -10,
            jenisMutasi: 'Koreksi Test',
            rujukanTransaksi: 'CLEANUP-TEST',
            keterangan: 'Reverting test additions'
        );

        // Cleanup DB
        DB::table('penerimaan_barang')->where('id_pembelian', $poId)->delete();
        DB::table('detail_pembelian')->where('id_pembelian', $poId)->delete();
        DB::table('pembelian')->where('id_pembelian', $poId)->delete();
    }

    /**
     * 4 & 5. Transfer mengurangi stok asal saat dikirim, menambah stok tujuan saat diterima,
     * serta transfer berselisih tidak langsung selesai sebelum diselesaikan pemilik.
     */
    public function test_transfer_alur_lengkap_dan_penanganan_selisih()
    {
        $pemilik = User::where('role', 'pemilik')->first() ?? User::first();
        $this->actingAs($pemilik);

        $tokoList = Toko::where('is_active', 1)->take(2)->get();
        if ($tokoList->count() < 2) {
            $this->markTestSkipped('Memerlukan minimal 2 toko aktif untuk pengujian transfer');
        }

        $tokoAsal = $tokoList[0];
        $tokoTujuan = $tokoList[1];
        $barang = Barang::first();

        // Pastikan stok asal memiliki minimal 10 unit
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $tokoAsal->id_toko,
            qtyDelta: 10,
            jenisMutasi: 'Setup Test Transfer',
            rujukanTransaksi: 'SETUP-TRF',
            keterangan: 'Menyediakan stok uji coba transfer'
        );

        $stokAsalAwal = InventoryService::getStokLokasi($barang->id_barang, $tokoAsal->id_toko);
        $stokTujuanAwal = InventoryService::getStokLokasi($barang->id_barang, $tokoTujuan->id_toko);

        $transferId = 'TRF-TEST-' . rand(100, 999);

        // 1. Kirim transfer 10 unit
        $responseKirim = $this->post(route('stok.transfer'), [
            'id_transfer' => $transferId,
            'id_barang' => $barang->id_barang,
            'id_toko_asal' => $tokoAsal->id_toko,
            'id_toko_tujuan' => $tokoTujuan->id_toko,
            'jumlah' => 10,
            'keterangan' => 'Pengiriman uji coba transfer'
        ]);
        $responseKirim->assertSessionHas('success');

        // Cek stok asal langsung berkurang 10
        $stokAsalSetelahKirim = InventoryService::getStokLokasi($barang->id_barang, $tokoAsal->id_toko);
        $this->assertEquals($stokAsalAwal - 10, $stokAsalSetelahKirim, 'Pengiriman transfer wajib mengurangi stok asal');

        // Cek stok tujuan belum bertambah sebelum dikonfirmasi terima
        $stokTujuanSebelumTerima = InventoryService::getStokLokasi($barang->id_barang, $tokoTujuan->id_toko);
        $this->assertEquals($stokTujuanAwal, $stokTujuanSebelumTerima, 'Stok tujuan tidak boleh bertambah saat barang masih dalam perjalanan');

        // 2. Terima dengan SELISIH (Kirim 10, Diterima Layak 7, Rusak 2, Kurang 1)
        $responseTerima = $this->post(route('stok.transfer.terima', $transferId), [
            'jumlah_terima_layak' => 7,
            'jumlah_rusak' => 2,
            'jumlah_kurang' => 1,
            'keterangan' => '7 Layak, 2 Pecah dalam perjalanan, 1 Hilang'
        ]);
        $responseTerima->assertSessionHas('success');

        // Stok tujuan HANYA bertambah sebesar jumlah layak (7 unit)
        $stokTujuanSetelahTerima = InventoryService::getStokLokasi($barang->id_barang, $tokoTujuan->id_toko);
        $this->assertEquals($stokTujuanAwal + 7, $stokTujuanSetelahTerima, 'Hanya barang layak yang masuk ke stok tujuan');

        // Status transfer harus 'Diterima Berselisih' dengan status_selisih = 'menunggu_penyelesaian'
        $trfRecord = DB::table('transfer_barang')->where('id_transfer', $transferId)->first();
        $this->assertEquals('Diterima Berselisih', $trfRecord->status);
        $this->assertEquals('menunggu_penyelesaian', $trfRecord->status_selisih);

        // 3. Konfirmasi ulang penerimaan harus ditolak (idempotency guard)
        $responseReConfirm = $this->post(route('stok.transfer.terima', $transferId), [
            'jumlah_terima_layak' => 7,
            'jumlah_rusak' => 2,
            'jumlah_kurang' => 1,
            'keterangan' => 'Coba konfirmasi ulang'
        ]);
        $responseReConfirm->assertSessionHas('error');

        // 4. Pemilik menyelesaikan selisih
        $responseResolve = $this->post(route('stok.transfer.selesai-selisih', $transferId), [
            'penyelesaian_selisih' => 'Kerusakan ditanggung ekspedisi, barang kurang diklaim asuransi'
        ]);
        $responseResolve->assertSessionHas('success');

        $trfResolved = DB::table('transfer_barang')->where('id_transfer', $transferId)->first();
        $this->assertEquals('Selesai', $trfResolved->status);
        $this->assertEquals('diselesaikan', $trfResolved->status_selisih);
        $this->assertNotNull($trfResolved->diselesaikan_oleh);

        // Cleanup
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $tokoTujuan->id_toko,
            qtyDelta: -7,
            jenisMutasi: 'Cleanup Test',
            rujukanTransaksi: 'CLEANUP-TRF',
            keterangan: 'Reverting test additions'
        );
        DB::table('transfer_barang')->where('id_transfer', $transferId)->delete();
    }

    /**
     * 6. Koreksi stock opname menyimpan alasan dan mutasi baru
     */
    public function test_koreksi_stock_opname_dan_jejak_mutasi()
    {
        $pemilik = User::where('role', 'pemilik')->first() ?? User::first();
        $this->actingAs($pemilik);

        $barang = Barang::first();
        $gudangPusat = Toko::getPusat();
        $stokSistemAwal = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);

        $opnameId = 'OPN-TEST-' . rand(100, 999);

        // 1. Buat jadwal opname (catat stok sistem)
        $responseCreate = $this->post(route('stok.opname.store'), [
            'id_opname' => $opnameId,
            'id_toko' => $gudangPusat->id_toko,
            'id_barang' => $barang->id_barang,
            'keterangan' => 'Opname Akhir Pekan Uji Coba'
        ]);
        $responseCreate->assertSessionHas('success');

        $opnameRecord = DB::table('stock_opname')->where('id_opname', $opnameId)->first();
        $this->assertEquals($stokSistemAwal, $opnameRecord->stok_sistem);
        $this->assertEquals('Menunggu Penghitungan', $opnameRecord->status);

        // 2. Pemilik melakukan koreksi fisik (misal fisik ditemukan stokSistemAwal + 3)
        $stokFisik = $stokSistemAwal + 3;
        $responseConfirm = $this->post(route('stok.opname.konfirmasi', $opnameId), [
            'stok_fisik' => $stokFisik,
            'alasan_koreksi' => 'Ditemukan 3 unit terselip di rak cadangan'
        ]);
        $responseConfirm->assertSessionHas('success');

        // Cek stok terkoreksi ke stokFisik
        $stokSetelahKoreksi = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokFisik, $stokSetelahKoreksi);

        // Cek mutasi audit terbentuk dengan rujukan transaksi dan alasan
        $mutasiKoreksi = DB::table('mutasi_stok')
            ->where('rujukan_transaksi', $opnameId)
            ->first();

        $this->assertNotNull($mutasiKoreksi, 'Mutasi koreksi opname harus tercatat');
        $this->assertEquals('Koreksi Opname', $mutasiKoreksi->jenis_mutasi);
        $this->assertEquals(3, $mutasiKoreksi->jumlah);
        $this->assertEquals($stokSistemAwal, $mutasiKoreksi->stok_sebelum);
        $this->assertEquals($stokFisik, $mutasiKoreksi->stok_sesudah);

        // Kembalikan stok
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $gudangPusat->id_toko,
            qtyDelta: -3,
            jenisMutasi: 'Cleanup Test',
            rujukanTransaksi: 'CLEANUP-OPN',
            keterangan: 'Reverting test additions'
        );
        DB::table('stock_opname')->where('id_opname', $opnameId)->delete();
    }

    /**
     * 7. Karyawan/Gudang tidak dapat menjalankan tindakan khusus pemilik
     */
    public function test_karyawan_tidak_dapat_menjalankan_tindakan_khusus_pemilik()
    {
        $karyawan = User::where('role', 'gudang')->first() ?? User::where('role', 'karyawan')->first();
        if (!$karyawan) {
            $this->markTestSkipped('Tidak ada user karyawan/gudang untuk diuji');
        }
        $this->actingAs($karyawan);

        // 1. Coba approve PO (hanya pemilik)
        $responseApprovePo = $this->post('/pembelian/PO-DUMMY/approve', ['status' => 'disetujui']);
        $this->assertEquals(403, $responseApprovePo->status());

        // 2. Coba konfirmasi koreksi stock opname (hanya pemilik)
        $responseConfirmOpname = $this->post('/stok/opname/OPN-DUMMY/konfirmasi', [
            'stok_fisik' => 10,
            'alasan_koreksi' => 'Bypass attempt'
        ]);
        $this->assertEquals(403, $responseConfirmOpname->status());

        // 3. Coba selesaikan selisih transfer (hanya pemilik)
        $responseResolveTrf = $this->post('/stok/transfer/TRF-DUMMY/selesai-selisih', [
            'penyelesaian_selisih' => 'Bypass attempt'
        ]);
        $this->assertEquals(403, $responseResolveTrf->status());
    }

    /**
     * 8. Atomisitas transaksi: Kegagalan tidak meninggalkan mutasi atau saldo sebagian
     */
    public function test_transaksi_basis_data_atomis_mencegah_perubahan_sebagian()
    {
        $barang = Barang::first();
        $gudangPusat = Toko::getPusat();
        $stokAwal = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);

        try {
            DB::transaction(function () use ($barang, $gudangPusat) {
                // Mutasi 1
                InventoryService::adjustStock(
                    idBarang: $barang->id_barang,
                    idToko: $gudangPusat->id_toko,
                    qtyDelta: 5,
                    jenisMutasi: 'Uji Rollback',
                    rujukanTransaksi: 'TEST-FAIL-1',
                    keterangan: 'Step 1'
                );

                // Simulasi crash / error fatal
                throw new \Exception('Simulated Failure');
            });
        } catch (\Exception $e) {
            // Expected
        }

        $stokSetelahGagal = InventoryService::getStokLokasi($barang->id_barang, $gudangPusat->id_toko);
        $this->assertEquals($stokAwal, $stokSetelahGagal, 'Stok harus kembali ke saldo awal jika transaksi gagal');

        $mutasiTersimpan = DB::table('mutasi_stok')->where('rujukan_transaksi', 'TEST-FAIL-1')->first();
        $this->assertNull($mutasiTersimpan, 'Mutasi tidak boleh tersimpan jika transaksi di-rollback');
    }
}
