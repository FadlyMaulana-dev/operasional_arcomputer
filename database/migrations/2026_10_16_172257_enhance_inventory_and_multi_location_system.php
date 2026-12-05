<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Toko / Lokasi: Tambah flag is_pusat agar gudang pusat dinamis dan dapat dikonfigurasi
        Schema::table('toko', function (Blueprint $table) {
            if (!Schema::hasColumn('toko', 'is_pusat')) {
                $table->boolean('is_pusat')->default(false)->after('jenis_lokasi');
            }
        });

        // Set lokasi yang mengandung 'pusat' sebagai is_pusat = 1 secara awal
        DB::table('toko')
            ->where(function ($q) {
                $q->where('nama_toko', 'like', '%pusat%')
                  ->orWhere('jenis_lokasi', 'like', '%pusat%')
                  ->orWhere('id_toko', 'BANTUL');
            })
            ->update(['is_pusat' => true]);

        // 2. Pengajuan Kebutuhan: Dukung split pemenuhan (transfer + pembelian) dan status baru
        Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'jumlah_transfer')) {
                $table->integer('jumlah_transfer')->default(0)->after('jumlah');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'jumlah_pembelian')) {
                $table->integer('jumlah_pembelian')->default(0)->after('jumlah_transfer');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'id_transfer')) {
                $table->string('id_transfer', 30)->nullable()->after('tindakan_arah');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'id_pembelian')) {
                $table->string('id_pembelian', 30)->nullable()->after('id_transfer');
            }
        });

        // Migrasi data status pengajuan ke standarisasi: draf, diajukan, diperiksa, dalam pemenuhan, selesai
        DB::table('pengajuan_kebutuhan')->where('status', 'Menunggu Pemeriksaan')->update(['status' => 'diajukan']);
        DB::table('pengajuan_kebutuhan')->whereIn('status', ['Diarahkan Transfer', 'Usulan Pembelian', 'Disetujui'])->update(['status' => 'dalam pemenuhan']);

        // 3. Penerimaan Barang: Pisahkan jumlah datang, jumlah layak, dan jumlah rusak/ditolak
        Schema::table('penerimaan_barang', function (Blueprint $table) {
            if (!Schema::hasColumn('penerimaan_barang', 'jumlah_layak')) {
                $table->integer('jumlah_layak')->default(0)->after('jumlah_diterima');
            }
        });

        DB::table('penerimaan_barang')->update([
            'jumlah_layak' => DB::raw('jumlah_diterima')
        ]);

        // 4. Transfer Barang: Catat jumlah terima layak, rusak, kurang, dan status penyelesaian selisih
        Schema::table('transfer_barang', function (Blueprint $table) {
            if (!Schema::hasColumn('transfer_barang', 'jumlah_terima_layak')) {
                $table->integer('jumlah_terima_layak')->default(0)->after('jumlah_terima');
            }
            if (!Schema::hasColumn('transfer_barang', 'jumlah_rusak')) {
                $table->integer('jumlah_rusak')->default(0)->after('jumlah_terima_layak');
            }
            if (!Schema::hasColumn('transfer_barang', 'jumlah_kurang')) {
                $table->integer('jumlah_kurang')->default(0)->after('jumlah_rusak');
            }
            if (!Schema::hasColumn('transfer_barang', 'status_selisih')) {
                $table->string('status_selisih', 30)->default('tidak_ada')->after('selisih'); // tidak_ada, menunggu_penyelesaian, selesai
            }
            if (!Schema::hasColumn('transfer_barang', 'penyelesaian_selisih')) {
                $table->text('penyelesaian_selisih')->nullable()->after('status_selisih');
            }
            if (!Schema::hasColumn('transfer_barang', 'diselesaikan_oleh')) {
                $table->string('diselesaikan_oleh', 50)->nullable()->after('penyelesaian_selisih');
            }
            if (!Schema::hasColumn('transfer_barang', 'tanggal_selesai_selisih')) {
                $table->dateTime('tanggal_selesai_selisih')->nullable()->after('diselesaikan_oleh');
            }
        });

        DB::table('transfer_barang')->update([
            'jumlah_terima_layak' => DB::raw('jumlah_terima'),
            'jumlah_kurang' => DB::raw('selisih'),
            'status_selisih' => DB::raw("CASE WHEN selisih > 0 THEN 'menunggu_penyelesaian' ELSE 'tidak_ada' END")
        ]);

        // 5. Mutasi Stok: Tambahkan rujukan_transaksi, stok_sebelum, stok_sesudah, id_pengguna, timestamps
        Schema::table('mutasi_stok', function (Blueprint $table) {
            if (!Schema::hasColumn('mutasi_stok', 'rujukan_transaksi')) {
                $table->string('rujukan_transaksi', 50)->nullable()->after('id_mutasi');
            }
            if (!Schema::hasColumn('mutasi_stok', 'lokasi')) {
                $table->string('lokasi', 50)->nullable()->after('lokasi_tujuan');
            }
            if (!Schema::hasColumn('mutasi_stok', 'stok_sebelum')) {
                $table->integer('stok_sebelum')->default(0)->after('jumlah');
            }
            if (!Schema::hasColumn('mutasi_stok', 'stok_sesudah')) {
                $table->integer('stok_sesudah')->default(0)->after('stok_sebelum');
            }
            if (!Schema::hasColumn('mutasi_stok', 'id_pengguna')) {
                $table->string('id_pengguna', 25)->nullable()->after('keterangan');
            }
            if (!Schema::hasColumn('mutasi_stok', 'created_at')) {
                $table->timestamps();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('toko', function (Blueprint $table) {
            if (Schema::hasColumn('toko', 'is_pusat')) {
                $table->dropColumn('is_pusat');
            }
        });

        Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
            $table->dropColumn(['jumlah_transfer', 'jumlah_pembelian', 'id_transfer', 'id_pembelian']);
        });

        Schema::table('penerimaan_barang', function (Blueprint $table) {
            $table->dropColumn(['jumlah_layak']);
        });

        Schema::table('transfer_barang', function (Blueprint $table) {
            $table->dropColumn([
                'jumlah_terima_layak',
                'jumlah_rusak',
                'jumlah_kurang',
                'status_selisih',
                'penyelesaian_selisih',
                'diselesaikan_oleh',
                'tanggal_selesai_selisih',
            ]);
        });

        Schema::table('mutasi_stok', function (Blueprint $table) {
            $table->dropColumn([
                'rujukan_transaksi',
                'lokasi',
                'stok_sebelum',
                'stok_sesudah',
                'id_pengguna',
            ]);
        });
    }
};
