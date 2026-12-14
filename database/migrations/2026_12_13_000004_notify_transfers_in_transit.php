<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            $transfers = DB::table('transfer_barang as t')
                ->join('barang as b', 'b.id_barang', 't.id_barang')
                ->where('t.status', 'Dalam Pengiriman')
                ->select('t.id_transfer', 't.lokasi_asal', 't.lokasi_tujuan', 't.jumlah_kirim', 'b.satuan', 'b.nama_barang')
                ->lockForUpdate()->get();
            $users = DB::table('pengguna')->pluck('id_pengguna');
            foreach ($transfers as $t) {
                $prefix = $t->id_transfer.' | ';
                $notified = DB::table('notifikasi_operasional')->where('modul', 'Persediaan')
                    ->where('pesan', 'like', $prefix.'%')->pluck('id_pengguna');
                $rows = $users->diff($notified)->map(fn ($id) => [
                    'id_pengguna' => $id, 'modul' => 'Persediaan', 'pelaku' => 'Sistem',
                    'pesan' => $prefix."{$t->lokasi_asal} ke {$t->lokasi_tujuan}. {$t->jumlah_kirim} {$t->satuan} {$t->nama_barang} masih dalam pengiriman. Menunggu konfirmasi penerimaan.",
                    'created_at' => now(),
                ]);
                if ($rows->isNotEmpty()) {
                    DB::table('notifikasi_operasional')->insert($rows->values()->all());
                }
            }
        });
    }

    public function down(): void
    {
        // Status baca dan riwayat pesan tetap milik penerima.
    }
};
