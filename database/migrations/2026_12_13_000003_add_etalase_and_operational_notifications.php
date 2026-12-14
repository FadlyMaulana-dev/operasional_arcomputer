<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            foreach (['BANTUL' => 'BTL-ETL', 'KOTAGEDE' => 'KTG-ETL'] as $branch => $code) {
                if (! DB::table('toko')->where('id_toko', $branch)->exists()) {
                    continue;
                }
                $existing = DB::table('lokasi_penyimpanan')->where('id_cabang', $branch)
                    ->where('kode_lokasi', $code)->first();
                if ($existing) {
                    continue;
                }
                DB::table('lokasi_penyimpanan')->insert([
                    'id_lokasi' => 'LOC-'.$code,
                    'id_cabang' => $branch,
                    'kode_lokasi' => $code,
                    'nama_lokasi' => 'Etalase Penjualan',
                    'jenis_lokasi' => 'Etalase Toko',
                    'is_active' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        Schema::create('notifikasi_operasional', function (Blueprint $table) {
            $table->id();
            $table->string('id_pengguna', 25);
            $table->foreign('id_pengguna')->references('id_pengguna')->on('pengguna')->cascadeOnDelete();
            $table->string('modul', 50);
            $table->string('pelaku', 100);
            $table->text('pesan');
            $table->timestamp('created_at');
            $table->timestamp('dibaca_at')->nullable();
            $table->index(['id_pengguna', 'id']);
            $table->index(['id_pengguna', 'dibaca_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifikasi_operasional');
        // Pertahankan kedua etalase karena dapat memiliki stok dan riwayat transaksi.
    }
};
