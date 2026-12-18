<?php

namespace Tests\Feature;

use App\Models\Barang;
use App\Models\DetailEstimasiServis;
use App\Models\DetailPembelian;
use App\Models\DetailPengajuanKebutuhan;
use App\Models\DetailPenjualan;
use App\Models\EstimasiServis;
use App\Models\KebutuhanSparepartServis;
use App\Models\KetentuanDiskon;
use App\Models\KoreksiPersediaan;
use App\Models\LokasiPenyimpanan;
use App\Models\MutasiStok;
use App\Models\Pelanggan;
use App\Models\PemakaianSparepartServis;
use App\Models\PembayaranServis;
use App\Models\Pembelian;
use App\Models\PemeriksaanAkhirServis;
use App\Models\PemeriksaanServis;
use App\Models\PenerimaanBarang;
use App\Models\PengajuanKebutuhan;
use App\Models\Penjualan;
use App\Models\PenyerahanUnit;
use App\Models\PerangkatPelanggan;
use App\Models\PersediaanLokasi;
use App\Models\RekomendasiPerbaikan;
use App\Models\RiwayatVerifikasiBiayaServis;
use App\Models\Servis;
use App\Models\StockOpname;
use App\Models\TagihanServis;
use App\Models\TindakanPerbaikan;
use App\Models\SuratJalan;
use App\Models\Toko;
use App\Models\TransferBarang;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class FullErdIntegrationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        try {
            Config::set('database.default', 'mysql');
            Config::set('database.connections.mysql.database', 'db_operasional_arcomputer_test');
            DB::purge('mysql');
            DB::reconnect('mysql');
            DB::connection('mysql')->getPdo();
        } catch (\Throwable $e) {
            $this->markTestSkipped('MySQL test database db_operasional_arcomputer_test is not available: ' . $e->getMessage());
        }

        // Jalankan tiap test di dalam transaksi rollback agar DB test tetap bersih
        DB::beginTransaction();
    }

    protected function tearDown(): void
    {
        if (DB::connection('mysql')->transactionLevel() > 0) {
            DB::rollBack();
        }
        parent::tearDown();
    }

    public function test_login_mengikuti_cabang_akun(): void
    {
        $user = User::where('username', 'gudang_kotagede')->firstOrFail();
        $password = bin2hex(random_bytes(12));
        $user->update(['password' => $password]);
        $login = ['username' => $user->username, 'password' => $password, 'id_cabang' => 'BANTUL'];
        $this->post('/login', $login + ['role'=>'pemilik'])->assertSessionHasErrors('role');
        $this->assertGuest();
        $this->post('/login', $login + ['role'=>'gudang', 'remember'=>true])->assertRedirect();
        $this->assertAuthenticatedAs($user);
        $this->assertSame('KOTAGEDE', auth()->user()->id_cabang);
        $this->post('/logout')->assertRedirect();
        $this->assertGuest();
    }

    public function test_akses_cabang_dashboard_dan_url_langsung(): void
    {
        $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request())];
        $owner = User::whereRole('pemilik')->firstOrFail();
        $this->actingAs($owner)->get('/dashboard', $headers)->assertOk()->assertJsonCount(2, 'props.stokPerLokasi');
        $this->get('/dashboard?lokasi=KOTAGEDE', $headers)->assertOk()->assertJsonCount(1, 'props.stokPerLokasi')
            ->assertJsonPath('props.stokPerLokasi.0.id', 'KOTAGEDE');
        $this->post('/pengguna', ['role'=>'gudang','username'=>'uji_cabang','password'=>'uji123456'])->assertSessionHasErrors('id_cabang');
        foreach (['BANTUL' => 'KOTAGEDE', 'KOTAGEDE' => 'BANTUL'] as $id => $other) {
            $staff = User::where('id_cabang', $id)->get()->keyBy('role');
            foreach (['gudang','penjualan','service'] as $role) {
                $this->actingAs($staff[$role])->get('/dashboard?lokasi='.$other, $headers)->assertOk()
                    ->assertJsonPath('props.filters.lokasi', $id)->assertJsonCount(1, 'props.stokPerLokasi')
                    ->assertJsonPath('props.stokPerLokasi.0.id', $id);
                $this->get('/stok?tab=transfer', $headers)->assertOk()->assertJsonCount(1, 'props.daftar_toko')
                    ->assertJsonPath('props.daftar_toko.0.id_toko', $id);
                $this->get('/pengadaan', $headers)->assertOk()->assertJsonCount(1, 'props.lokasiList');
                $this->get('/pengguna')->assertForbidden();
                $this->get('/laporan/stok')->assertForbidden();
                $this->post('/stok/opname/uji/konfirmasi')->assertForbidden();
            }
            $this->actingAs($staff['penjualan'])->get('/penjualan', $headers)->assertOk()->assertJsonCount(1, 'props.cabangList');
            $this->post('/penjualan', ['id_cabang' => $other])->assertForbidden();
            $this->actingAs($staff['service'])->get('/servis', $headers)->assertOk()->assertJsonCount(1, 'props.cabangList');
            $this->post('/servis', ['id_cabang' => $other])->assertForbidden();
            $this->actingAs($staff['gudang'])->get('/mutasi-stok')->assertOk();
            $this->get('/lokasi')->assertOk();
            $this->get('/barang')->assertOk();
            $rack = DB::table('lokasi_penyimpanan')->where('id_cabang', $other)->value('id_lokasi');
            $this->post('/stok/opname', ['id_lokasi' => $rack])->assertForbidden();
            $this->post('/stok/transfer', ['id_lokasi_tujuan' => $rack])->assertForbidden();
            $this->post('/stok/minimum', ['id_cabang' => $other])->assertForbidden();
        }
    }

    public function test_eloquent_relations_and_foreign_key_unique_constraints(): void
    {
        $barang = Barang::firstOrFail();
        $cabang = Toko::getPusat();
        $lokasi = LokasiPenyimpanan::where('id_cabang', $cabang->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();

        // 1. Relasi Eloquent dasar
        $this->assertNotNull($lokasi->cabang);
        $this->assertEquals($cabang->id_toko, $lokasi->cabang->id_toko);
        $this->assertTrue($cabang->lokasiPenyimpanans->contains('id_lokasi', $lokasi->id_lokasi));

        // 2. FK menolak induk tidak valid
        $fkFailed = false;
        try {
            PersediaanLokasi::create([
                'id_persediaan' => 'PRS-BAD-FK',
                'id_barang' => $barang->id_barang,
                'id_lokasi' => 'LOKASI-TIDAK-ADA',
                'jumlah_stok' => 5,
            ]);
        } catch (QueryException $e) {
            $fkFailed = true;
        }
        $this->assertTrue($fkFailed, 'FK constraint harus menolak lokasi tidak valid');

        // 3. UNIQUE (id_barang, id_lokasi) pada persediaan_lokasi
        $existingPersediaan = PersediaanLokasi::where('id_barang', $barang->id_barang)
            ->where('id_lokasi', $lokasi->id_lokasi)
            ->first();
        $this->assertNotNull($existingPersediaan);

        $dupFailed = false;
        try {
            PersediaanLokasi::create([
                'id_persediaan' => 'PRS-DUP-TEST',
                'id_barang' => $barang->id_barang,
                'id_lokasi' => $lokasi->id_lokasi,
                'jumlah_stok' => 1,
            ]);
        } catch (QueryException $e) {
            $dupFailed = true;
        }
        $this->assertTrue($dupFailed, 'UNIQUE constraint harus menolak duplikasi (id_barang, id_lokasi)');
    }

    public function test_procurement_traceability_from_pengajuan_to_penerimaan_and_mutasi(): void
    {
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $this->actingAs($pemilik);

        $barang = Barang::firstOrFail();
        $pusat = Toko::getPusat();
        $cabangLain = Toko::where('id_toko', '!=', $pusat->id_toko)->firstOrFail();
        $lokasiPusat = LokasiPenyimpanan::where('id_cabang', $pusat->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();

        $stokAwalLokasi = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);

        // 1. Buat Pengajuan Kebutuhan (header + detail)
        $resPengajuan = $this->post('/pengadaan/pengajuan', [
            'id_barang' => $barang->id_barang,
            'jumlah' => 4,
            'lokasi_pemohon' => $cabangLain->nama_toko,
            'id_cabang_pemohon' => $cabangLain->id_toko,
            'alasan' => 'Test traceability pengadaan',
            'status' => 'diajukan',
        ]);
        $resPengajuan->assertSessionHas('success');

        $pengajuan = PengajuanKebutuhan::orderBy('created_at', 'desc')->firstOrFail();
        $detailPengajuan = DetailPengajuanKebutuhan::where('id_pengajuan', $pengajuan->id_pengajuan)->firstOrFail();
        $this->assertEquals(4, $detailPengajuan->jumlah_diminta);

        // 2. Periksa pengajuan -> alokasikan ke pembelian (PO)
        $resPeriksa = $this->post("/pengadaan/pengajuan/{$pengajuan->id_pengajuan}/periksa", [
            'tindakan' => 'alokasi',
            'jumlah_transfer' => 0,
            'jumlah_pembelian' => 4,
            'id_supplier' => DB::table('supplier')->value('id_supplier'),
            'harga_satuan' => 50000,
            'catatan' => 'Beli semua',
        ]);
        $resPeriksa->assertSessionHas('success');

        $pengajuan->refresh();
        $detailPo = DetailPembelian::where('id_pembelian', $pengajuan->id_pembelian)->firstOrFail();
        $this->assertEquals($detailPengajuan->id_baris_pengajuan, $detailPo->id_baris_pengajuan);

        // 3. Approve PO oleh pemilik
        $this->post("/pengadaan/po/{$pengajuan->id_pembelian}/approve", [
            'status' => 'disetujui',
        ])->assertSessionHas('success');

        // 4. Penerimaan bertahap: terima 2 layak + 1 ditolak
        $this->post('/pengadaan/penerimaan', [
            'id_pembelian' => $pengajuan->id_pembelian,
            'id_detail_pembelian' => $detailPo->id_detail_pembelian,
            'id_barang' => $barang->id_barang,
            'jumlah_datang' => 3,
            'jumlah_layak' => 2,
            'jumlah_ditolak' => 1,
            'kondisi_barang' => 'Baik',
            'lokasi_penerimaan' => $pusat->nama_toko,
            'id_lokasi_penyimpanan' => $lokasiPusat->id_lokasi,
            'catatan' => 'Tahap 1',
        ])->assertSessionHas('success');

        $penerimaan = PenerimaanBarang::where('id_detail_pembelian', $detailPo->id_detail_pembelian)->firstOrFail();
        $mutasi = MutasiStok::where('id_penerimaan', $penerimaan->id_penerimaan)->firstOrFail();

        $this->assertEquals($stokAwalLokasi + 2, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi));
        $this->assertEquals($lokasiPusat->id_lokasi, $mutasi->id_lokasi_tujuan);
    }

    public function test_penjualan_optional_pelanggan_diskon_and_cross_cabang_validation(): void
    {
        $kasir = User::where('role', 'penjualan')->first() ?? User::firstOrFail();
        $this->actingAs($kasir);

        $barang = Barang::firstOrFail();
        $pusat = Toko::getPusat();
        $cabangLain = Toko::where('id_toko', '!=', $pusat->id_toko)->firstOrFail();
        $lokasiPusat = LokasiPenyimpanan::where('id_cabang', $pusat->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $lokasiLain = LokasiPenyimpanan::where('id_cabang', $cabangLain->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();

        // Pastikan ada stok di lokasiPusat
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $pusat->id_toko,
            qtyDelta: 5,
            jenisMutasi: 'Penyesuaian Masuk',
            rujukanTransaksi: 'TEST-SEED-SLS',
            keterangan: 'Seed test penjualan',
            idLokasiPenyimpanan: $lokasiPusat->id_lokasi
        );
        $stokAwal = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);

        // Buat ketentuan diskon 10%
        $diskon = KetentuanDiskon::create([
            'id_diskon' => 'DSC-TEST10',
            'nama_diskon' => 'Diskon Uji 10%',
            'jenis_diskon' => 'persentase',
            'nilai_diskon' => 10,
            'is_active' => true,
            'ditetapkan_oleh' => $kasir->id_pengguna,
            'waktu_penetapan' => now(),
        ]);

        // Cross-cabang location harus ditolak
        $this->post('/penjualan', [
            'id_cabang' => $pusat->id_toko,
            'id_pelanggan' => null,
            'metode_pembayaran' => 'Tunai',
            'jumlah_diterima' => 100000,
            'items' => [[
                'id_barang' => $barang->id_barang,
                'id_lokasi_asal' => $lokasiLain->id_lokasi,
                'jumlah' => 1,
                'harga_satuan' => 100000,
            ]],
        ])->assertSessionHas('error');

        // Penjualan valid tanpa pelanggan + diskon
        $this->post('/penjualan', [
            'id_cabang' => $pusat->id_toko,
            'id_pelanggan' => null,
            'id_diskon' => $diskon->id_diskon,
            'metode_pembayaran' => 'Tunai',
            'jumlah_diterima' => 200000,
            'items' => [[
                'id_barang' => $barang->id_barang,
                'id_lokasi_asal' => $lokasiPusat->id_lokasi,
                'jumlah' => 2,
                'harga_satuan' => 100000,
            ]],
        ])->assertSessionHas('success');

        $pj = Penjualan::orderBy('created_at', 'desc')->firstOrFail();
        $this->assertNull($pj->id_pelanggan);
        $this->assertEquals(200000, $pj->total_sebelum_diskon);
        $this->assertEquals(20000, $pj->nominal_diskon);
        $this->assertEquals(180000, $pj->total_bayar);
        $this->assertEquals(20000, $pj->kembalian);

        $detail = DetailPenjualan::where('id_penjualan', $pj->id_penjualan)->firstOrFail();
        $mutasi = MutasiStok::where('id_detail_penjualan', $detail->id_detail_penjualan)->firstOrFail();
        $this->assertEquals(-2, $mutasi->jumlah);
        $this->assertEquals($stokAwal - 2, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi));
    }

    public function test_full_servis_lifecycle_cross_service_guards_and_handover_rule(): void
    {
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $this->actingAs($pemilik);

        $pelanggan = Pelanggan::firstOrFail();
        $pusat = Toko::getPusat();
        $cabangLain = Toko::where('id_toko', '!=', $pusat->id_toko)->firstOrFail();
        $lokasiPusat = LokasiPenyimpanan::where('id_cabang', $pusat->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $lokasiLain = LokasiPenyimpanan::where('id_cabang', $cabangLain->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $barang = Barang::firstOrFail();

        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $pusat->id_toko,
            qtyDelta: 3,
            jenisMutasi: 'Penyesuaian Masuk',
            rujukanTransaksi: 'TEST-SEED-SRV',
            keterangan: 'Seed sparepart test',
            idLokasiPenyimpanan: $lokasiPusat->id_lokasi
        );
        $stokAwal = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);

        // 1. Daftarkan 2 servis (Servis A & Servis B) untuk uji cross-service guard
        $this->post('/servis', [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_cabang' => $pusat->id_toko,
            'perangkat_baru_jenis' => 'Laptop',
            'perangkat_baru_merek' => 'Asus',
            'perangkat_baru_tipe' => 'ROG Test',
            'keluhan' => 'LCD Bergaris',
            'biaya_jasa' => 150000,
        ]);
        $servisA = Servis::where('keluhan', 'LCD Bergaris')->orderBy('id_servis', 'desc')->firstOrFail();

        $this->post('/servis', [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_cabang' => $pusat->id_toko,
            'id_perangkat' => $servisA->id_perangkat,
            'keluhan' => 'Service B',
            'biaya_jasa' => 50000,
        ]);
        $servisB = Servis::where('keluhan', 'Service B')->orderBy('id_servis', 'desc')->firstOrFail();

        // 2. Pemeriksaan & Rekomendasi pada Servis A
        $this->post("/servis/{$servisA->id_servis}/pemeriksaan", [
            'jenis_pemeriksaan' => 'Pemeriksaan Awal',
            'hasil_pemeriksaan' => 'Konektor LCD longgar / panel rusak',
            'diagnosis' => 'Perlu ganti panel LCD',
        ])->assertSessionHas('success');

        $pemeriksaan = PemeriksaanServis::where('id_servis', $servisA->id_servis)->firstOrFail();

        $this->post("/servis/pemeriksaan/{$pemeriksaan->id_pemeriksaan}/rekomendasi", [
            'uraian_rekomendasi' => 'Ganti Panel LCD Baru',
            'pilihan_pelanggan' => 'disetujui',
        ])->assertSessionHas('success');

        $rekomendasi = RekomendasiPerbaikan::where('id_pemeriksaan', $pemeriksaan->id_pemeriksaan)->firstOrFail();

        // Cross-service guard: Tindakan di Servis B tidak boleh merujuk Rekomendasi Servis A
        $this->post("/servis/{$servisB->id_servis}/tindakan", [
            'id_rekomendasi' => $rekomendasi->id_rekomendasi,
            'jenis_tindakan' => 'Test Cross',
            'uraian_tindakan' => 'Harus ditolak',
        ])->assertSessionHas('error');

        // 3. Estimasi v1 & v2 (UNIQUE nomor_versi per servis) + persetujuan pelanggan
        $this->post("/servis/{$servisA->id_servis}/estimasi", [
            'estimasi_waktu' => '2 Hari',
            'items' => [
                ['id_rekomendasi' => $rekomendasi->id_rekomendasi, 'jenis_biaya' => 'jasa', 'uraian' => 'Jasa Pasang', 'jumlah' => 1, 'harga_satuan' => 150000],
                ['id_barang' => $barang->id_barang, 'jenis_biaya' => 'sparepart', 'uraian' => $barang->nama_barang, 'jumlah' => 1, 'harga_satuan' => 500000],
            ],
        ])->assertSessionHas('success');

        $est = EstimasiServis::where('id_servis', $servisA->id_servis)->firstOrFail();
        $this->assertEquals(1, $est->nomor_versi);
        $this->assertEquals(650000, $est->total_estimasi);

        $this->post("/servis/estimasi/{$est->id_estimasi}/keputusan", [
            'keputusan_pelanggan' => 'setuju',
        ])->assertSessionHas('success');

        $detailEstSp = DetailEstimasiServis::where('id_estimasi', $est->id_estimasi)->where('jenis_biaya', 'sparepart')->firstOrFail();

        // 4. Kebutuhan & Pemakaian Sparepart (cabang berbeda & melebihi kuota harus ditolak)
        $this->post("/servis/{$servisA->id_servis}/kebutuhan-sparepart", [
            'id_barang' => $barang->id_barang,
            'id_detail_estimasi' => $detailEstSp->id_detail_estimasi,
            'jumlah_dibutuhkan' => 1,
            'jumlah_disetujui' => 1,
        ])->assertSessionHas('success');

        $keb = KebutuhanSparepartServis::where('id_servis', $servisA->id_servis)->firstOrFail();

        // Cross-cabang location harus ditolak
        $this->post("/servis/kebutuhan-sparepart/{$keb->id_kebutuhan_sparepart}/pakai", [
            'id_lokasi_asal' => $lokasiLain->id_lokasi,
            'jumlah_dipakai' => 1,
        ])->assertSessionHas('error');

        // Over-quantity harus ditolak
        $this->post("/servis/kebutuhan-sparepart/{$keb->id_kebutuhan_sparepart}/pakai", [
            'id_lokasi_asal' => $lokasiPusat->id_lokasi,
            'jumlah_dipakai' => 2,
        ])->assertSessionHas('error');

        // Pemakaian valid -> potong persediaan & catat mutasi_stok.id_pemakaian_sparepart
        $this->post("/servis/kebutuhan-sparepart/{$keb->id_kebutuhan_sparepart}/pakai", [
            'id_lokasi_asal' => $lokasiPusat->id_lokasi,
            'jumlah_dipakai' => 1,
        ])->assertSessionHas('success');

        $pemakaian = PemakaianSparepartServis::where('id_kebutuhan_sparepart', $keb->id_kebutuhan_sparepart)->firstOrFail();
        $mutasiSp = MutasiStok::where('id_pemakaian_sparepart', $pemakaian->id_pemakaian)->firstOrFail();
        $this->assertEquals(-1, $mutasiSp->jumlah);
        $this->assertEquals($stokAwal - 1, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi));

        // 5. Tindakan & Pemeriksaan Akhir
        $this->post("/servis/{$servisA->id_servis}/tindakan", [
            'id_rekomendasi' => $rekomendasi->id_rekomendasi,
            'jenis_tindakan' => 'Penggantian Panel',
            'uraian_tindakan' => 'Panel dipasang dan dirakit ulang',
            'hasil_tindakan' => 'Normal',
        ])->assertSessionHas('success');

        $this->post("/servis/{$servisA->id_servis}/pemeriksaan-akhir", [
            'hasil_pengujian' => 'Display normal, kecerahan OK',
            'status_kelulusan' => 'lulus',
        ])->assertSessionHas('success');

        // 6. Cross-service tagihan guard + Tagihan + Penyerahan sebelum lunas ditolak + Pembayaran + Penyerahan
        $this->post("/servis/{$servisB->id_servis}/tagihan", [
            'id_estimasi_disetujui' => $est->id_estimasi,
            'biaya_jasa' => 50000,
            'biaya_sparepart' => 0,
        ])->assertSessionHas('error');

        $this->post("/servis/{$servisA->id_servis}/tagihan", [
            'id_estimasi_disetujui' => $est->id_estimasi,
            'biaya_jasa' => 150000,
            'biaya_sparepart' => 500000,
        ])->assertSessionHas('success');

        $tagihan = TagihanServis::where('id_servis', $servisA->id_servis)->firstOrFail();
        $this->assertEquals(650000, $tagihan->total_tagihan);

        // Penyerahan unit sebelum bayar harus ditolak
        $this->post("/servis/{$servisA->id_servis}/penyerahan", [
            'nama_penerima' => 'Budi',
        ])->assertSessionHas('error');

        // Bayar tagihan
        $this->post("/servis/tagihan/{$tagihan->id_tagihan_servis}/bayar", [
            'metode_pembayaran' => 'Cash',
            'jumlah_diterima' => 700000,
        ])->assertSessionHas('success');

        $tagihan->refresh();
        $this->assertEquals('lunas', $tagihan->status_tagihan);
        $pembayaran = PembayaranServis::where('id_tagihan_servis', $tagihan->id_tagihan_servis)->firstOrFail();
        $this->assertEquals(50000, $pembayaran->kembalian);

        // Penyerahan unit setelah lunas berhasil
        $this->post("/servis/{$servisA->id_servis}/penyerahan", [
            'nama_penerima' => 'Budi',
            'kelengkapan_dikembalikan' => 'Unit + Charger',
            'cakupan_garansi' => 'Garansi LCD',
            'durasi_garansi' => '30 Hari',
            'durasi_hari' => 30,
        ])->assertSessionHas('success');

        $penyerahan = PenyerahanUnit::where('id_servis', $servisA->id_servis)->firstOrFail();
        $this->assertNotNull($penyerahan->tanggal_akhir_garansi);
    }

    public function test_transfer_opname_koreksi_and_pengguna_crud(): void
    {
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $gudang = User::where('role', 'gudang')->firstOrFail();

        $barang = Barang::firstOrFail();
        $pusat = Toko::getPusat();
        $cabangLain = Toko::where('id_toko', '!=', $pusat->id_toko)->firstOrFail();
        $lokasiPusat = LokasiPenyimpanan::where('id_cabang', $pusat->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $lokasiLain = LokasiPenyimpanan::where('id_cabang', $cabangLain->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();

        // Seed stok di pusat
        InventoryService::adjustStock(
            idBarang: $barang->id_barang,
            idToko: $pusat->id_toko,
            qtyDelta: 6,
            jenisMutasi: 'Penyesuaian Masuk',
            rujukanTransaksi: 'SEED-TRF-OPN',
            keterangan: 'Seed transfer & opname test',
            idLokasiPenyimpanan: $lokasiPusat->id_lokasi
        );

        $stokPusatAwal = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);
        $stokLainAwal = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiLain->id_lokasi);

        // 1. Transfer: ajukan -> kirim -> terima berselisih -> pemilik selesaikan
        $this->actingAs($gudang);
        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post('/stok/transfer', [
            'id_barang' => $barang->id_barang,
            'lokasi_asal' => $pusat->nama_toko,
            'lokasi_tujuan' => $cabangLain->nama_toko,
            'id_lokasi_asal' => $lokasiPusat->id_lokasi,
            'id_lokasi_tujuan' => $lokasiLain->id_lokasi,
            'jumlah_minta' => 5,
            'catatan' => 'Transfer uji',
        ])->assertSessionHas('success');

        $trf = TransferBarang::orderBy('created_at', 'desc')->firstOrFail();

        $this->post("/stok/transfer/{$trf->id_transfer}/kirim")->assertForbidden();
        $this->actingAs($gudang)->post("/stok/transfer/{$trf->id_transfer}/terima")->assertForbidden();
        $this->actingAs($gudang)->post("/stok/transfer/{$trf->id_transfer}/kirim", [
            'jumlah_kirim' => 5,
            'kurir' => 'Kurir Uji',
            'id_lokasi_asal' => $lokasiPusat->id_lokasi,
        ])->assertSessionHas('success');

        $this->assertEquals($stokPusatAwal - 5, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi));

        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post("/stok/transfer/{$trf->id_transfer}/terima", [
            'jumlah_terima_layak' => 4,
            'jumlah_rusak' => 1,
            'jumlah_kurang' => 0,
            'id_lokasi_tujuan' => $lokasiLain->id_lokasi,
        ])->assertSessionHas('success');

        $this->assertEquals($stokLainAwal + 4, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiLain->id_lokasi));
        $this->assertEquals(2, MutasiStok::where('id_transfer', $trf->id_transfer)->count());

        // Gudang tidak boleh menyelesaikan selisih
        $this->post("/stok/transfer/{$trf->id_transfer}/selesaikan-selisih", [
            'tindakan_penyelesaian' => 'Bypass',
            'alasan' => 'Bypass',
        ])->assertForbidden();

        $this->actingAs($pemilik);
        $this->post("/stok/transfer/{$trf->id_transfer}/selesaikan-selisih", [
            'tindakan_penyelesaian' => 'Klaim ekspedisi',
            'alasan' => '1 unit rusak saat transit',
        ])->assertSessionHas('success');

        // 2. Stock Opname + Koreksi Persediaan
        $stokSaatIni = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);
        $this->post('/stok/opname', [
            'id_barang' => $barang->id_barang,
            'lokasi' => $pusat->nama_toko,
            'id_lokasi' => $lokasiPusat->id_lokasi,
            'periode' => '2026-12',
            'stok_fisik' => $stokSaatIni + 2,
            'alasan' => 'Ditemukan 2 unit cadangan',
        ])->assertSessionHas('success');

        $opn = StockOpname::orderBy('created_at', 'desc')->firstOrFail();
        $kor = KoreksiPersediaan::where('id_opname', $opn->id_opname)->firstOrFail();
        $this->assertEquals('menunggu_persetujuan', $kor->status);

        $this->post("/stok/opname/{$opn->id_opname}/konfirmasi", [
            'keputusan' => 'setujui',
            'catatan' => 'Disetujui pemilik',
        ])->assertSessionHas('success');

        $kor->refresh();
        $this->assertEquals('diterapkan', $kor->status);
        $this->assertNotNull(MutasiStok::where('id_koreksi', $kor->id_koreksi)->first());
        $this->assertEquals($stokSaatIni + 2, InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi));

        // 3. Pengguna CRUD
        $this->actingAs($gudang);
        $this->post('/pengguna', [
            'username' => 'user_illegal',
            'password' => 'secret123',
            'role' => 'gudang',
        ])->assertForbidden();

        $this->actingAs($pemilik);
        $this->post('/pengguna', [
            'username' => 'kasir_baru_test',
            'password' => 'secret123',
            'role' => 'penjualan',
            'id_cabang' => 'KOTAGEDE',
        ])->assertSessionHas('success');

        $newUser = DB::table('pengguna')->where('username', 'kasir_baru_test')->first();
        $this->assertNotNull($newUser);

        $this->put("/pengguna/{$newUser->id_pengguna}", [
            'username' => 'kasir_baru_test',
            'role' => 'service',
            'id_cabang' => 'KOTAGEDE',
        ])->assertSessionHas('success');

        $this->delete("/pengguna/{$newUser->id_pengguna}")->assertSessionHas('success');
    }

    public function test_pengguna_and_laporan_routes_respond_ok(): void
    {
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $this->actingAs($pemilik);

        $this->get('/pengguna')->assertStatus(200);
        $this->get('/pelanggan')->assertStatus(200);
        $this->get('/lokasi')->assertStatus(200);
        $this->get('/stok')->assertStatus(200);
        $this->get('/pengadaan')->assertStatus(200);
        $this->get('/mutasi-stok')->assertStatus(200);
        $this->get('/penjualan')->assertStatus(200);
        $this->get('/penjualan?tab=tagihan-servis')->assertStatus(200);
        $this->get('/servis')->assertStatus(200);
        $this->get('/servis/riwayat')->assertStatus(200);
        $this->get('/laporan/penjualan')->assertStatus(200);
        $this->get('/laporan/pembelian')->assertStatus(200);
        $this->get('/laporan/servis')->assertStatus(200);
        $this->get('/laporan/stok')->assertStatus(200);
    }

    public function test_servis_revision_reapproval_qc_loop_kasir_forward_and_riwayat(): void
    {
        $teknisi = User::where('role', 'service')->firstOrFail();
        $kasir = User::where('role', 'penjualan')->firstOrFail();
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $pelanggan = Pelanggan::firstOrFail();
        $pusat = Toko::getPusat();

        $this->actingAs($teknisi);

        // 1. Daftarkan servis baru
        $this->post('/servis', [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_cabang' => $pusat->id_toko,
            'perangkat_baru_jenis' => 'Laptop',
            'perangkat_baru_merek' => 'Lenovo',
            'perangkat_baru_tipe' => 'ThinkPad T14',
            'perangkat_baru_sn' => 'SN-T14-TEST-001',
            'keluhan' => 'Mati Total Test SRS',
            'biaya_jasa' => 120000,
        ])->assertSessionHas('success');

        $servis = Servis::where('keluhan', 'Mati Total Test SRS')->orderBy('id_servis', 'desc')->firstOrFail();

        // 2. Estimasi v1 -> disetujui -> ubah estimasi v2 (harus menahan tindakan sampai v2 disetujui)
        $this->post("/servis/{$servis->id_servis}/estimasi", [
            'estimasi_waktu' => '1 Hari',
            'items' => [
                ['jenis_biaya' => 'jasa', 'uraian' => 'Jasa Cek & Perbaikan v1', 'jumlah' => 1, 'harga_satuan' => 120000],
            ],
        ])->assertSessionHas('success');

        $estV1 = EstimasiServis::where('id_servis', $servis->id_servis)->where('nomor_versi', 1)->firstOrFail();
        $this->post("/servis/estimasi/{$estV1->id_estimasi}/keputusan", ['keputusan_pelanggan' => 'setuju'])->assertSessionHas('success');

        $this->post("/servis/{$servis->id_servis}/estimasi", [
            'versi_acuan' => 1,
            'estimasi_waktu' => '2 Hari',
            'items' => [
                ['jenis_biaya' => 'jasa', 'uraian' => 'Ganti IC Power + Reball', 'jumlah' => 1, 'harga_satuan' => 350000],
            ],
        ])->assertSessionHas('success');

        $estV1->refresh();
        $this->assertEquals('direvisi', $estV1->status_estimasi);

        $estV2 = EstimasiServis::where('id_servis', $servis->id_servis)->where('nomor_versi', 2)->firstOrFail();
        $this->assertEquals('diajukan', $estV2->status_estimasi);

        // Tindakan harus ditolak sebelum estimasi v2 disetujui ulang (FR-SRV-03)
        $this->post("/servis/{$servis->id_servis}/tindakan", [
            'jenis_tindakan' => 'Solder IC',
            'uraian_tindakan' => 'Dikerjakan sebelum persetujuan ulang',
        ])->assertSessionHas('error');

        // Pelanggan menyetujui estimasi v2 -> tindakan sekarang diizinkan
        $this->post("/servis/estimasi/{$estV2->id_estimasi}/keputusan", ['keputusan_pelanggan' => 'setuju'])->assertSessionHas('success');
        $this->post("/servis/{$servis->id_servis}/tindakan", [
            'jenis_tindakan' => 'Solder IC',
            'uraian_tindakan' => 'Penggantian IC Power selesai',
            'hasil_tindakan' => 'Unit menyala normal',
        ])->assertSessionHas('success');

        // 3. Pemeriksaan Akhir (QC): Belum Lulus -> kembali ke Dikerjakan; Lulus -> Selesai Dikerjakan (FR-SRV-05)
        $this->post("/servis/{$servis->id_servis}/pemeriksaan-akhir", [
            'hasil_pengujian' => 'Port USB masih belum terbaca',
            'status_kelulusan' => 'tidak_lulus',
        ])->assertSessionHas('success');
        $servis->refresh();
        $this->assertEquals('Dikerjakan', $servis->status_servis);

        // Tidak boleh teruskan ke kasir sebelum lulus QC
        $this->post("/servis/{$servis->id_servis}/teruskan-kasir")->assertSessionHas('error');

        $this->post("/servis/{$servis->id_servis}/pemeriksaan-akhir", [
            'hasil_pengujian' => 'Semua fungsi & port USB normal',
            'status_kelulusan' => 'lulus',
        ])->assertSessionHas('success');
        $servis->refresh();
        $this->assertEquals('Selesai Dikerjakan', $servis->status_servis);

        // 4. Nota Hasil Servis & Teruskan ke Kasir (FR-SRV-06)
        $this->get("/servis/{$servis->id_servis}/nota")->assertStatus(200);
        $this->post("/servis/{$servis->id_servis}/teruskan-kasir")->assertSessionHas('success');

        $tagihan = TagihanServis::where('id_servis', $servis->id_servis)->firstOrFail();
        $this->assertEquals('belum_dibayar', $tagihan->status_tagihan);
        $this->assertEquals(350000, (float) $tagihan->total_tagihan);

        // 5. Kasir membayar tagihan di modul Penjualan -> status servis menjadi Siap Diserahkan (FR-PJL-06)
        $this->actingAs($kasir);
        $this->get('/penjualan?tab=tagihan-servis&servis_search=' . urlencode($servis->nomor_servis))->assertStatus(200);
        $this->post("/servis/tagihan/{$tagihan->id_tagihan_servis}/bayar", [
            'metode_pembayaran' => 'QRIS',
            'jumlah_diterima' => 350000,
        ])->assertSessionHas('success');

        $tagihan->refresh();
        $servis->refresh();
        $this->assertEquals('lunas', $tagihan->status_tagihan);
        $this->assertEquals('Siap Diserahkan', $servis->status_servis);

        // 6. Serah Terima Unit & perhitungan tanggal berakhir garansi dari tanggal penyerahan (FR-SRV-07)
        $this->actingAs($teknisi);
        $this->post("/servis/{$servis->id_servis}/penyerahan", [
            'nama_penerima' => $pelanggan->nama_pelanggan,
            'waktu_penyerahan' => '2026-12-01 14:30:00',
            'kelengkapan_dikembalikan' => 'Unit Laptop + Adaptor',
            'cakupan_garansi' => 'Garansi IC Power',
            'durasi_garansi' => '30 Hari',
            'durasi_hari' => 30,
        ])->assertSessionHas('success');

        $servis->refresh();
        $penyerahan = PenyerahanUnit::where('id_servis', $servis->id_servis)->firstOrFail();
        $this->assertEquals('Diserahkan', $servis->status_servis);
        $this->assertEquals('2026-12-31', $penyerahan->tanggal_akhir_garansi->format('Y-m-d'));

        // 7. Cari kembali di Riwayat Servis (FR-SRV-08) oleh Teknisi & Pemilik
        $this->get('/servis/riwayat?search=' . urlencode($servis->nomor_servis))->assertStatus(200);
        $this->get('/servis/riwayat?search=' . urlencode('ThinkPad T14'))->assertStatus(200);
        $this->actingAs($pemilik);
        $this->get('/servis/riwayat?search=' . urlencode('SN-T14-TEST-001'))->assertStatus(200);
    }

    public function test_penjualan_diskon_rbac_and_aggregated_stock_guard(): void
    {
        $kasir = User::where('role', 'penjualan')->firstOrFail();
        $pemilik = User::where('role', 'pemilik')->firstOrFail();
        $pusat = Toko::getPusat();
        $lokasiPusat = LokasiPenyimpanan::where('id_cabang', $pusat->id_toko)->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $barang = Barang::firstOrFail();

        // 1. Kasir tidak boleh tambah atau toggle diskon (FR-PJL-03)
        $this->actingAs($kasir);
        $this->post('/penjualan/diskon', [
            'nama_diskon' => 'Diskon Ilegal Kasir',
            'jenis_diskon' => 'nominal',
            'nilai_diskon' => 5000,
        ])->assertSessionHas('error');

        $existingDiskon = DB::table('ketentuan_diskon')->first();
        if ($existingDiskon) {
            $this->post("/penjualan/diskon/{$existingDiskon->id_diskon}/toggle")->assertSessionHas('error');
        }

        // Pemilik berhak tambah & toggle diskon
        $this->actingAs($pemilik);
        $this->post('/penjualan/diskon', [
            'nama_diskon' => 'Promo Resmi Pemilik',
            'jenis_diskon' => 'nominal',
            'nilai_diskon' => 10000,
        ])->assertSessionHas('success');

        $promo = DB::table('ketentuan_diskon')->where('nama_diskon', 'Promo Resmi Pemilik')->firstOrFail();
        $this->post("/penjualan/diskon/{$promo->id_diskon}/toggle")->assertSessionHas('success');

        // 2. Uji agregasi cek stok pada 2 baris barang+lokasi yang sama dalam 1 keranjang (FR-PJL-02)
        $this->actingAs($kasir);
        $stokSaatIni = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasiPusat->id_lokasi);
        $delta = 2 - $stokSaatIni;
        if ($delta !== 0) {
            InventoryService::adjustStock(
                idBarang: $barang->id_barang,
                idToko: $pusat->id_toko,
                qtyDelta: $delta,
                jenisMutasi: $delta > 0 ? 'Penyesuaian Masuk' : 'Penyesuaian Keluar',
                rujukanTransaksi: 'TEST-STOCK-EXACT-2',
                keterangan: 'Set exact stock 2',
                idLokasiPenyimpanan: $lokasiPusat->id_lokasi
            );
        }

        // Stok tepat 2, kirim 2 baris masing-masing qty 2 (total 4) -> harus ditolak server
        $this->post('/penjualan', [
            'id_cabang' => $pusat->id_toko,
            'metode_pembayaran' => 'Tunai',
            'jumlah_diterima' => 1000000,
            'items' => [
                ['id_barang' => $barang->id_barang, 'id_lokasi_asal' => $lokasiPusat->id_lokasi, 'jumlah' => 2, 'harga_satuan' => 100000],
                ['id_barang' => $barang->id_barang, 'id_lokasi_asal' => $lokasiPusat->id_lokasi, 'jumlah' => 2, 'harga_satuan' => 100000],
            ],
        ])->assertSessionHas('error');
    }

    public function test_surat_jalan_transfer_bertahap_dan_supplier(): void
    {
        Storage::fake('local');
        $owner = User::whereRole('pemilik')->firstOrFail();
        $warehouse = User::whereRole('gudang')->firstOrFail();
        $cashier = User::whereRole('penjualan')->firstOrFail();
        $barang = Barang::firstOrFail();
        $asal = LokasiPenyimpanan::where('id_cabang', 'BANTUL')->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $tujuan = LokasiPenyimpanan::where('id_cabang', 'KOTAGEDE')->where('kode_lokasi', 'like', '%-GDG')->firstOrFail();
        $this->actingAs($owner)->post('/pengadaan/po', [
            'id_supplier' => DB::table('supplier')->value('id_supplier'),
            'tanggal_pembelian' => today()->toDateString(),
            'catatan' => 'Uji surat jalan',
            'items' => [['id_barang' => $barang->id_barang, 'jumlah' => 3, 'harga_beli' => 50000]],
        ])->assertSessionHas('success');
        $po = Pembelian::where('catatan', 'Uji surat jalan')->firstOrFail();
        $this->actingAs($warehouse)->post('/pengadaan/penerimaan', [
            'id_pembelian' => $po->id_pembelian,
            'id_barang' => $barang->id_barang,
            'jumlah_datang' => 3,
            'jumlah_layak' => 3,
            'kondisi_barang' => 'Baik',
            'lokasi_penerimaan' => 'Cabang Bantul (Pusat)',
            'id_lokasi_penyimpanan' => $asal->id_lokasi,
        ])->assertSessionHas('success');
        $receipt = PenerimaanBarang::where('id_pembelian', $po->id_pembelian)->firstOrFail();
        $supplierUrl = "/surat-jalan/supplier/{$receipt->id_penerimaan}";
        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post('/stok/transfer', [
            'id_barang' => $barang->id_barang,
            'lokasi_asal' => 'Cabang Bantul (Pusat)',
            'lokasi_tujuan' => 'Cabang Kotagede',
            'id_lokasi_asal' => $asal->id_lokasi,
            'id_lokasi_tujuan' => $tujuan->id_lokasi,
            'jumlah_minta' => 3,
            'catatan' => 'Uji surat jalan',
        ])->assertSessionHas('success');
        $transfer = TransferBarang::where('catatan', 'Uji surat jalan')->firstOrFail();
        $url = "/stok/transfer/{$transfer->id_transfer}";
        $this->actingAs($warehouse)->post("$url/kirim", ['jumlah_kirim' => 1])->assertSessionHasErrors('kurir');
        // Reproduksi permintaan lama dengan nama tujuan Kotagede tetapi rak tujuan Bantul.
        $transfer->update(['id_cabang_tujuan' => 'BANTUL', 'id_lokasi_tujuan' => $asal->id_lokasi]);
        $first = ['kurir' => 'Dimas & Raka', 'jumlah_kirim' => 1, 'id_lokasi_asal' => $asal->id_lokasi];
        $this->actingAs($warehouse)->post("$url/kirim", $first + ['id_lokasi_tujuan' => $asal->id_lokasi])->assertSessionHasErrors('pengiriman');
        $this->assertEquals(0, $transfer->refresh()->jumlah_kirim);
        $this->post("$url/kirim", $first + ['id_lokasi_tujuan' => $tujuan->id_lokasi])->assertSessionHas('success');
        $this->assertSame('KOTAGEDE', $transfer->refresh()->id_cabang_tujuan);
        $this->assertSame($tujuan->id_lokasi, $transfer->id_lokasi_tujuan);
        $this->post("$url/kirim", ['kurir' => 'Duplikat', 'jumlah_kirim' => 1])->assertSessionHasErrors('pengiriman');
        $this->post("$url/kirim", ['kurir' => 'Siti', 'jumlah_kirim' => 2, 'terkirim_sebelumnya' => 1])->assertSessionHas('success');
        $this->assertEquals(3, $transfer->refresh()->jumlah_kirim);
        $docs = SuratJalan::whereIn('pengiriman_id', DB::table('pengiriman_transfer')->where('id_transfer', $transfer->id_transfer)->select('id'))->orderBy('id')->get();
        $this->assertCount(2, $docs);
        $this->assertNotSame($docs[0]->nomor, $docs[1]->nomor);
        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post("$url/terima", ['jumlah_terima_layak' => 3, 'total_kirim' => 3, 'id_lokasi_tujuan' => $tujuan->id_lokasi])->assertSessionHas('success');
        $this->get("/surat-jalan/{$docs[0]->id}/unduh")->assertNotFound();
        $this->actingAs($warehouse);

        $snapshot = static function () {
            return collect(['pembelian', 'detail_pembelian', 'penerimaan_barang', 'transfer_barang', 'pengiriman_transfer',
                'barang', 'stok_per_toko', 'persediaan_lokasi', 'mutasi_stok'])
                ->mapWithKeys(fn ($table) => [$table => DB::table($table)->get()->toJson()])->all();
        };
        $before = $snapshot();
        foreach ($docs as $i => $doc) {
            $response = $this->get("/surat-jalan/{$doc->id}/unduh")->assertDownload($doc->nomor.'.docx');
            $this->assertStringStartsWith('PK', $response->getContent());
            $path = storage_path('framework/testing/'.uniqid('sj-').'.zip');
            file_put_contents($path, $response->getContent());
            try {
                $zip = new \PharData($path);
                $xml = new \DOMDocument();
                $this->assertTrue($xml->loadXML($zip['word/document.xml']->getContent()));
                $xpath = new \DOMXPath($xml);
                $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');
                $this->assertEquals($i + 1, $xpath->evaluate('string(//w:tbl[2]/w:tr[2]/w:tc[3]//w:t)'));
                foreach ([$doc->nomor, $transfer->id_transfer, 'Bantul', 'Kotagede', $barang->nama_barang,
                    $i ? 'Siti' : 'Dimas & Raka', 'Pengirim', 'Penerima'] as $text) {
                    $this->assertStringContainsString($text, $xml->textContent);
                }
                unset($zip);
            } finally {
                \Phar::unlinkArchive($path);
            }
        }

        $supplier = ['nomor' => 'SJ/SUP/123'];
        $temp = tmpfile();
        $path = stream_get_meta_data($temp)['uri'];
        file_put_contents($path, 'bukan PDF');
        $this->post($supplierUrl, $supplier + ['lampiran' => new UploadedFile($path, 'palsu.pdf', 'application/pdf', null, true)])->assertSessionHasErrors('lampiran');
        $this->post($supplierUrl, $supplier + ['lampiran' => UploadedFile::fake()->create('besar.png', 5121, 'image/png')])->assertSessionHasErrors('lampiran');
        $bytes = "%PDF-1.4\n%Contoh penerimaan supplier\n%%EOF";
        file_put_contents($path, $bytes);
        $this->post($supplierUrl, $supplier + ['lampiran' => new UploadedFile($path, 'salah.png', 'image/png', null, true)])
            ->assertSessionHasErrors('lampiran');
        $this->post($supplierUrl, $supplier)->assertSessionHas('success');
        $this->post($supplierUrl, $supplier + ['lampiran' => new UploadedFile($path, 'asli.pdf', 'application/pdf', null, true)])->assertSessionHas('success');
        $supplierDoc = SuratJalan::where('id_penerimaan', $receipt->id_penerimaan)->firstOrFail();
        Storage::disk('local')->assertExists($supplierDoc->path);
        $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request())];
        $this->get('/pengadaan?tab=penerimaan&search='.$po->id_pembelian, $headers)
            ->assertOk()
            ->assertJsonPath("props.suratSupplier.{$receipt->id_penerimaan}.nomor", $supplierDoc->nomor)
            ->assertJsonMissingPath("props.suratSupplier.{$receipt->id_penerimaan}.path");
        $this->get('/stok?tab=transfer', $headers)
            ->assertOk()->assertJsonCount(2, "props.pengiriman.{$transfer->id_transfer}");
        $this->assertSame($bytes, $this->get("/surat-jalan/{$supplierDoc->id}/unduh")->assertDownload('asli.pdf')->streamedContent());
        $this->actingAs($cashier)->post($supplierUrl, $supplier)->assertForbidden();
        $this->get('/stok?tab=transfer', $headers)->assertOk()->assertJsonCount(0, 'props.pengiriman');
        $this->get('/pengadaan?tab=penerimaan', $headers)->assertOk()->assertJsonCount(0, 'props.suratSupplier');
        foreach ([$docs[0], $supplierDoc] as $doc) {
            $link = "/surat-jalan/{$doc->id}";
            $this->actingAs($cashier)->get("$link/unduh")->assertForbidden();
            $this->delete($link)->assertForbidden();
            $this->actingAs($owner)->delete("$link/permanen")->assertNotFound();
            $this->actingAs($warehouse)->delete($link)->assertSessionHas('success');
            $this->assertSoftDeleted($doc);
            $tab = $doc->path ? '/pengadaan?tab=penerimaan' : '/stok?tab=transfer';
            $this->get($tab, $headers)->assertOk()
                ->assertJsonPath('props.sampahSurat.0.nomor', $doc->nomor)
                ->assertJsonPath('props.sampahSurat.0.rujukan', $doc->path ? $receipt->id_penerimaan : $transfer->id_transfer);
            $this->get("$link/unduh")->assertNotFound();
            $this->delete("$link/permanen")->assertForbidden();
            $this->actingAs($cashier)->post("$link/pulihkan")->assertForbidden();
            $this->actingAs($warehouse)->post("$link/pulihkan")->assertSessionHas('success');
            $this->assertSame($doc->nomor, $doc->fresh()->nomor);
            $again = $this->get("$link/unduh")->assertOk();
            if ($doc->path) {
                $this->assertSame($bytes, $again->streamedContent());
            } else {
                $again->assertDownload($doc->nomor.'.docx');
            }
            $this->delete($link)->assertSessionHas('success');
            $this->actingAs($owner)->delete("$link/permanen")->assertSessionHas('success');
            $this->assertDatabaseMissing('surat_jalan', ['id' => $doc->id]);
            $this->get("$link/unduh")->assertNotFound();
        }
        Storage::disk('local')->assertMissing($supplierDoc->path);
        $this->get("/surat-jalan/{$docs[1]->id}/unduh")->assertOk();
        foreach (['jpg', 'png'] as $ext) {
            $image = UploadedFile::fake()->image("contoh.$ext", 30, 20);
            $this->post($supplierUrl, $supplier + ['lampiran' => $image])->assertSessionHas('success');
            $doc = SuratJalan::where('id_penerimaan', $receipt->id_penerimaan)->firstOrFail();
            $this->assertSame($image->get(), $this->get("/surat-jalan/{$doc->id}/unduh")->streamedContent());
            $this->delete("/surat-jalan/{$doc->id}")->assertSessionHas('success');
            $this->delete("/surat-jalan/{$doc->id}/permanen")->assertSessionHas('success');
            Storage::disk('local')->assertMissing($doc->path);
        }
        $this->assertSame($before, $snapshot());
    }

    public function test_distribusi_internal_dua_cabang_dan_saldo_awal(): void
    {
        $gudang = User::whereRole('gudang')->firstOrFail();
        $pemilik = User::whereRole('pemilik')->firstOrFail();
        $this->actingAs($gudang)->post('/barang', [
            'id_barang' => 'BRG-TEST-DISTRIBUSI', 'nama_barang' => 'Laptop distribusi',
            'harga_beli' => 50000, 'harga_jual' => 60000, 'stok_gudang' => 10, 'stok_minimum' => 3,
        ])->assertSessionHas('success');
        $barang = 'BRG-TEST-DISTRIBUSI';
        $rack = DB::table('lokasi_penyimpanan')->where('is_active', 1)->pluck('id_lokasi', 'kode_lokasi');
        $balance = fn ($code) => InventoryService::getStokByLokasiPenyimpanan($barang, $rack[$code]);
        $this->assertSame(10, $balance('BTL-GDG'));
        InventoryService::adjustStock($barang, 'KOTAGEDE', 10, 'Masuk', 'TEST', 'Stok awal Kotagede');
        $this->assertSame(10, $balance('KTG-GDG'));
        foreach (['BANTUL' => 'BTL', 'KOTAGEDE' => 'KTG'] as $branch => $code) {
            foreach (['GDG', 'R01', 'R02', 'R03', 'R04'] as $suffix) {
                $this->assertArrayHasKey("$code-$suffix", $rack);
            }
            $payload = [
                'key' => (string) \Illuminate\Support\Str::uuid(),
                'id_barang' => $barang, 'jumlah' => 8,
                'asal' => $rack["$code-GDG"], 'tujuan' => $rack["$code-R01"],
            ];
            $this->actingAs(User::whereRole('penjualan')->firstOrFail())->post('/stok/distribusi', $payload)->assertForbidden();
            $this->actingAs(User::whereRole('gudang')->where('id_cabang', $branch)->firstOrFail());
            $this->post('/stok/distribusi', array_replace($payload, ['tujuan' => $payload['asal']]))->assertSessionHasErrors('asal');
            $this->post('/stok/distribusi', array_replace($payload, ['tujuan' => $rack[$code === 'BTL' ? 'KTG-R01' : 'BTL-R01']]))->assertForbidden();
            $this->post('/stok/distribusi', array_replace($payload, ['jumlah' => 11]))->assertSessionHasErrors('jumlah');
            $this->assertSame(10, $balance("$code-GDG"));
            $this->post('/stok/distribusi', $payload)->assertSessionHas('success');
            $this->post('/stok/distribusi', $payload)->assertSessionHasErrors('key');
            $this->assertSame(2, $balance("$code-GDG"));
            $this->assertSame(8, $balance("$code-R01"));
            $this->assertSame(10, InventoryService::getStokLokasi($barang, $branch));
            $this->assertEquals(20, Barang::findOrFail($barang)->total_stok);
            $this->assertFalse(InventoryService::stokKritisCabang($branch)->where('b.id_barang', $barang)->exists());
            $mutasi = DB::table('mutasi_stok')->where('rujukan_transaksi', 'DIS-'.$payload['key'])->get();
            $this->assertCount(2, $mutasi);
            $this->assertEquals(0, $mutasi->sum('jumlah'));
            $this->assertSame($payload['asal'], $mutasi->first()->id_lokasi_asal);
            $this->assertSame($payload['tujuan'], $mutasi->first()->id_lokasi_tujuan);
            $this->actingAs($pemilik)->post('/stok/distribusi', [
                'key' => (string) \Illuminate\Support\Str::uuid(), 'id_barang' => $barang, 'jumlah' => 2,
                'asal' => $payload['tujuan'], 'tujuan' => $rack["$code-R04"],
            ])->assertSessionHas('success');
            $this->assertSame(6, $balance("$code-R01"));
            $this->assertSame(2, $balance("$code-R04"));
            $this->post('/lokasi/penyimpanan/'.$rack["$code-R04"].'/toggle')->assertSessionHasErrors('is_active');
        }

        // Transfer balik sesudah distribusi. Pastikan hanya rak yang dipilih berubah.
        $this->actingAs($gudang)->post('/stok/transfer', [
            'id_barang' => $barang, 'jumlah_minta' => 2,
            'lokasi_asal' => 'Cabang Kotagede', 'lokasi_tujuan' => 'Cabang Bantul (Pusat)',
            'id_lokasi_asal' => $rack['KTG-R01'], 'id_lokasi_tujuan' => $rack['BTL-R01'],
        ])->assertSessionHas('success');
        $id = TransferBarang::where('id_barang', $barang)->firstOrFail()->id_transfer;
        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post("/stok/transfer/$id/kirim", ['jumlah_kirim' => 2, 'kurir' => 'Kurir Uji'])->assertSessionHas('success');
        $this->assertSame(4, $balance('KTG-R01'));
        $this->assertSame(6, $balance('BTL-R01'));
        $this->actingAs($gudang)->post("/stok/transfer/$id/terima", ['jumlah_terima_layak' => 2])->assertSessionHas('success');
        $this->assertSame(8, $balance('BTL-R01'));
        $this->assertSame(2, $balance('BTL-GDG'));
        $this->assertSame(2, $balance('KTG-GDG'));
        $this->assertEquals(20, Barang::findOrFail($barang)->total_stok);
    }

    public function test_notifikasi_antar_role_dan_etalase_kedua_cabang(): void
    {
        $this->getJson('/notifikasi')->assertUnauthorized();
        $gudang = User::whereRole('gudang')->firstOrFail();
        $kasir = User::whereRole('penjualan')->firstOrFail();
        $barang = 'BRG-UJI-ETL';
        $last = DB::table('notifikasi_operasional')->max('id') ?? 0;
        $this->actingAs($gudang)->post('/barang', [
            'id_barang' => $barang, 'nama_barang' => 'Keyboard Etalase', 'harga_beli' => 10,
            'harga_jual' => 15, 'stok_gudang' => 5,
        ])->assertSessionHas('success');
        $created = DB::table('notifikasi_operasional')->where('id', '>', $last)->get();
        $this->assertCount(User::count(), $created);
        foreach (User::all() as $user) {
            $notice = $created->firstWhere('id_pengguna', $user->id_pengguna);
            $this->assertStringContainsString('Keyboard Etalase', $notice->pesan);
            $this->actingAs($user)->getJson('/notifikasi')->assertOk()
                ->assertJsonPath('items.0.id', $notice->id)->assertJsonPath('items.0.dibaca_at', null);
        }
        $id = $created->firstWhere('id_pengguna', $kasir->id_pengguna)->id;
        $this->actingAs($gudang)->postJson('/notifikasi/baca', ['id' => $id])->assertNotFound();
        $this->actingAs($kasir)->postJson('/notifikasi/baca', ['id' => $id])->assertNoContent();
        $this->assertNotNull(DB::table('notifikasi_operasional')->where('id', $id)->value('dibaca_at'));
        $this->assertNull(DB::table('notifikasi_operasional')->where('id', $created->firstWhere('id_pengguna', $gudang->id_pengguna)->id)->value('dibaca_at'));
        $loc = DB::table('lokasi_penyimpanan')->pluck('id_lokasi', 'kode_lokasi');
        InventoryService::adjustStock($barang, 'KOTAGEDE', 5, 'Masuk', 'TEST', 'Saldo Kotagede');
        foreach (['BTL', 'KTG'] as $code) {
            $branch = $code === 'BTL' ? 'BANTUL' : 'KOTAGEDE';
            $local = User::where('id_cabang', $branch)->get()->keyBy('role');
            $payload = [
                'key' => (string) \Illuminate\Support\Str::uuid(), 'id_barang' => $barang,
                'asal' => $loc["$code-GDG"], 'tujuan' => $loc["$code-ETL"], 'jumlah' => 3,
            ];
            $this->actingAs($local['gudang'])->post('/stok/distribusi', $payload)->assertSessionHas('success');
            $this->assertSame(3, InventoryService::getStokByLokasiPenyimpanan($barang, $payload['tujuan']));
            $this->assertSame(2, InventoryService::getStokByLokasiPenyimpanan($barang, $payload['asal']));
            $this->assertEquals(10, Barang::findOrFail($barang)->total_stok);
            $count = DB::table('notifikasi_operasional')->count();
            $this->post('/stok/distribusi', $payload)->assertSessionHasErrors('key');
            $this->assertEquals($count, DB::table('notifikasi_operasional')->count());
            $this->actingAs($local['penjualan'])->getJson('/notifikasi')->assertOk()->assertJsonPath('items.0.pesan',
                "Distribusi 3 Pcs Keyboard Etalase dari $code-GDG ke $code-ETL.");
        }
        $latest = $this->getJson('/notifikasi')->json('items.0.id');
        $this->postJson('/notifikasi/baca', ['id' => $latest, 'semua' => true])->assertNoContent();
        $this->getJson('/notifikasi')->assertJsonPath('unread', 0);
        $this->actingAs($local['gudang'])->post('/stok/transfer', [
            'id_barang' => $barang, 'jumlah_minta' => 1, 'lokasi_asal' => 'Bantul', 'lokasi_tujuan' => 'Kotagede',
            'id_lokasi_asal' => $loc['BTL-ETL'], 'id_lokasi_tujuan' => $loc['KTG-ETL'],
        ])->assertSessionHas('success');
        $transfer = TransferBarang::where('id_barang', $barang)->firstOrFail();
        $this->actingAs($gudang)->post("/stok/transfer/{$transfer->id_transfer}/kirim", ['kurir' => 'Uji', 'jumlah_kirim' => 1])->assertSessionHas('success');
        $this->actingAs(User::where('username', 'gudang_kotagede')->firstOrFail())->post("/stok/transfer/{$transfer->id_transfer}/terima", ['jumlah_terima_layak' => 1])->assertSessionHas('success');
        $notices = $this->actingAs($local['penjualan'])->getJson('/notifikasi')->assertJsonPath('unread', 3)->json('items');
        foreach (['Diterima layak', 'Dikirim', 'Diminta'] as $i => $step) {
            foreach ([$step, 'Bantul', 'Kotagede', $transfer->id_transfer] as $text) {
                $this->assertStringContainsString($text, $notices[$i]['pesan']);
            }
        }

        $this->post('/penjualan', [
            'id_cabang' => 'KOTAGEDE', 'metode_pembayaran' => 'Tunai', 'jumlah_diterima' => 15,
            'items' => [['id_barang' => $barang, 'id_lokasi_asal' => $loc['KTG-ETL'], 'jumlah' => 1, 'harga_satuan' => 15]],
        ])->assertSessionHas('success');
        $this->assertSame(3, InventoryService::getStokByLokasiPenyimpanan($barang, $loc['KTG-ETL']));
        $this->assertSame(2, InventoryService::getStokByLokasiPenyimpanan($barang, $loc['KTG-GDG']));
        $this->assertSame(2, InventoryService::getStokByLokasiPenyimpanan($barang, $loc['BTL-ETL']));
        $sale = $this->actingAs($local['gudang'])->getJson('/notifikasi')->json('items.0');
        $this->assertSame('Penjualan', $sale['modul']);
        $this->assertStringContainsString('Kotagede', $sale['pesan']);
    }
}
