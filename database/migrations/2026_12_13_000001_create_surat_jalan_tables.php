<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengiriman_transfer', function (Blueprint $table) {
            $table->id();
            $table->string('id_transfer', 30);
            $table->foreign('id_transfer')->references('id_transfer')->on('transfer_barang');
            $table->string('id_mutasi')->nullable()->unique();
            $table->string('nomor_transfer');
            $table->string('asal');
            $table->string('tujuan');
            $table->date('tanggal_kirim')->nullable();
            $table->string('kurir')->nullable();
            $table->string('barang');
            $table->string('satuan');
            $table->unsignedInteger('jumlah');
        });

        Schema::create('surat_jalan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pengiriman_id')->nullable()->unique()->constrained('pengiriman_transfer');
            $table->string('id_penerimaan', 30)->nullable()->unique();
            $table->foreign('id_penerimaan')->references('id_penerimaan')->on('penerimaan_barang');
            $table->string('nomor');
            $table->string('path')->nullable();
            $table->string('nama_file')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        // Sebelum migrasi satu transfer hanya bisa dikirim satu kali.
        DB::table('transfer_barang as t')->join('barang as b', 'b.id_barang', 't.id_barang')
            ->where('t.jumlah_kirim', '>', 0)->select('t.*', 'b.nama_barang', 'b.satuan')
            ->orderBy('t.id_transfer')->chunk(200, function ($rows) {
                foreach ($rows as $t) {
                    $id = DB::table('pengiriman_transfer')->insertGetId([
                        'id_transfer' => $t->id_transfer,
                        'nomor_transfer' => $t->nomor_transfer ?: $t->id_transfer,
                        'asal' => $t->lokasi_asal, 'tujuan' => $t->lokasi_tujuan,
                        'tanggal_kirim' => $t->tanggal_kirim ?? $t->waktu_kirim,
                        'barang' => $t->nama_barang, 'satuan' => $t->satuan ?: 'unit',
                        'jumlah' => $t->jumlah_kirim,
                    ]);
                    DB::table('surat_jalan')->insert([
                        'pengiriman_id' => $id, 'nomor' => sprintf('SJ-TRF-%07d', $id),
                        'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('surat_jalan');
        Schema::dropIfExists('pengiriman_transfer');
    }
};
