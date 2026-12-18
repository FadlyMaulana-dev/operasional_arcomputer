<?php

namespace Tests\Feature;

use App\Http\Middleware\NotifikasiOperasional;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class EstimasiVersiTest extends TestCase
{
    public function test_versi_lama_dan_keputusan_berulang_ditolak(): void
    {
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
        $this->withoutMiddleware(NotifikasiOperasional::class);
        $this->actingAs(new User(['id_pengguna' => 'U', 'role' => 'pemilik']));
        DB::unprepared(<<<'SQL'
            CREATE TABLE servis (id_servis TEXT, status_servis TEXT, updated_at TEXT);
            INSERT INTO servis VALUES ('S','Dikerjakan',NULL);
            CREATE TABLE pengguna (id_pengguna TEXT);
            CREATE TABLE tagihan_servis (id_servis TEXT);
            CREATE TABLE barang (id_barang TEXT);
            INSERT INTO barang VALUES ('SSD');
            CREATE TABLE estimasi_servis (id_estimasi TEXT PRIMARY KEY, id_servis TEXT, nomor_versi INTEGER,
                estimasi_waktu TEXT, total_estimasi INTEGER, status_estimasi TEXT, keputusan_pelanggan TEXT,
                waktu_keputusan TEXT, id_teknisi TEXT, created_at TEXT, updated_at TEXT, UNIQUE(id_servis,nomor_versi));
            CREATE TABLE detail_estimasi_servis (id_detail_estimasi TEXT PRIMARY KEY,id_estimasi TEXT,id_rekomendasi TEXT,
                id_barang TEXT,jenis_biaya TEXT,uraian TEXT,jumlah INTEGER,harga_satuan INTEGER,subtotal INTEGER,created_at TEXT,updated_at TEXT);
        SQL);
        $url = '/servis/S/estimasi';
        $data = ['items' => [
            ['jenis_biaya' => 'jasa', 'uraian' => 'Pasang', 'jumlah' => 1, 'harga_satuan' => 150000],
            ['jenis_biaya' => 'sparepart', 'id_barang' => 'SSD', 'uraian' => 'SSD', 'jumlah' => 1, 'harga_satuan' => 650000],
        ]];
        $this->post($url, $data)->assertSessionHasNoErrors();
        $decision = fn ($v) => '/servis/estimasi/'.DB::table('estimasi_servis')->where('nomor_versi', $v)->value('id_estimasi').'/keputusan';
        $this->post($url, $data + ['versi_acuan' => 1])->assertSessionHasNoErrors();
        $this->post($url, $data + ['versi_acuan' => 1])->assertSessionHasErrors('estimasi');
        $this->assertDatabaseCount('estimasi_servis', 2);
        $this->assertDatabaseHas('estimasi_servis', ['nomor_versi' => 2, 'total_estimasi' => 800000]);
        foreach (['setuju', 'tolak', 'revisi'] as $key) {
            $this->post($decision(1), ['keputusan_pelanggan' => $key])->assertSessionHasErrors('estimasi');
        }
        $this->assertDatabaseHas('estimasi_servis', ['nomor_versi' => 1, 'status_estimasi' => 'direvisi']);
        $this->post($decision(2), ['keputusan_pelanggan' => 'setuju'])->assertSessionHasNoErrors();
        $this->post($decision(2), ['keputusan_pelanggan' => 'tolak'])->assertSessionHasErrors('estimasi');
        $this->assertDatabaseHas('estimasi_servis', ['nomor_versi' => 2, 'status_estimasi' => 'disetujui']);
        $this->post($url, $data + ['versi_acuan' => 2, 'draf' => true, 'estimasi_waktu' => '2 hari', 'jenis_pengerjaan' => 'Ditinggal', 'target' => '2026-12-17'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('estimasi_servis', ['status_estimasi'=>'draf', 'estimasi_waktu'=>'2 hari · Ditinggal · 2026-12-17']);
        $this->post($decision(3), ['keputusan_pelanggan'=>'setuju'])->assertSessionHasErrors('estimasi');
        DB::table('tagihan_servis')->insert(['id_servis' => 'S']);
        $this->post($url, $data + ['versi_acuan' => 3])->assertSessionHasErrors('estimasi');
        $this->assertDatabaseCount('detail_estimasi_servis', 6);
    }
}
