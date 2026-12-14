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

        // 1. Ketentuan Diskon
        if (!Schema::hasTable('ketentuan_diskon')) {
            Schema::create('ketentuan_diskon', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_diskon', 30)->primary();
                $table->string('nama_diskon', 100);
                $table->string('jenis_diskon', 20)->default('persentase'); // persentase | nominal
                $table->decimal('nilai_diskon', 12, 2)->default(0);
                $table->boolean('is_active')->default(true);
                $table->string('ditetapkan_oleh', 25)->nullable();
                $table->dateTime('waktu_penetapan')->nullable();
                $table->timestamps();

                $table->foreign('ditetapkan_oleh', 'fk_diskon_pengguna')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 2. Penjualan & Detail Penjualan
        Schema::table('penjualan', function (Blueprint $table) {
            if (!Schema::hasColumn('penjualan', 'nomor_transaksi')) {
                $table->string('nomor_transaksi', 40)->nullable()->after('id_penjualan');
            }
            if (!Schema::hasColumn('penjualan', 'id_cabang')) {
                $table->string('id_cabang', 25)->nullable()->after('nomor_transaksi');
            }
            if (!Schema::hasColumn('penjualan', 'id_kasir')) {
                $table->string('id_kasir', 25)->nullable()->after('id_pengguna');
            }
            if (!Schema::hasColumn('penjualan', 'id_diskon')) {
                $table->string('id_diskon', 30)->nullable()->after('id_kasir');
            }
            if (!Schema::hasColumn('penjualan', 'total_sebelum_diskon')) {
                $table->decimal('total_sebelum_diskon', 12, 2)->default(0)->after('tanggal_penjualan');
            }
            if (!Schema::hasColumn('penjualan', 'nominal_diskon')) {
                $table->decimal('nominal_diskon', 12, 2)->default(0)->after('total_sebelum_diskon');
            }
            if (!Schema::hasColumn('penjualan', 'jumlah_diterima')) {
                $table->decimal('jumlah_diterima', 12, 2)->default(0)->after('metode_pembayaran');
            }
            if (!Schema::hasColumn('penjualan', 'kembalian')) {
                $table->decimal('kembalian', 12, 2)->default(0)->after('jumlah_diterima');
            }
            if (!Schema::hasColumn('penjualan', 'status_pembayaran')) {
                $table->string('status_pembayaran', 30)->default('lunas')->after('kembalian');
            }
            if (!Schema::hasColumn('penjualan', 'status_transaksi')) {
                $table->string('status_transaksi', 30)->default('selesai')->after('status_pembayaran');
            }
            if (!Schema::hasColumn('penjualan', 'created_at')) {
                $table->timestamps();
            }
        });

        $pusatId = DB::table('toko')->where('is_pusat', 1)->value('id_toko') ?? DB::table('toko')->value('id_toko');
        $penjualans = DB::table('penjualan')->get();
        foreach ($penjualans as $pj) {
            $validUser = $pj->id_pengguna && DB::table('pengguna')->where('id_pengguna', $pj->id_pengguna)->exists()
                ? $pj->id_pengguna : null;
            DB::table('penjualan')->where('id_penjualan', $pj->id_penjualan)->update([
                'nomor_transaksi' => $pj->nomor_transaksi ?? $pj->id_penjualan,
                'id_cabang' => $pj->id_cabang ?? $pusatId,
                'id_kasir' => $pj->id_kasir ?? $validUser,
                'total_sebelum_diskon' => $pj->total_sebelum_diskon > 0 ? $pj->total_sebelum_diskon : ($pj->total_bayar ?? 0),
                'jumlah_diterima' => $pj->jumlah_diterima > 0 ? $pj->jumlah_diterima : ($pj->total_bayar ?? 0),
                'status_pembayaran' => $pj->status_pembayaran ?: 'lunas',
                'status_transaksi' => $pj->status_transaksi ?: 'selesai',
            ]);
        }

        if ($isMysql) {
            Schema::table('penjualan', function (Blueprint $table) {
                $table->foreign('id_cabang', 'fk_penjualan_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_kasir', 'fk_penjualan_kasir')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_diskon', 'fk_penjualan_diskon')
                    ->references('id_diskon')->on('ketentuan_diskon')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        Schema::table('detail_penjualan', function (Blueprint $table) {
            if (!Schema::hasColumn('detail_penjualan', 'id_lokasi_asal')) {
                $table->string('id_lokasi_asal', 30)->nullable()->after('id_barang');
            }
        });

        if ($isMysql) {
            Schema::table('detail_penjualan', function (Blueprint $table) {
                $table->foreign('id_lokasi_asal', 'fk_detail_penjualan_lokasi')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 3. Perangkat Pelanggan
        if (!Schema::hasTable('perangkat_pelanggan')) {
            Schema::create('perangkat_pelanggan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_perangkat', 30)->primary();
                $table->string('id_pelanggan', 25);
                $table->string('jenis_perangkat', 60);
                $table->string('merek', 60)->nullable();
                $table->string('tipe', 80)->nullable();
                $table->string('nomor_seri', 80)->nullable();
                $table->timestamps();

                $table->foreign('id_pelanggan', 'fk_perangkat_pelanggan')
                    ->references('id_pelanggan')->on('pelanggan')
                    ->onDelete('restrict')->onUpdate('cascade');
            });
        }

        // 4. Servis (tambah nomor_servis, id_perangkat, id_cabang, id_teknisi_penerima, waktu_pendaftaran)
        Schema::table('servis', function (Blueprint $table) {
            if (!Schema::hasColumn('servis', 'nomor_servis')) {
                $table->string('nomor_servis', 40)->nullable()->after('id_servis');
            }
            if (!Schema::hasColumn('servis', 'id_perangkat')) {
                $table->string('id_perangkat', 30)->nullable()->after('id_pelanggan');
            }
            if (!Schema::hasColumn('servis', 'id_cabang')) {
                $table->string('id_cabang', 25)->nullable()->after('id_perangkat');
            }
            if (!Schema::hasColumn('servis', 'id_teknisi_penerima')) {
                $table->string('id_teknisi_penerima', 25)->nullable()->after('id_pengguna');
            }
            if (!Schema::hasColumn('servis', 'waktu_pendaftaran')) {
                $table->dateTime('waktu_pendaftaran')->nullable()->after('tanggal_servis');
            }
            if (!Schema::hasColumn('servis', 'created_at')) {
                $table->timestamps();
            }
        });

        $servisRows = DB::table('servis')->get();
        foreach ($servisRows as $sv) {
            $validTech = $sv->id_pengguna && DB::table('pengguna')->where('id_pengguna', $sv->id_pengguna)->exists()
                ? $sv->id_pengguna : null;
            DB::table('servis')->where('id_servis', $sv->id_servis)->update([
                'nomor_servis' => $sv->nomor_servis ?? $sv->id_servis,
                'id_cabang' => $sv->id_cabang ?? $pusatId,
                'id_teknisi_penerima' => $sv->id_teknisi_penerima ?? $validTech,
                'waktu_pendaftaran' => $sv->waktu_pendaftaran ?? ($sv->tanggal_servis . ' 00:00:00'),
            ]);
        }

        if ($isMysql) {
            Schema::table('servis', function (Blueprint $table) {
                $table->foreign('id_perangkat', 'fk_servis_perangkat')
                    ->references('id_perangkat')->on('perangkat_pelanggan')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_cabang', 'fk_servis_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_teknisi_penerima', 'fk_servis_teknisi_penerima')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 5. Pemeriksaan Servis
        if (!Schema::hasTable('pemeriksaan_servis')) {
            Schema::create('pemeriksaan_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_pemeriksaan', 30)->primary();
                $table->string('id_servis', 25);
                $table->string('jenis_pemeriksaan', 50)->default('Pemeriksaan Awal');
                $table->string('komponen', 120)->nullable();
                $table->text('kondisi_awal')->nullable();
                $table->text('kelengkapan')->nullable();
                $table->text('hasil_pemeriksaan')->nullable();
                $table->text('diagnosis')->nullable();
                $table->string('rujukan_foto', 255)->nullable();
                $table->string('id_teknisi', 25)->nullable();
                $table->dateTime('waktu_pemeriksaan')->nullable();
                $table->timestamps();

                $table->foreign('id_servis', 'fk_pemeriksaan_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_pemeriksaan_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 6. Rekomendasi Perbaikan
        if (!Schema::hasTable('rekomendasi_perbaikan')) {
            Schema::create('rekomendasi_perbaikan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_rekomendasi', 30)->primary();
                $table->string('id_pemeriksaan', 30);
                $table->text('uraian_rekomendasi');
                $table->string('pilihan_pelanggan', 30)->default('menunggu'); // menunggu | disetujui | ditolak
                $table->dateTime('waktu_pilihan')->nullable();
                $table->text('catatan')->nullable();
                $table->timestamps();

                $table->foreign('id_pemeriksaan', 'fk_rekomendasi_pemeriksaan')
                    ->references('id_pemeriksaan')->on('pemeriksaan_servis')
                    ->onDelete('cascade')->onUpdate('cascade');
            });
        }

        // 7. Estimasi Servis
        if (!Schema::hasTable('estimasi_servis')) {
            Schema::create('estimasi_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_estimasi', 30)->primary();
                $table->string('id_servis', 25);
                $table->integer('nomor_versi')->default(1);
                $table->string('estimasi_waktu', 80)->nullable();
                $table->decimal('total_estimasi', 12, 2)->default(0);
                $table->string('status_estimasi', 30)->default('diajukan'); // draf | diajukan | disetujui | ditolak | direvisi
                $table->string('keputusan_pelanggan', 30)->default('menunggu'); // menunggu | setuju | tolak | revisi
                $table->dateTime('waktu_keputusan')->nullable();
                $table->string('id_teknisi', 25)->nullable();
                $table->timestamps();

                $table->unique(['id_servis', 'nomor_versi'], 'estimasi_servis_versi_unique');
                $table->foreign('id_servis', 'fk_estimasi_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_estimasi_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 8. Detail Estimasi Servis
        if (!Schema::hasTable('detail_estimasi_servis')) {
            Schema::create('detail_estimasi_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_detail_estimasi', 30)->primary();
                $table->string('id_estimasi', 30);
                $table->string('id_rekomendasi', 30)->nullable();
                $table->string('id_barang', 25)->nullable();
                $table->string('jenis_biaya', 30)->default('jasa'); // jasa | sparepart | lainnya
                $table->string('uraian', 255);
                $table->integer('jumlah')->default(1);
                $table->decimal('harga_satuan', 12, 2)->default(0);
                $table->decimal('subtotal', 12, 2)->default(0);
                $table->timestamps();

                $table->foreign('id_estimasi', 'fk_detail_estimasi_induk')
                    ->references('id_estimasi')->on('estimasi_servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_rekomendasi', 'fk_detail_estimasi_rekomendasi')
                    ->references('id_rekomendasi')->on('rekomendasi_perbaikan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_barang', 'fk_detail_estimasi_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
            });
        }

        // 9. Kebutuhan Sparepart Servis
        if (!Schema::hasTable('kebutuhan_sparepart_servis')) {
            Schema::create('kebutuhan_sparepart_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_kebutuhan_sparepart', 30)->primary();
                $table->string('id_servis', 25);
                $table->string('id_barang', 25);
                $table->string('id_detail_estimasi', 30)->nullable();
                $table->integer('jumlah_dibutuhkan');
                $table->integer('jumlah_disetujui')->default(0);
                $table->string('status_pemenuhan', 30)->default('menunggu'); // menunggu | tersedia | dalam_pemenuhan | terpenuhi_sebagian | terpenuhi | batal
                $table->string('id_transfer', 30)->nullable();
                $table->string('id_baris_pengajuan', 30)->nullable();
                $table->string('id_teknisi', 25)->nullable();
                $table->dateTime('waktu_pencatatan')->nullable();
                $table->timestamps();

                $table->foreign('id_servis', 'fk_kebutuhan_sp_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_barang', 'fk_kebutuhan_sp_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_detail_estimasi', 'fk_kebutuhan_sp_detail_est')
                    ->references('id_detail_estimasi')->on('detail_estimasi_servis')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_transfer', 'fk_kebutuhan_sp_transfer')
                    ->references('id_transfer')->on('transfer_barang')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_baris_pengajuan', 'fk_kebutuhan_sp_pengajuan')
                    ->references('id_baris_pengajuan')->on('detail_pengajuan_kebutuhan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_kebutuhan_sp_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 10. Pemakaian Sparepart Servis
        if (!Schema::hasTable('pemakaian_sparepart_servis')) {
            Schema::create('pemakaian_sparepart_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_pemakaian', 30)->primary();
                $table->string('id_kebutuhan_sparepart', 30);
                $table->string('id_lokasi_asal', 30);
                $table->integer('jumlah_dipakai');
                $table->string('id_teknisi', 25)->nullable();
                $table->dateTime('waktu_konfirmasi');
                $table->timestamps();

                $table->foreign('id_kebutuhan_sparepart', 'fk_pemakaian_kebutuhan')
                    ->references('id_kebutuhan_sparepart')->on('kebutuhan_sparepart_servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_lokasi_asal', 'fk_pemakaian_lokasi')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_pemakaian_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 11. Tindakan Perbaikan
        if (!Schema::hasTable('tindakan_perbaikan')) {
            Schema::create('tindakan_perbaikan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_tindakan', 30)->primary();
                $table->string('id_servis', 25);
                $table->string('id_rekomendasi', 30)->nullable();
                $table->string('jenis_tindakan', 60);
                $table->text('uraian_tindakan');
                $table->text('kendala')->nullable();
                $table->text('hasil_tindakan')->nullable();
                $table->string('id_teknisi', 25)->nullable();
                $table->dateTime('waktu_pencatatan');
                $table->timestamps();

                $table->foreign('id_servis', 'fk_tindakan_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_rekomendasi', 'fk_tindakan_rekomendasi')
                    ->references('id_rekomendasi')->on('rekomendasi_perbaikan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_tindakan_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 12. Pemeriksaan Akhir Servis
        if (!Schema::hasTable('pemeriksaan_akhir_servis')) {
            Schema::create('pemeriksaan_akhir_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_pemeriksaan_akhir', 30)->primary();
                $table->string('id_servis', 25);
                $table->text('hasil_pengujian');
                $table->string('status_kelulusan', 30)->default('lulus'); // lulus | tidak_lulus
                $table->text('catatan')->nullable();
                $table->string('id_teknisi', 25)->nullable();
                $table->dateTime('waktu_pemeriksaan');
                $table->timestamps();

                $table->foreign('id_servis', 'fk_pemeriksaan_akhir_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_teknisi', 'fk_pemeriksaan_akhir_teknisi')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 13. Riwayat Verifikasi Biaya Servis
        if (!Schema::hasTable('riwayat_verifikasi_biaya_servis')) {
            Schema::create('riwayat_verifikasi_biaya_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_verifikasi', 30)->primary();
                $table->string('id_servis', 25);
                $table->string('id_estimasi', 30)->nullable();
                $table->string('jenis_peristiwa', 40); // kirim_nota | koreksi | kirim_ulang | konfirmasi_biaya
                $table->text('catatan_koreksi')->nullable();
                $table->decimal('biaya_akhir', 12, 2)->nullable();
                $table->string('id_petugas', 25)->nullable();
                $table->dateTime('waktu_peristiwa');
                $table->timestamps();

                $table->foreign('id_servis', 'fk_verifikasi_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_estimasi', 'fk_verifikasi_estimasi')
                    ->references('id_estimasi')->on('estimasi_servis')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas', 'fk_verifikasi_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 14. Tagihan Servis (1 : 0..1 dari Servis)
        if (!Schema::hasTable('tagihan_servis')) {
            Schema::create('tagihan_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_tagihan_servis', 30)->primary();
                $table->string('id_servis', 25)->unique('tagihan_servis_id_servis_unique');
                $table->string('id_estimasi_disetujui', 30)->nullable();
                $table->decimal('biaya_jasa', 12, 2)->default(0);
                $table->decimal('biaya_sparepart', 12, 2)->default(0);
                $table->decimal('total_tagihan', 12, 2)->default(0);
                $table->string('status_tagihan', 30)->default('belum_dibayar'); // belum_dibayar | lunas | tidak_ada_tagihan
                $table->string('id_petugas_konfirmasi', 25)->nullable();
                $table->dateTime('waktu_konfirmasi_biaya')->nullable();
                $table->timestamps();

                $table->foreign('id_servis', 'fk_tagihan_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_estimasi_disetujui', 'fk_tagihan_estimasi')
                    ->references('id_estimasi')->on('estimasi_servis')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas_konfirmasi', 'fk_tagihan_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 15. Pembayaran Servis (1 : 0..1 dari Tagihan Servis)
        if (!Schema::hasTable('pembayaran_servis')) {
            Schema::create('pembayaran_servis', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_pembayaran_servis', 30)->primary();
                $table->string('id_tagihan_servis', 30)->unique('pembayaran_servis_tagihan_unique');
                $table->string('nomor_bukti', 40)->unique('pembayaran_servis_bukti_unique');
                $table->string('metode_pembayaran', 30);
                $table->decimal('nominal_pembayaran', 12, 2);
                $table->decimal('jumlah_diterima', 12, 2);
                $table->decimal('kembalian', 12, 2)->default(0);
                $table->string('status_pembayaran', 30)->default('lunas');
                $table->string('id_kasir', 25)->nullable();
                $table->dateTime('waktu_bayar');
                $table->string('rujukan_bukti', 255)->nullable();
                $table->timestamps();

                $table->foreign('id_tagihan_servis', 'fk_pembayaran_tagihan')
                    ->references('id_tagihan_servis')->on('tagihan_servis')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_kasir', 'fk_pembayaran_kasir')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 16. Penyerahan Unit (1 : 0..1 dari Servis)
        if (!Schema::hasTable('penyerahan_unit')) {
            Schema::create('penyerahan_unit', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_penyerahan', 30)->primary();
                $table->string('id_servis', 25)->unique('penyerahan_unit_servis_unique');
                $table->string('id_petugas', 25)->nullable();
                $table->string('nama_penerima', 100);
                $table->dateTime('waktu_penyerahan');
                $table->text('kelengkapan_dikembalikan')->nullable();
                $table->text('catatan_penyerahan')->nullable();
                $table->string('cakupan_garansi', 120)->nullable();
                $table->string('durasi_garansi', 50)->nullable();
                $table->date('tanggal_akhir_garansi')->nullable();
                $table->text('ketentuan_garansi')->nullable();
                $table->timestamps();

                $table->foreign('id_servis', 'fk_penyerahan_servis')
                    ->references('id_servis')->on('servis')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_petugas', 'fk_penyerahan_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }
    }

    public function down(): void
    {
        $isMysql = DB::getDriverName() === 'mysql';

        Schema::dropIfExists('penyerahan_unit');
        Schema::dropIfExists('pembayaran_servis');
        Schema::dropIfExists('tagihan_servis');
        Schema::dropIfExists('riwayat_verifikasi_biaya_servis');
        Schema::dropIfExists('pemeriksaan_akhir_servis');
        Schema::dropIfExists('tindakan_perbaikan');
        Schema::dropIfExists('pemakaian_sparepart_servis');
        Schema::dropIfExists('kebutuhan_sparepart_servis');
        Schema::dropIfExists('detail_estimasi_servis');
        Schema::dropIfExists('estimasi_servis');
        Schema::dropIfExists('rekomendasi_perbaikan');
        Schema::dropIfExists('pemeriksaan_servis');

        if ($isMysql) {
            Schema::table('servis', function (Blueprint $table) {
                $table->dropForeign('fk_servis_perangkat');
                $table->dropForeign('fk_servis_cabang');
                $table->dropForeign('fk_servis_teknisi_penerima');
            });
        }
        Schema::table('servis', function (Blueprint $table) {
            $table->dropColumn(['nomor_servis', 'id_perangkat', 'id_cabang', 'id_teknisi_penerima', 'waktu_pendaftaran', 'created_at', 'updated_at']);
        });

        Schema::dropIfExists('perangkat_pelanggan');

        if ($isMysql) {
            Schema::table('detail_penjualan', function (Blueprint $table) {
                $table->dropForeign('fk_detail_penjualan_lokasi');
            });
            Schema::table('penjualan', function (Blueprint $table) {
                $table->dropForeign('fk_penjualan_cabang');
                $table->dropForeign('fk_penjualan_kasir');
                $table->dropForeign('fk_penjualan_diskon');
            });
        }

        Schema::table('detail_penjualan', function (Blueprint $table) {
            $table->dropColumn(['id_lokasi_asal']);
        });
        Schema::table('penjualan', function (Blueprint $table) {
            $table->dropColumn([
                'nomor_transaksi', 'id_cabang', 'id_kasir', 'id_diskon',
                'total_sebelum_diskon', 'nominal_diskon', 'jumlah_diterima',
                'kembalian', 'status_pembayaran', 'status_transaksi',
                'created_at', 'updated_at',
            ]);
        });

        Schema::dropIfExists('ketentuan_diskon');
    }
};
