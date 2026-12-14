<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pengguna', function (Blueprint $table) {
            $table->string('id_cabang', 25)->nullable();
            $table->foreign('id_cabang')->references('id_toko')->on('toko')->restrictOnDelete();
        });

        if (DB::table('toko')->where('id_toko', 'BANTUL')->exists()) {
            DB::table('pengguna')->whereIn('username', ['gudang_atox', 'kasir_penjualan', 'teknisi_servis'])
                ->where('role', '!=', 'pemilik')->update(['id_cabang' => 'BANTUL']);
        }
    }

    public function down(): void
    {
        Schema::table('pengguna', function (Blueprint $table) {
            $table->dropForeign(['id_cabang']);
            $table->dropColumn('id_cabang');
        });
    }
};
