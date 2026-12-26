<?php

namespace Tests\Feature;

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SrsOperasionalTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        $this->withoutMiddleware(NotifikasiOperasional::class);
        DB::statement('CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_active INTEGER)');
        DB::statement("INSERT INTO toko VALUES ('K','Kotagede',1),('B','Bantul',1)");
        DB::statement('CREATE TABLE pengguna (id_pengguna TEXT, role TEXT)');
        DB::statement("INSERT INTO pengguna VALUES ('U','penjualan')");
    }

    public function test_riwayat_dibatasi_periode_dan_cabang(): void
    {
        $this->actingAs(new User(['id_pengguna'=>'U', 'id_cabang'=>'K', 'role'=>'gudang']));
        DB::statement('CREATE TABLE barang (id_barang TEXT, stok_minimum INTEGER)');
        DB::statement("INSERT INTO barang VALUES ('M', 1)");
        DB::statement('CREATE TABLE batas_minimum_stok (id_barang TEXT, id_cabang TEXT, jumlah_minimum INTEGER)');
        DB::statement("INSERT INTO batas_minimum_stok VALUES ('M','K',5)");
        DB::statement('CREATE TABLE stok_per_toko (id_barang TEXT, id_toko TEXT, jumlah INTEGER)');
        DB::statement("INSERT INTO stok_per_toko VALUES ('M','K',13)");
        DB::statement('CREATE TABLE penjualan (id_penjualan TEXT, id_cabang TEXT, status_transaksi TEXT, tanggal_penjualan TEXT)');
        DB::statement("INSERT INTO penjualan VALUES ('A','K','selesai','2026-11-16'),('B','B','selesai','2026-12-15'),('C','K','selesai','2026-11-15')");
        DB::statement('CREATE TABLE detail_penjualan (id_penjualan TEXT, id_barang TEXT, jumlah INTEGER)');
        DB::statement("INSERT INTO detail_penjualan VALUES ('A','M',12),('B','M',30),('C','M',90)");
        DB::statement('CREATE TABLE lokasi_penyimpanan (id_lokasi TEXT, id_cabang TEXT)');
        DB::statement("INSERT INTO lokasi_penyimpanan VALUES ('R','K')");
        DB::statement('CREATE TABLE mutasi_stok (id_lokasi_asal TEXT, id_barang TEXT, jenis_mutasi TEXT, tanggal_mutasi TEXT, jumlah INTEGER)');
        DB::statement("INSERT INTO mutasi_stok VALUES ('R','M','Pemakaian Sparepart','2026-12-15',2),('R','M','Distribusi Keluar','2026-12-15',9)");
        DB::statement('CREATE TABLE pembelian (id_pembelian TEXT, status TEXT, id_cabang_penerima TEXT)');
        DB::statement('CREATE TABLE detail_pembelian (id_pembelian TEXT, id_detail_pembelian TEXT, id_barang TEXT, jumlah INTEGER)');
        DB::statement('CREATE TABLE penerimaan_barang (id_detail_pembelian TEXT, jumlah_layak INTEGER)');
        DB::statement("INSERT INTO pembelian VALUES ('P','diterima_sebagian','K')");
        DB::statement("INSERT INTO detail_pembelian VALUES ('P','D','M',6)");
        DB::statement("INSERT INTO penerimaan_barang VALUES ('D',4)");
        $url = '/pengadaan/riwayat?barang=M&awal=2026-11-16&akhir=2026-12-15&cabang=';
        $this->getJson($url.'K')->assertOk()->assertExactJson(['stok'=>13,'minimum'=>5,'terjual'=>12,'dipakai'=>2,'tertunda'=>2]);
        $this->getJson($url.'B')->assertForbidden();
        $this->post('/stok/minimum', ['id_cabang'=>'K'])->assertForbidden();
        $this->post('/pengadaan/pengajuan/P/periksa')->assertForbidden();
    }

    public function test_po_lama_memerlukan_konfirmasi_supplier_sebelum_penerimaan(): void
    {
        $this->actingAs(new User(['id_pengguna'=>'U', 'username'=>'petugas', 'id_cabang'=>'K', 'role'=>'gudang']));
        DB::statement('CREATE TABLE supplier (id_supplier TEXT, is_active INTEGER)');
        DB::statement("INSERT INTO supplier VALUES ('SUP',1)");
        DB::statement('CREATE TABLE barang (id_barang TEXT)');
        DB::statement("INSERT INTO barang VALUES ('M')");
        DB::statement('CREATE TABLE pembelian (id_pembelian TEXT, id_cabang_penerima TEXT, id_supplier TEXT, status TEXT, status_pesanan TEXT, tanggal_pembelian TEXT, catatan TEXT)');
        DB::statement("INSERT INTO pembelian VALUES ('P','K','SUP','menunggu_persetujuan',NULL,NULL,'Awal')");
        $url = '/pengadaan/po/P/terbit';
        $this->post($url)->assertSessionHasErrors('po');
        DB::table('pembelian')->update(['status'=>'disetujui']);
        $this->post('/pengadaan/penerimaan', [
            'id_pembelian'=>'P', 'id_barang'=>'M', 'jumlah_datang'=>4, 'jumlah_layak'=>4,
            'lokasi_penerimaan'=>'Kotagede', 'kondisi_barang'=>'Baik',
        ])->assertSessionHasErrors(['penerimaan'=>'Konfirmasi pemesanan ke supplier sebelum mencatat penerimaan barang.']);
        $this->post($url, ['estimasi'=>today()->subDay()->toDateString()])->assertSessionHasErrors('estimasi');
        Storage::fake('local');
        $this->get('/pengadaan/po/P/bukti')->assertNotFound();
        $this->post($url, ['foto_bukti'=>UploadedFile::fake()->create('dokumen.pdf', 10, 'application/pdf')])
            ->assertSessionHasErrors('foto_bukti');
        $this->post($url, ['foto_bukti'=>UploadedFile::fake()->image('besar.jpg')->size(5121)])
            ->assertSessionHasErrors('foto_bukti');
        $this->post($url, [
            'referensi'=>'REF123', 'estimasi'=>today()->addDay()->toDateString(),
            'foto_bukti'=>UploadedFile::fake()->image('pesanan.jpg'),
        ])->assertSessionHas('success');
        $this->get('/pengadaan/po/P/bukti')->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $petugas = auth()->user();
        $lain = new User(['id_pengguna'=>'L', 'id_cabang'=>'B', 'role'=>'gudang']);
        $this->actingAs($lain)->get('/pengadaan/po/P/bukti')->assertForbidden();
        $this->actingAs($petugas);
        $this->assertDatabaseHas('pembelian', ['status_pesanan'=>'dipesan']);
        $note = DB::table('pembelian')->value('catatan');
        $this->assertStringContainsString('Awal', $note);
        $this->assertStringContainsString('REF123', $note);
        $this->post($url)->assertSessionHasErrors('po');

        DB::unprepared("
            ALTER TABLE toko ADD COLUMN is_pusat INTEGER;
            UPDATE toko SET is_pusat=1 WHERE id_toko='B';
            ALTER TABLE supplier ADD COLUMN nama_supplier TEXT;
            UPDATE supplier SET nama_supplier='Supplier';
            ALTER TABLE barang ADD COLUMN stok_gudang INTEGER;
            ALTER TABLE barang ADD COLUMN stok_toko INTEGER;
            ALTER TABLE barang ADD COLUMN total_stok INTEGER;
            ALTER TABLE barang ADD COLUMN harga_beli INTEGER;
            CREATE TABLE detail_pembelian (id_detail_pembelian, id_pembelian, id_barang, jumlah INTEGER, harga_beli);
            INSERT INTO detail_pembelian VALUES ('D','P','M',6,100);
            INSERT INTO barang (id_barang) VALUES ('N');
            INSERT INTO detail_pembelian VALUES ('D2','P','N',3,200);
            CREATE TABLE pengajuan_kebutuhan (id_pengajuan, id_pembelian, status, id_transfer, updated_at);
            INSERT INTO pengajuan_kebutuhan VALUES ('R','P','dalam pemenuhan',NULL,NULL), ('R2','P','dalam pemenuhan',NULL,NULL);
            CREATE TABLE lokasi_penyimpanan (id_lokasi, id_cabang, is_active INTEGER, kode_lokasi, jenis_lokasi, created_at);
            INSERT INTO lokasi_penyimpanan VALUES ('R','K',1,'K-GDG','Gudang',NULL);
            CREATE TABLE persediaan_lokasi (id_persediaan, id_barang, id_lokasi, jumlah_stok INTEGER, created_at, updated_at);
            CREATE TABLE stok_per_toko (id_barang, id_toko, jumlah INTEGER);
            CREATE TABLE servis (id_servis, id_cabang);
            CREATE TABLE kebutuhan_sparepart_servis (id_servis, id_barang, status_pemenuhan, jumlah_disetujui, updated_at);
            CREATE TABLE penerimaan_barang (id_penerimaan, id_detail_pembelian, id_pembelian, id_barang, jumlah_dipesan,
                jumlah_diterima, jumlah_layak, jumlah_ditolak, kondisi_barang, lokasi_penerimaan, catatan, catatan_pemeriksaan,
                diterima_oleh, id_petugas, tanggal_terima, waktu_terima, waktu_konfirmasi, status_penerimaan, created_at, updated_at);
            CREATE TABLE mutasi_stok (id_mutasi, rujukan_transaksi, id_penerimaan, id_transfer, id_detail_penjualan,
                id_pemakaian_sparepart, id_koreksi, kunci_idempotensi, id_barang, tanggal_mutasi, waktu_mutasi, jenis_mutasi,
                jumlah, stok_sebelum, stok_sesudah, lokasi, lokasi_asal, id_lokasi_asal, lokasi_tujuan, id_lokasi_tujuan,
                keterangan, id_pengguna, created_at, updated_at);
        ");
        foreach ([4, 2] as $qty) {
            $this->post('/pengadaan/penerimaan', [
                'id_pembelian'=>'P', 'id_barang'=>'M', 'jumlah_datang'=>$qty, 'jumlah_layak'=>$qty,
                'lokasi_penerimaan'=>'Kotagede', 'kondisi_barang'=>'Baik',
            ])->assertSessionHasNoErrors()->assertSessionHas('success');
            $this->assertDatabaseHas('pembelian', ['status'=>'diterima_sebagian']);
            $this->assertDatabaseHas('stok_per_toko', ['id_toko'=>'K', 'jumlah'=>$qty === 4 ? 4 : 6]);
        }
        $this->assertDatabaseCount('mutasi_stok', 2);
        $this->assertDatabaseMissing('pengajuan_kebutuhan', ['status'=>'selesai']);
        $this->post('/pengadaan/penerimaan', [
            'id_pembelian'=>'P', 'id_barang'=>'N', 'jumlah_datang'=>3, 'jumlah_layak'=>3,
            'lokasi_penerimaan'=>'Kotagede', 'kondisi_barang'=>'Baik',
        ])->assertSessionHasNoErrors()->assertSessionHas('success');
        $this->assertDatabaseHas('stok_per_toko', ['id_barang'=>'N', 'jumlah'=>3]);
        $this->assertDatabaseHas('pembelian', ['status'=>'diterima']);
        $this->assertSame(2, DB::table('pengajuan_kebutuhan')->where('status','selesai')->count());
        $this->assertDatabaseCount('mutasi_stok', 3);
    }

    public function test_pengajuan_beberapa_barang_dalam_satu_form(): void
    {
        $this->actingAs(new User(['id_pengguna'=>'U', 'id_cabang'=>'K', 'role'=>'gudang']));
        DB::unprepared("
            CREATE TABLE barang (id_barang TEXT);
            INSERT INTO barang VALUES ('M'),('N');
            CREATE TABLE pengajuan_kebutuhan (id_pengajuan TEXT PRIMARY KEY, nomor_pengajuan, versi_pengajuan, id_barang,
                jumlah, jumlah_transfer, jumlah_pembelian, lokasi_pemohon, id_cabang_pemohon, alasan, id_pengguna,
                id_pengaju, tanggal_pengajuan, waktu_pengajuan, status, created_at, updated_at);
            CREATE TABLE detail_pengajuan_kebutuhan (id_baris_pengajuan TEXT PRIMARY KEY, id_pengajuan, id_barang, jumlah_diminta,
                alasan, jumlah_disetujui, jumlah_untuk_pembelian, jumlah_untuk_transfer, status_keputusan, created_at, updated_at);
        ");
        $data = ['alasan'=>'Restok', 'items'=>[['id_barang'=>'M','jumlah'=>3], ['id_barang'=>'M','jumlah'=>5]]];
        $this->post('/pengadaan/pengajuan', $data)->assertSessionHasErrors('items.1.id_barang');
        $this->assertDatabaseCount('pengajuan_kebutuhan', 0);
        $data['items'][1]['id_barang'] = 'N';
        $this->post('/pengadaan/pengajuan', $data)->assertSessionHasNoErrors()->assertSessionHas('success');
        $this->assertDatabaseCount('pengajuan_kebutuhan', 2);
        $this->assertDatabaseHas('detail_pengajuan_kebutuhan', ['id_barang'=>'N', 'jumlah_diminta'=>5]);
        $this->assertDatabaseHas('detail_pengajuan_kebutuhan', ['id_barang'=>'M', 'jumlah_diminta'=>3]);
    }

    public function test_pesanan_hanya_sesuai_alokasi_dan_tidak_bisa_ganda(): void
    {
        $this->actingAs(new User(['id_pengguna'=>'U', 'id_cabang'=>'K', 'role'=>'gudang']));
        DB::statement('ALTER TABLE toko ADD COLUMN is_pusat INTEGER');
        DB::statement("UPDATE toko SET is_pusat=1 WHERE id_toko='B'");
        DB::statement('CREATE TABLE supplier (id_supplier TEXT, is_active INTEGER)');
        DB::statement("INSERT INTO supplier VALUES ('SUP',1)");
        DB::statement('CREATE TABLE barang (id_barang TEXT)');
        DB::statement("INSERT INTO barang VALUES ('M')");
        DB::statement('CREATE TABLE pengajuan_kebutuhan (id_pengajuan TEXT, id_cabang_pemohon TEXT, status TEXT, id_pembelian TEXT, updated_at TEXT)');
        DB::statement("INSERT INTO pengajuan_kebutuhan VALUES ('R','K','dalam pemenuhan',NULL,NULL)");
        DB::statement('CREATE TABLE detail_pengajuan_kebutuhan (id_pengajuan TEXT, id_baris_pengajuan TEXT, id_barang TEXT, status_keputusan TEXT, jumlah_untuk_pembelian INTEGER)');
        DB::statement("INSERT INTO detail_pengajuan_kebutuhan VALUES ('R','D','M','sebagian',3)");
        DB::statement('CREATE TABLE pembelian (id_pembelian TEXT PRIMARY KEY, nomor_pesanan TEXT, id_supplier TEXT, id_cabang_penerima TEXT, id_pengguna TEXT, id_petugas TEXT, tanggal_pembelian TEXT, total_pembelian INTEGER, status TEXT, status_pesanan TEXT, catatan TEXT)');
        DB::statement('CREATE TABLE detail_pembelian (id_pembelian TEXT, id_detail_pembelian TEXT, id_barang TEXT, id_baris_pengajuan TEXT, jumlah INTEGER, harga_beli INTEGER, subtotal INTEGER)');
        $data = ['id_supplier'=>'SUP','tanggal_pembelian'=>'2026-12-15','items'=>[['id_barang'=>'M','id_baris_pengajuan'=>'D','jumlah'=>4,'harga_beli'=>100]]];
        $this->post('/pengadaan/po', $data)->assertSessionHasErrors('items');
        $data['items'][0]['jumlah'] = 3;
        DB::statement("INSERT INTO barang VALUES ('N')");
        DB::statement("INSERT INTO pengajuan_kebutuhan VALUES ('R2','B','dalam pemenuhan',NULL,NULL)");
        DB::statement("INSERT INTO detail_pengajuan_kebutuhan VALUES ('R2','D2','N','disetujui',5)");
        $data['items'][] = ['id_barang'=>'N','id_baris_pengajuan'=>'D2','jumlah'=>5,'harga_beli'=>200];
        $this->post('/pengadaan/po', $data)->assertSessionHasErrors('items');
        $this->assertDatabaseCount('pembelian', 0);
        DB::table('pengajuan_kebutuhan')->where('id_pengajuan','R2')->update(['id_cabang_pemohon'=>'K']);
        $this->post('/pengadaan/po', $data)->assertSessionHas('success');
        $this->assertDatabaseHas('pembelian', ['status'=>'draf','total_pembelian'=>1300]);
        $this->assertDatabaseCount('detail_pembelian', 2);
        $this->assertSame(2, DB::table('pengajuan_kebutuhan')->where('id_pembelian', DB::table('pembelian')->value('id_pembelian'))->count());
        $this->post('/pengadaan/po', $data)->assertSessionHasErrors('items');
        $this->assertDatabaseCount('pembelian', 1);
        $url = '/pengadaan/po/'.DB::table('pembelian')->value('id_pembelian').'/terbit';
        $this->post($url)->assertSessionHas('success');
        $this->post($url)->assertSessionHasErrors('po');
        $this->assertDatabaseHas('pembelian', ['status_pesanan'=>'dipesan']);
    }

    public function test_koreksi_kasir_menahan_pembayaran(): void
    {
        $this->actingAs(new User(['id_pengguna'=>'U', 'id_cabang'=>'K', 'role'=>'penjualan']));
        DB::statement('CREATE TABLE servis (id_servis TEXT, id_cabang TEXT)');
        DB::statement("INSERT INTO servis VALUES ('S','K')");
        DB::statement('CREATE TABLE tagihan_servis (id_servis TEXT, id_tagihan_servis TEXT, status_tagihan TEXT, total_tagihan INTEGER, id_estimasi_disetujui TEXT, updated_at TEXT)');
        DB::statement("INSERT INTO tagihan_servis VALUES ('S','I','belum_dibayar',800000,'E',NULL)");
        DB::statement('CREATE TABLE riwayat_verifikasi_biaya_servis (id_verifikasi TEXT, id_servis TEXT, id_estimasi TEXT, jenis_peristiwa TEXT, catatan_koreksi TEXT, biaya_akhir INTEGER, id_petugas TEXT, waktu_peristiwa TEXT, created_at TEXT, updated_at TEXT)');
        $url = '/servis/S/verifikasi-biaya';
        $this->post($url, ['jenis_peristiwa'=>'kirim_ulang'])->assertForbidden();
        $this->post($url, ['jenis_peristiwa'=>'koreksi'])->assertSessionHasErrors('catatan_koreksi');
        $this->post($url, ['jenis_peristiwa'=>'koreksi','catatan_koreksi'=>'Cek jasa'])->assertSessionHas('success');
        $this->assertDatabaseHas('tagihan_servis', ['status_tagihan'=>'koreksi']);
        $this->assertDatabaseHas('riwayat_verifikasi_biaya_servis', ['biaya_akhir'=>800000,'catatan_koreksi'=>'Cek jasa']);
        $this->post('/servis/tagihan/I/bayar', ['jumlah_diterima'=>800000,'metode_pembayaran'=>'Tunai'])
            ->assertSessionHas('error', 'Tunggu nota dikirim ulang oleh teknisi.');
        $this->actingAs(new User(['id_pengguna'=>'U', 'id_cabang'=>'K', 'role'=>'service']));
        DB::statement('CREATE TABLE pemeriksaan_akhir_servis (id_pemeriksaan_akhir TEXT, id_servis TEXT, waktu_pemeriksaan TEXT, status_kelulusan TEXT)');
        DB::statement("INSERT INTO pemeriksaan_akhir_servis VALUES ('QC-01','S','2026-12-15','tidak_lulus'), ('QC-02','S','2026-12-15','lulus')");
        DB::statement('CREATE TABLE estimasi_servis (id_servis TEXT, id_estimasi TEXT, status_estimasi TEXT, nomor_versi INTEGER, total_estimasi INTEGER)');
        DB::statement("INSERT INTO estimasi_servis VALUES ('S','E','disetujui',1,800000)");
        foreach (['biaya_jasa','biaya_sparepart'] as $field) {
            DB::statement("ALTER TABLE tagihan_servis ADD COLUMN $field INTEGER");
        }
        $data = ['biaya_jasa'=>100000,'biaya_sparepart'=>650000,'catatan'=>'Jasa dikoreksi'];
        $this->post('/servis/S/teruskan-kasir', ['biaya_jasa'=>200000] + $data)->assertSessionHasErrors('biaya_jasa');
        $this->post('/servis/S/teruskan-kasir', $data)->assertSessionHas('success');
        $this->assertDatabaseCount('tagihan_servis', 1);
        $this->assertDatabaseHas('tagihan_servis', ['status_tagihan'=>'belum_dibayar','total_tagihan'=>750000]);
        $this->assertDatabaseCount('riwayat_verifikasi_biaya_servis', 2);
    }
}
