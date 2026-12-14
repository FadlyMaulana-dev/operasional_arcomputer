<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $isMysql = DB::getDriverName() === 'mysql';

        // Bersihkan id_pengguna yang bukan pengguna valid (misal 'SISTEM') sebelum pasang FK
        $validUserIds = DB::table('pengguna')->pluck('id_pengguna')->toArray();
        if (!empty($validUserIds)) {
            DB::table('mutasi_stok')
                ->whereNotNull('id_pengguna')
                ->whereNotIn('id_pengguna', $validUserIds)
                ->update(['id_pengguna' => null]);
        }

        Schema::table('mutasi_stok', function (Blueprint $table) {
            if (!Schema::hasColumn('mutasi_stok', 'id_lokasi_asal')) {
                $table->string('id_lokasi_asal', 30)->nullable()->after('lokasi_asal');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_lokasi_tujuan')) {
                $table->string('id_lokasi_tujuan', 30)->nullable()->after('lokasi_tujuan');
            }
            if (!Schema::hasColumn('mutasi_stok', 'waktu_mutasi')) {
                $table->dateTime('waktu_mutasi')->nullable()->after('tanggal_mutasi');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_penerimaan')) {
                $table->string('id_penerimaan', 30)->nullable()->after('rujukan_transaksi');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_transfer')) {
                $table->string('id_transfer', 30)->nullable()->after('id_penerimaan');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_detail_penjualan')) {
                $table->string('id_detail_penjualan', 25)->nullable()->after('id_transfer');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_pemakaian_sparepart')) {
                $table->string('id_pemakaian_sparepart', 30)->nullable()->after('id_detail_penjualan');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_koreksi')) {
                $table->string('id_koreksi', 30)->nullable()->after('id_pemakaian_sparepart');
            }
            if (!Schema::hasColumn('mutasi_stok', 'kunci_idempotensi')) {
                $table->string('kunci_idempotensi', 100)->nullable()->after('id_koreksi');
            }
        });

        // Backfill waktu_mutasi untuk data lama
        DB::table('mutasi_stok')->whereNull('waktu_mutasi')->update([
            'waktu_mutasi' => DB::raw("COALESCE(created_at, CONCAT(tanggal_mutasi, ' 00:00:00'))"),
        ]);

        if ($isMysql) {
            Schema::table('mutasi_stok', function (Blueprint $table) {
                $table->unique('kunci_idempotensi', 'mutasi_stok_idempotensi_unique');
                $table->foreign('id_lokasi_asal', 'fk_mutasi_lokasi_asal')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_lokasi_tujuan', 'fk_mutasi_lokasi_tujuan')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_pengguna', 'fk_mutasi_pengguna')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_penerimaan', 'fk_mutasi_penerimaan')
                    ->references('id_penerimaan')->on('penerimaan_barang')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_transfer', 'fk_mutasi_transfer')
                    ->references('id_transfer')->on('transfer_barang')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_detail_penjualan', 'fk_mutasi_detail_penjualan')
                    ->references('id_detail_penjualan')->on('detail_penjualan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_pemakaian_sparepart', 'fk_mutasi_pemakaian_sparepart')
                    ->references('id_pemakaian')->on('pemakaian_sparepart_servis')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_koreksi', 'fk_mutasi_koreksi')
                    ->references('id_koreksi')->on('koreksi_persediaan')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }
    }

    public function down(): void
    {
        $isMysql = DB::getDriverName() === 'mysql';

        if ($isMysql) {
            Schema::table('mutasi_stok', function (Blueprint $table) {
                $table->dropUnique('mutasi_stok_idempotensi_unique');
                $table->dropForeign('fk_mutasi_lokasi_asal');
                $table->dropForeign('fk_mutasi_lokasi_tujuan');
                $table->dropForeign('fk_mutasi_pengguna');
                $table->dropForeign('fk_mutasi_penerimaan');
                $table->dropForeign('fk_mutasi_transfer');
                $table->dropForeign('fk_mutasi_detail_penjualan');
                $table->dropForeign('fk_mutasi_pemakaian_sparepart');
                $table->dropForeign('fk_mutasi_koreksi');
            });
        }

        Schema::table('mutasi_stok', function (Blueprint $table) {
            $table->dropColumn([
                'id_lokasi_asal', 'id_lokasi_tujuan', 'waktu_mutasi',
                'id_penerimaan', 'id_transfer', 'id_detail_penjualan',
                'id_pemakaian_sparepart', 'id_koreksi', 'kunci_idempotensi',
            ]);
        });
    }
};
