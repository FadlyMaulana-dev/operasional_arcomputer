<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class KebutuhanServisTest extends TestCase
{
    private const URL = '/servis/SRV-001/kebutuhan-sparepart';
    private const DATA = ['id_detail_estimasi' => 'D', 'id_barang' => 'SSD', 'jumlah_dibutuhkan' => 2, 'jumlah_disetujui' => 2];

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        DB::unprepared(<<<'SQL'
            CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_active INTEGER, is_pusat INTEGER);
            INSERT INTO toko VALUES ('B','Bantul',1,1),('K','Kotagede',1,0);
            CREATE TABLE pengguna (id_pengguna TEXT, role TEXT, id_cabang TEXT);
            INSERT INTO pengguna VALUES ('T','service','K'),('G','gudang','K'),('P','gudang','B');
            CREATE TABLE notifikasi_operasional (id_pengguna TEXT, modul TEXT, pelaku TEXT, pesan TEXT, created_at TEXT);
            CREATE TABLE servis (id_servis TEXT, nomor_servis TEXT, id_cabang TEXT);
            INSERT INTO servis VALUES ('SRV-001','SRV-001','K');
            CREATE TABLE estimasi_servis (id_estimasi TEXT, id_servis TEXT, nomor_versi INTEGER, status_estimasi TEXT);
            INSERT INTO estimasi_servis VALUES ('E','SRV-001',3,'disetujui');
            CREATE TABLE detail_estimasi_servis (id_detail_estimasi TEXT, id_estimasi TEXT, jenis_biaya TEXT, id_barang TEXT, jumlah INTEGER);
            INSERT INTO detail_estimasi_servis VALUES ('D','E','sparepart','SSD',2);
            CREATE TABLE barang (id_barang TEXT);
            INSERT INTO barang VALUES ('SSD');
            CREATE TABLE lokasi_penyimpanan (id_lokasi TEXT, id_cabang TEXT, is_active INTEGER);
            INSERT INTO lokasi_penyimpanan VALUES ('1','K',1),('2','B',1);
            CREATE TABLE persediaan_lokasi (id_lokasi TEXT,id_barang TEXT,jumlah_stok INTEGER);
            INSERT INTO persediaan_lokasi VALUES ('1','SSD',1),('2','SSD',25);
            CREATE TABLE pengajuan_kebutuhan (id_pengajuan TEXT PRIMARY KEY, nomor_pengajuan TEXT, versi_pengajuan INTEGER,
                id_barang TEXT,jumlah INTEGER,jumlah_transfer INTEGER,jumlah_pembelian INTEGER,lokasi_pemohon TEXT,id_cabang_pemohon TEXT,
                alasan TEXT,id_pengguna TEXT,id_pengaju TEXT,tanggal_pengajuan TEXT,waktu_pengajuan TEXT,status TEXT,created_at TEXT,updated_at TEXT,id_transfer TEXT);
            CREATE TABLE detail_pengajuan_kebutuhan (id_baris_pengajuan TEXT PRIMARY KEY,id_pengajuan TEXT,id_barang TEXT,
                jumlah_diminta INTEGER,alasan TEXT,jumlah_disetujui INTEGER,jumlah_untuk_pembelian INTEGER,jumlah_untuk_transfer INTEGER,
                status_keputusan TEXT,created_at TEXT,updated_at TEXT);
            CREATE TABLE kebutuhan_sparepart_servis (id_kebutuhan_sparepart TEXT,id_servis TEXT,id_barang TEXT,id_detail_estimasi TEXT,
                jumlah_dibutuhkan INTEGER,jumlah_disetujui INTEGER,status_pemenuhan TEXT,id_transfer TEXT,id_baris_pengajuan TEXT,
                id_teknisi TEXT,waktu_pencatatan TEXT,created_at TEXT,updated_at TEXT);
        SQL);
        $this->actingAs(new User(['id_pengguna' => 'T', 'username' => 'teknisi', 'role' => 'service', 'id_cabang' => 'K']));
    }

    public function test_pengajuan_hanya_kekurangan_dan_tidak_ganda(): void
    {
        $data = self::DATA + ['ajukan' => true];
        $this->post(self::URL, $data)->assertSessionHas('success');
        $this->assertDatabaseHas('pengajuan_kebutuhan', ['jumlah' => 1, 'id_cabang_pemohon' => 'K']);
        $this->assertDatabaseHas('notifikasi_operasional', ['id_pengguna' => 'P']);
        $this->assertDatabaseHas('notifikasi_operasional', ['id_pengguna' => 'G']);
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['status_pemenuhan' => 'menunggu',
            'id_baris_pengajuan' => DB::table('detail_pengajuan_kebutuhan')->value('id_baris_pengajuan')]);
        $this->post(self::URL, $data)->assertSessionHasErrors('sparepart');
        $this->assertDatabaseCount('pengajuan_kebutuhan', 1);
        $this->assertDatabaseCount('kebutuhan_sparepart_servis', 1);
        $this->assertDatabaseHas('persediaan_lokasi', ['id_lokasi' => '1', 'jumlah_stok' => 1]);
        InventoryService::refreshServiceNeeds('SSD', 'B', 25);
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['status_pemenuhan' => 'menunggu']);
        InventoryService::refreshServiceNeeds('SSD', 'K', 2);
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['status_pemenuhan' => 'tersedia']);
        InventoryService::refreshServiceNeeds('SSD', 'K', 0);
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['status_pemenuhan' => 'menunggu']);
    }

    public function test_rujuk_pengajuan_manual_dan_tolak_pengajuan_ulang(): void
    {
        DB::table('pengajuan_kebutuhan')->insert(['id_pengajuan'=>'R','id_cabang_pemohon'=>'K','alasan'=>'Kebutuhan servis SRV-001, penggantian HDD','status'=>'diajukan']);
        DB::table('detail_pengajuan_kebutuhan')->insert(['id_pengajuan'=>'R','id_barang'=>'SSD','id_baris_pengajuan'=>'L','alasan'=>'Kebutuhan servis SRV-001']);
        $this->post(self::URL, self::DATA + ['ajukan' => true])->assertSessionHasErrors('sparepart');
        $this->post(self::URL, self::DATA + ['id_baris_pengajuan' => 'L'])->assertSessionHas('success');
        $this->assertDatabaseCount('pengajuan_kebutuhan', 1);
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['id_baris_pengajuan' => 'L','status_pemenuhan'=>'menunggu']);
    }

    public function test_stok_cukup_dan_estimasi_belum_disetujui(): void
    {
        DB::table('estimasi_servis')->update(['status_estimasi'=>'diajukan']);
        $this->post(self::URL, self::DATA)->assertSessionHasErrors('estimasi');
        DB::table('estimasi_servis')->update(['status_estimasi'=>'disetujui']);
        DB::table('persediaan_lokasi')->where('id_lokasi','1')->update(['jumlah_stok'=>2]);
        $this->post(self::URL, self::DATA + ['ajukan'=>true])->assertSessionHasErrors('sparepart');
        $this->post(self::URL, self::DATA)->assertSessionHas('success');
        $this->assertDatabaseHas('kebutuhan_sparepart_servis', ['status_pemenuhan'=>'tersedia']);
        $this->assertDatabaseCount('pengajuan_kebutuhan', 0);
    }
}
