<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Ubah kolom role menjadi VARCHAR agar bisa menampung nilai baru
        Schema::table('pengguna', function (Blueprint $table) {
            $table->string('role', 20)->change();
        });

        // Tambahkan user baru untuk role service & penjualan
        DB::table('pengguna')->insert([
            [
                'id_pengguna' => 'USR-003',
                'username'    => 'service_ar',
                'password'    => 'service123',
                'role'        => 'service',
            ],
            [
                'id_pengguna' => 'USR-004',
                'username'    => 'kasir_ar',
                'password'    => 'kasir123',
                'role'        => 'penjualan',
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('pengguna')->whereIn('id_pengguna', ['USR-003', 'USR-004'])->delete();
    }
};
