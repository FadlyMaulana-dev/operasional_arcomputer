<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('barang', function (Blueprint $table) {
            if (!Schema::hasColumn('barang', 'merek')) {
                $table->string('merek', 50)->nullable()->after('nama_barang');
            }
            if (!Schema::hasColumn('barang', 'tipe')) {
                $table->string('tipe', 50)->nullable()->after('merek');
            }
            if (!Schema::hasColumn('barang', 'spesifikasi')) {
                $table->text('spesifikasi')->nullable()->after('tipe');
            }
            if (!Schema::hasColumn('barang', 'barcode')) {
                $table->string('barcode', 50)->nullable()->after('id_barang');
            }
            if (!Schema::hasColumn('barang', 'stok_minimum')) {
                $table->integer('stok_minimum')->default(5)->after('total_stok');
            }
        });

        Schema::table('pembelian', function (Blueprint $table) {
            if (!Schema::hasColumn('pembelian', 'status')) {
                $table->string('status', 30)->default('menunggu_persetujuan')->after('total_pembelian');
            }
            if (!Schema::hasColumn('pembelian', 'catatan')) {
                $table->text('catatan')->nullable()->after('status');
            }
        });

        Schema::table('mutasi_stok', function (Blueprint $table) {
            if (!Schema::hasColumn('mutasi_stok', 'lokasi_asal')) {
                $table->string('lokasi_asal', 50)->nullable()->after('jumlah');
            }
            if (!Schema::hasColumn('mutasi_stok', 'lokasi_tujuan')) {
                $table->string('lokasi_tujuan', 50)->nullable()->after('lokasi_asal');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('barang', function (Blueprint $table) {
            $table->dropColumn(['merek', 'tipe', 'spesifikasi', 'barcode', 'stok_minimum']);
        });

        Schema::table('pembelian', function (Blueprint $table) {
            $table->dropColumn(['status', 'catatan']);
        });

        Schema::table('mutasi_stok', function (Blueprint $table) {
            $table->dropColumn(['lokasi_asal', 'lokasi_tujuan']);
        });
    }
};
