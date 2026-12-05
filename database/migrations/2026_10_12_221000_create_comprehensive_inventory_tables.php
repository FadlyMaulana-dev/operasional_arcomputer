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
        // 1. Pastikan tabel barang punya is_active dan satuan
        Schema::table('barang', function (Blueprint $table) {
            if (!Schema::hasColumn('barang', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('nama_barang');
            }
            if (!Schema::hasColumn('barang', 'satuan')) {
                $table->string('satuan', 30)->default('Pcs')->after('tipe');
            }
        });

        // 2. Pastikan tabel supplier punya is_active
        Schema::table('supplier', function (Blueprint $table) {
            if (!Schema::hasColumn('supplier', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('nama_supplier');
            }
        });

        // 3. Pastikan tabel toko punya jenis_lokasi, alamat, is_active
        Schema::table('toko', function (Blueprint $table) {
            if (!Schema::hasColumn('toko', 'jenis_lokasi')) {
                $table->string('jenis_lokasi', 30)->default('Cabang / Toko')->after('nama_toko');
            }
            if (!Schema::hasColumn('toko', 'alamat')) {
                $table->text('alamat')->nullable()->after('jenis_lokasi');
            }
            if (!Schema::hasColumn('toko', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('alamat');
            }
        });

        // 4. Tabel Pengajuan Kebutuhan Barang
        if (!Schema::hasTable('pengajuan_kebutuhan')) {
            Schema::create('pengajuan_kebutuhan', function (Blueprint $table) {
                $table->string('id_pengajuan', 30)->primary();
                $table->string('id_barang', 25);
                $table->integer('jumlah');
                $table->string('lokasi_pemohon', 50);
                $table->text('alasan')->nullable();
                $table->string('id_pengguna', 25)->nullable();
                $table->date('tanggal_pengajuan');
                $table->string('status', 30)->default('Menunggu Pemeriksaan'); // Menunggu Pemeriksaan, Diarahkan Transfer, Usulan Pembelian, Disetujui, Ditolak, Selesai
                $table->text('hasil_pemeriksaan')->nullable();
                $table->string('tindakan_arah', 30)->nullable(); // 'transfer' atau 'pembelian'
                $table->timestamps();
            });
        }

        // 5. Tabel Transfer Barang (Permintaan, pengiriman, penerimaan, selisih)
        if (!Schema::hasTable('transfer_barang')) {
            Schema::create('transfer_barang', function (Blueprint $table) {
                $table->string('id_transfer', 30)->primary();
                $table->string('id_barang', 25);
                $table->string('lokasi_asal', 50);
                $table->string('lokasi_tujuan', 50);
                $table->integer('jumlah_minta');
                $table->integer('jumlah_kirim')->default(0);
                $table->integer('jumlah_terima')->default(0);
                $table->integer('selisih')->default(0);
                $table->string('status', 30)->default('Diajukan'); // Diajukan, Dalam Pengiriman, Diterima Lengkap, Diterima Selisih, Dibatalkan
                $table->text('catatan')->nullable();
                $table->string('id_pengguna', 25)->nullable();
                $table->date('tanggal_kirim')->nullable();
                $table->date('tanggal_terima')->nullable();
                $table->timestamps();
            });
        }

        // 6. Tabel Stock Opname (Fisik, Sistem, Selisih, Alasan, Konfirmasi Koreksi)
        if (!Schema::hasTable('stock_opname')) {
            Schema::create('stock_opname', function (Blueprint $table) {
                $table->string('id_opname', 30)->primary();
                $table->string('id_barang', 25);
                $table->string('lokasi', 50);
                $table->integer('stok_sistem');
                $table->integer('stok_fisik');
                $table->integer('selisih'); // fisik - sistem
                $table->text('alasan')->nullable();
                $table->string('status', 30)->default('Menunggu Konfirmasi'); // Menunggu Konfirmasi, Disesuaikan, Ditolak
                $table->string('dikonfirmasi_oleh', 50)->nullable();
                $table->dateTime('tanggal_opname');
                $table->dateTime('tanggal_konfirmasi')->nullable();
                $table->timestamps();
            });
        }

        // 7. Tabel Penerimaan PO (Pemeriksaan terhadap PO, diterima, ditolak, kondisi barang, penerimaan sebagian)
        if (!Schema::hasTable('penerimaan_barang')) {
            Schema::create('penerimaan_barang', function (Blueprint $table) {
                $table->string('id_penerimaan', 30)->primary();
                $table->string('id_pembelian', 25);
                $table->string('id_barang', 25);
                $table->integer('jumlah_dipesan');
                $table->integer('jumlah_diterima');
                $table->integer('jumlah_ditolak')->default(0);
                $table->string('kondisi_barang', 50)->default('Baik'); // Baik, Rusak Sebagian, Rusak Total, Tidak Sesuai
                $table->string('lokasi_penerimaan', 50)->default('Gudang Utama');
                $table->text('catatan')->nullable();
                $table->string('diterima_oleh', 50)->nullable();
                $table->date('tanggal_terima');
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('penerimaan_barang');
        Schema::dropIfExists('stock_opname');
        Schema::dropIfExists('transfer_barang');
        Schema::dropIfExists('pengajuan_kebutuhan');

        Schema::table('toko', function (Blueprint $table) {
            $table->dropColumn(['jenis_lokasi', 'alamat', 'is_active']);
        });

        Schema::table('supplier', function (Blueprint $table) {
            $table->dropColumn(['is_active']);
        });

        Schema::table('barang', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'satuan']);
        });
    }
};
