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

        // 1. Cabang (tabel toko): tambah kode_cabang unik
        Schema::table('toko', function (Blueprint $table) {
            if (!Schema::hasColumn('toko', 'kode_cabang')) {
                $table->string('kode_cabang', 30)->nullable()->after('id_toko');
            }
        });

        DB::table('toko')->whereNull('kode_cabang')->update([
            'kode_cabang' => DB::raw('id_toko'),
        ]);

        if ($isMysql) {
            $hasIdx = DB::select("SHOW INDEX FROM toko WHERE Key_name = 'toko_kode_cabang_unique'");
            if (empty($hasIdx)) {
                Schema::table('toko', function (Blueprint $table) {
                    $table->unique('kode_cabang', 'toko_kode_cabang_unique');
                });
            }
        }

        // 2. Lokasi Penyimpanan (1:N dari Cabang/Toko)
        if (!Schema::hasTable('lokasi_penyimpanan')) {
            Schema::create('lokasi_penyimpanan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_lokasi', 30)->primary();
                $table->string('id_cabang', 25);
                $table->string('kode_lokasi', 30);
                $table->string('nama_lokasi', 100);
                $table->string('jenis_lokasi', 40)->default('Gudang');
                $table->string('area_rak', 80)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['id_cabang', 'kode_lokasi'], 'lokasi_cabang_kode_unique');
                $table->foreign('id_cabang', 'fk_lokasi_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('restrict')->onUpdate('cascade');
            });
        }

        // Backfill default lokasi_penyimpanan per cabang (toko)
        $tokos = DB::table('toko')->get();
        foreach ($tokos as $toko) {
            $idLokasi = 'LOC-' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $toko->id_toko), 0, 15)) . '-01';
            $exists = DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->exists();
            if (!$exists) {
                DB::table('lokasi_penyimpanan')->insert([
                    'id_lokasi' => $idLokasi,
                    'id_cabang' => $toko->id_toko,
                    'kode_lokasi' => $toko->is_pusat ? 'GDG-UTAMA' : 'RAK-TOKO',
                    'nama_lokasi' => $toko->is_pusat ? 'Gudang Utama ' . $toko->nama_toko : 'Area Toko ' . $toko->nama_toko,
                    'jenis_lokasi' => $toko->is_pusat ? 'Gudang Utama' : 'Etalase & Rak Toko',
                    'area_rak' => $toko->is_pusat ? 'Rak Utama' : 'Etalase Depan',
                    'is_active' => (bool) ($toko->is_active ?? true),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        // 3. Pasang FK di stok_per_toko jika belum ada (bersihkan yatim jika ada)
        if ($isMysql && Schema::hasTable('stok_per_toko')) {
            $fks = collect(DB::select("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'stok_per_toko' AND CONSTRAINT_TYPE = 'FOREIGN KEY'"))
                ->pluck('CONSTRAINT_NAME')->toArray();

            if (!in_array('fk_stok_per_toko_barang', $fks)) {
                Schema::table('stok_per_toko', function (Blueprint $table) {
                    $table->foreign('id_barang', 'fk_stok_per_toko_barang')
                        ->references('id_barang')->on('barang')
                        ->onDelete('cascade')->onUpdate('cascade');
                });
            }
            if (!in_array('fk_stok_per_toko_toko', $fks)) {
                Schema::table('stok_per_toko', function (Blueprint $table) {
                    $table->foreign('id_toko', 'fk_stok_per_toko_toko')
                        ->references('id_toko')->on('toko')
                        ->onDelete('cascade')->onUpdate('cascade');
                });
            }
        }

        // 4. Persediaan per Lokasi
        if (!Schema::hasTable('persediaan_lokasi')) {
            Schema::create('persediaan_lokasi', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_persediaan', 30)->primary();
                $table->string('id_barang', 25);
                $table->string('id_lokasi', 30);
                $table->integer('jumlah_stok')->default(0);
                $table->timestamps();

                $table->unique(['id_barang', 'id_lokasi'], 'persediaan_barang_lokasi_unique');
                $table->foreign('id_barang', 'fk_persediaan_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_lokasi', 'fk_persediaan_lokasi')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('restrict')->onUpdate('cascade');
            });
        }

        // Backfill persediaan_lokasi dari stok_per_toko ke lokasi utama masing-masing cabang
        $stokRows = DB::table('stok_per_toko')->get();
        foreach ($stokRows as $sr) {
            $lokasiUtama = DB::table('lokasi_penyimpanan')
                ->where('id_cabang', $sr->id_toko)
                ->orderBy('created_at')
                ->first();

            if ($lokasiUtama) {
                $exists = DB::table('persediaan_lokasi')
                    ->where('id_barang', $sr->id_barang)
                    ->where('id_lokasi', $lokasiUtama->id_lokasi)
                    ->exists();

                if (!$exists) {
                    DB::table('persediaan_lokasi')->insert([
                        'id_persediaan' => 'PRS-' . strtoupper(substr(md5($sr->id_barang . '|' . $lokasiUtama->id_lokasi), 0, 12)),
                        'id_barang' => $sr->id_barang,
                        'id_lokasi' => $lokasiUtama->id_lokasi,
                        'jumlah_stok' => (int) $sr->jumlah,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }

        // 5. Batas Minimum Stok (per Barang & Cabang)
        if (!Schema::hasTable('batas_minimum_stok')) {
            Schema::create('batas_minimum_stok', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_batas_minimum', 30)->primary();
                $table->string('id_barang', 25);
                $table->string('id_cabang', 25);
                $table->integer('jumlah_minimum')->default(5);
                $table->string('ditetapkan_oleh', 25)->nullable();
                $table->dateTime('waktu_penetapan')->nullable();
                $table->timestamps();

                $table->unique(['id_barang', 'id_cabang'], 'batas_min_barang_cabang_unique');
                $table->foreign('id_barang', 'fk_batas_min_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_cabang', 'fk_batas_min_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('ditetapkan_oleh', 'fk_batas_min_pengguna')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // Backfill batas_minimum_stok dari barang.stok_minimum untuk setiap cabang aktif
        $barangs = DB::table('barang')->get();
        $pemilikId = DB::table('pengguna')->where('role', 'pemilik')->value('id_pengguna');
        foreach ($barangs as $brg) {
            foreach ($tokos as $t) {
                $exists = DB::table('batas_minimum_stok')
                    ->where('id_barang', $brg->id_barang)
                    ->where('id_cabang', $t->id_toko)
                    ->exists();
                if (!$exists) {
                    DB::table('batas_minimum_stok')->insert([
                        'id_batas_minimum' => 'MIN-' . strtoupper(substr(md5($brg->id_barang . '|' . $t->id_toko), 0, 12)),
                        'id_barang' => $brg->id_barang,
                        'id_cabang' => $t->id_toko,
                        'jumlah_minimum' => (int) ($brg->stok_minimum ?? 5),
                        'ditetapkan_oleh' => $pemilikId,
                        'waktu_penetapan' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }

        // 6. Pengajuan Kebutuhan + Detail Pengajuan Kebutuhan
        Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'nomor_pengajuan')) {
                $table->string('nomor_pengajuan', 40)->nullable()->after('id_pengajuan');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'versi_pengajuan')) {
                $table->integer('versi_pengajuan')->default(1)->after('nomor_pengajuan');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'id_cabang_pemohon')) {
                $table->string('id_cabang_pemohon', 25)->nullable()->after('lokasi_pemohon');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'id_pengaju')) {
                $table->string('id_pengaju', 25)->nullable()->after('id_pengguna');
            }
            if (!Schema::hasColumn('pengajuan_kebutuhan', 'waktu_pengajuan')) {
                $table->dateTime('waktu_pengajuan')->nullable()->after('tanggal_pengajuan');
            }
        });

        // Backfill kolom header pengajuan_kebutuhan
        $pengajuans = DB::table('pengajuan_kebutuhan')->get();
        foreach ($pengajuans as $pg) {
            $cabangId = $this->resolveCabangIdFromString($pg->lokasi_pemohon);
            $validUser = $pg->id_pengguna && DB::table('pengguna')->where('id_pengguna', $pg->id_pengguna)->exists()
                ? $pg->id_pengguna : null;

            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pg->id_pengajuan)->update([
                'nomor_pengajuan' => $pg->nomor_pengajuan ?? $pg->id_pengajuan,
                'id_cabang_pemohon' => $pg->id_cabang_pemohon ?? $cabangId,
                'id_pengaju' => $pg->id_pengaju ?? $validUser,
                'waktu_pengajuan' => $pg->waktu_pengajuan ?? ($pg->created_at ?? $pg->tanggal_pengajuan . ' 00:00:00'),
            ]);
        }

        if ($isMysql) {
            Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
                $table->foreign('id_cabang_pemohon', 'fk_pengajuan_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_pengaju', 'fk_pengajuan_pengaju')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        if (!Schema::hasTable('detail_pengajuan_kebutuhan')) {
            Schema::create('detail_pengajuan_kebutuhan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_baris_pengajuan', 30)->primary();
                $table->string('id_pengajuan', 30);
                $table->string('id_barang', 25);
                $table->integer('jumlah_diminta');
                $table->text('alasan')->nullable();
                $table->integer('jumlah_disetujui')->default(0);
                $table->integer('jumlah_untuk_pembelian')->default(0);
                $table->integer('jumlah_untuk_transfer')->default(0);
                $table->string('status_keputusan', 30)->default('menunggu');
                $table->text('catatan_keputusan')->nullable();
                $table->string('id_pemutus', 25)->nullable();
                $table->dateTime('waktu_keputusan')->nullable();
                $table->timestamps();

                $table->foreign('id_pengajuan', 'fk_detail_pengajuan_induk')
                    ->references('id_pengajuan')->on('pengajuan_kebutuhan')
                    ->onDelete('cascade')->onUpdate('cascade');
                $table->foreign('id_barang', 'fk_detail_pengajuan_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_pemutus', 'fk_detail_pengajuan_pemutus')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // Backfill detail_pengajuan_kebutuhan 1:1 untuk pengajuan lama
        foreach ($pengajuans as $pg) {
            $barisExists = DB::table('detail_pengajuan_kebutuhan')->where('id_pengajuan', $pg->id_pengajuan)->exists();
            if (!$barisExists && $pg->id_barang) {
                $statusKep = match ($pg->status) {
                    'dalam pemenuhan', 'selesai' => $pg->tindakan_arah === 'tolak' ? 'ditolak' : 'disetujui',
                    default => 'menunggu',
                };
                DB::table('detail_pengajuan_kebutuhan')->insert([
                    'id_baris_pengajuan' => 'DPG-' . strtoupper(substr(md5($pg->id_pengajuan . '|' . $pg->id_barang), 0, 12)),
                    'id_pengajuan' => $pg->id_pengajuan,
                    'id_barang' => $pg->id_barang,
                    'jumlah_diminta' => (int) $pg->jumlah,
                    'alasan' => $pg->alasan,
                    'jumlah_disetujui' => (int) ($pg->jumlah_transfer + $pg->jumlah_pembelian),
                    'jumlah_untuk_pembelian' => (int) ($pg->jumlah_pembelian ?? 0),
                    'jumlah_untuk_transfer' => (int) ($pg->jumlah_transfer ?? 0),
                    'status_keputusan' => $statusKep,
                    'catatan_keputusan' => $pg->hasil_pemeriksaan,
                    'id_pemutus' => null,
                    'waktu_keputusan' => $pg->hasil_pemeriksaan ? ($pg->updated_at ?? now()) : null,
                    'created_at' => $pg->created_at ?? now(),
                    'updated_at' => $pg->updated_at ?? now(),
                ]);
            }
        }

        // 7. Pembelian & Detail Pembelian (id_baris_pengajuan)
        Schema::table('pembelian', function (Blueprint $table) {
            if (!Schema::hasColumn('pembelian', 'nomor_pesanan')) {
                $table->string('nomor_pesanan', 30)->nullable()->after('id_pembelian');
            }
            if (!Schema::hasColumn('pembelian', 'id_cabang_penerima')) {
                $table->string('id_cabang_penerima', 25)->nullable()->after('id_supplier');
            }
            if (!Schema::hasColumn('pembelian', 'id_petugas')) {
                $table->string('id_petugas', 25)->nullable()->after('id_pengguna');
            }
            if (!Schema::hasColumn('pembelian', 'status_pesanan')) {
                $table->string('status_pesanan', 30)->nullable()->after('status');
            }
        });

        $pusatId = DB::table('toko')->where('is_pusat', 1)->value('id_toko') ?? DB::table('toko')->value('id_toko');
        $pembelians = DB::table('pembelian')->get();
        foreach ($pembelians as $pb) {
            $validUser = $pb->id_pengguna && DB::table('pengguna')->where('id_pengguna', $pb->id_pengguna)->exists()
                ? $pb->id_pengguna : null;
            DB::table('pembelian')->where('id_pembelian', $pb->id_pembelian)->update([
                'nomor_pesanan' => $pb->nomor_pesanan ?? $pb->id_pembelian,
                'id_cabang_penerima' => $pb->id_cabang_penerima ?? $pusatId,
                'id_petugas' => $pb->id_petugas ?? $validUser,
                'status_pesanan' => $pb->status_pesanan ?? $pb->status,
            ]);
        }

        if ($isMysql) {
            Schema::table('pembelian', function (Blueprint $table) {
                $table->foreign('id_cabang_penerima', 'fk_pembelian_cabang')
                    ->references('id_toko')->on('toko')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas', 'fk_pembelian_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        Schema::table('detail_pembelian', function (Blueprint $table) {
            if (!Schema::hasColumn('detail_pembelian', 'id_baris_pengajuan')) {
                $table->string('id_baris_pengajuan', 30)->nullable()->after('id_barang');
            }
        });

        if ($isMysql) {
            Schema::table('detail_pembelian', function (Blueprint $table) {
                $table->foreign('id_baris_pengajuan', 'fk_detail_pembelian_baris_pengajuan')
                    ->references('id_baris_pengajuan')->on('detail_pengajuan_kebutuhan')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 8. Penerimaan Barang (FK ke detail_pembelian)
        Schema::table('penerimaan_barang', function (Blueprint $table) {
            if (!Schema::hasColumn('penerimaan_barang', 'id_detail_pembelian')) {
                $table->string('id_detail_pembelian', 25)->nullable()->after('id_penerimaan');
            }
            if (!Schema::hasColumn('penerimaan_barang', 'catatan_pemeriksaan')) {
                $table->text('catatan_pemeriksaan')->nullable()->after('catatan');
            }
            if (!Schema::hasColumn('penerimaan_barang', 'id_petugas')) {
                $table->string('id_petugas', 25)->nullable()->after('diterima_oleh');
            }
            if (!Schema::hasColumn('penerimaan_barang', 'waktu_terima')) {
                $table->dateTime('waktu_terima')->nullable()->after('tanggal_terima');
            }
            if (!Schema::hasColumn('penerimaan_barang', 'waktu_konfirmasi')) {
                $table->dateTime('waktu_konfirmasi')->nullable()->after('waktu_terima');
            }
            if (!Schema::hasColumn('penerimaan_barang', 'status_penerimaan')) {
                $table->string('status_penerimaan', 30)->default('dikonfirmasi')->after('waktu_konfirmasi');
            }
        });

        // Backfill id_detail_pembelian jika ada penerimaan lama
        $penerimaans = DB::table('penerimaan_barang')->get();
        foreach ($penerimaans as $rcv) {
            $detailId = DB::table('detail_pembelian')
                ->where('id_pembelian', $rcv->id_pembelian)
                ->where('id_barang', $rcv->id_barang)
                ->value('id_detail_pembelian');
            DB::table('penerimaan_barang')->where('id_penerimaan', $rcv->id_penerimaan)->update([
                'id_detail_pembelian' => $rcv->id_detail_pembelian ?? $detailId,
                'waktu_terima' => $rcv->waktu_terima ?? ($rcv->created_at ?? $rcv->tanggal_terima . ' 00:00:00'),
                'waktu_konfirmasi' => $rcv->waktu_konfirmasi ?? ($rcv->created_at ?? $rcv->tanggal_terima . ' 00:00:00'),
            ]);
        }

        if ($isMysql) {
            Schema::table('penerimaan_barang', function (Blueprint $table) {
                $table->foreign('id_detail_pembelian', 'fk_penerimaan_detail_pembelian')
                    ->references('id_detail_pembelian')->on('detail_pembelian')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_pembelian', 'fk_penerimaan_pembelian')
                    ->references('id_pembelian')->on('pembelian')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_barang', 'fk_penerimaan_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_petugas', 'fk_penerimaan_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 9. Transfer Barang
        Schema::table('transfer_barang', function (Blueprint $table) {
            if (!Schema::hasColumn('transfer_barang', 'nomor_transfer')) {
                $table->string('nomor_transfer', 40)->nullable()->after('id_transfer');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_baris_pengajuan')) {
                $table->string('id_baris_pengajuan', 30)->nullable()->after('id_barang');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_cabang_asal')) {
                $table->string('id_cabang_asal', 25)->nullable()->after('id_baris_pengajuan');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_cabang_tujuan')) {
                $table->string('id_cabang_tujuan', 25)->nullable()->after('id_cabang_asal');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_lokasi_asal')) {
                $table->string('id_lokasi_asal', 30)->nullable()->after('lokasi_asal');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_lokasi_tujuan')) {
                $table->string('id_lokasi_tujuan', 30)->nullable()->after('lokasi_tujuan');
            }
            if (!Schema::hasColumn('transfer_barang', 'alasan')) {
                $table->text('alasan')->nullable()->after('id_lokasi_tujuan');
            }
            if (!Schema::hasColumn('transfer_barang', 'jumlah_disetujui')) {
                $table->integer('jumlah_disetujui')->default(0)->after('jumlah_minta');
            }
            if (!Schema::hasColumn('transfer_barang', 'catatan_keputusan')) {
                $table->text('catatan_keputusan')->nullable()->after('status_selisih');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_petugas_pengirim')) {
                $table->string('id_petugas_pengirim', 25)->nullable()->after('id_pengguna');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_petugas_penerima')) {
                $table->string('id_petugas_penerima', 25)->nullable()->after('id_petugas_pengirim');
            }
            if (!Schema::hasColumn('transfer_barang', 'id_pemutus_selisih')) {
                $table->string('id_pemutus_selisih', 25)->nullable()->after('diselesaikan_oleh');
            }
            if (!Schema::hasColumn('transfer_barang', 'waktu_permintaan')) {
                $table->dateTime('waktu_permintaan')->nullable()->after('tanggal_terima');
            }
            if (!Schema::hasColumn('transfer_barang', 'waktu_kirim')) {
                $table->dateTime('waktu_kirim')->nullable()->after('waktu_permintaan');
            }
            if (!Schema::hasColumn('transfer_barang', 'waktu_terima')) {
                $table->dateTime('waktu_terima')->nullable()->after('waktu_kirim');
            }
        });

        if ($isMysql) {
            Schema::table('transfer_barang', function (Blueprint $table) {
                $table->foreign('id_barang', 'fk_transfer_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_baris_pengajuan', 'fk_transfer_baris_pengajuan')
                    ->references('id_baris_pengajuan')->on('detail_pengajuan_kebutuhan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_cabang_asal', 'fk_transfer_cabang_asal')
                    ->references('id_toko')->on('toko')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_cabang_tujuan', 'fk_transfer_cabang_tujuan')
                    ->references('id_toko')->on('toko')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_lokasi_asal', 'fk_transfer_lokasi_asal')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_lokasi_tujuan', 'fk_transfer_lokasi_tujuan')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas_pengirim', 'fk_transfer_petugas_kirim')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas_penerima', 'fk_transfer_petugas_terima')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_pemutus_selisih', 'fk_transfer_pemutus_selisih')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        // 10. Stock Opname & Koreksi Persediaan
        Schema::table('stock_opname', function (Blueprint $table) {
            if (!Schema::hasColumn('stock_opname', 'nomor_opname')) {
                $table->string('nomor_opname', 40)->nullable()->after('id_opname');
            }
            if (!Schema::hasColumn('stock_opname', 'id_lokasi')) {
                $table->string('id_lokasi', 30)->nullable()->after('lokasi');
            }
            if (!Schema::hasColumn('stock_opname', 'periode')) {
                $table->string('periode', 30)->nullable()->after('id_lokasi');
            }
            if (!Schema::hasColumn('stock_opname', 'hasil_penelusuran')) {
                $table->text('hasil_penelusuran')->nullable()->after('selisih');
            }
            if (!Schema::hasColumn('stock_opname', 'id_petugas')) {
                $table->string('id_petugas', 25)->nullable()->after('dikonfirmasi_oleh');
            }
            if (!Schema::hasColumn('stock_opname', 'waktu_hitung')) {
                $table->dateTime('waktu_hitung')->nullable()->after('tanggal_opname');
            }
        });

        if ($isMysql) {
            Schema::table('stock_opname', function (Blueprint $table) {
                $table->foreign('id_barang', 'fk_opname_barang')
                    ->references('id_barang')->on('barang')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_lokasi', 'fk_opname_lokasi')
                    ->references('id_lokasi')->on('lokasi_penyimpanan')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_petugas', 'fk_opname_petugas')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }

        if (!Schema::hasTable('koreksi_persediaan')) {
            Schema::create('koreksi_persediaan', function (Blueprint $table) use ($isMysql) {
                if ($isMysql) {
                    $table->charset = 'utf8mb4';
                    $table->collation = 'utf8mb4_0900_ai_ci';
                }
                $table->string('id_koreksi', 30)->primary();
                $table->string('id_opname', 30);
                $table->integer('jumlah_koreksi');
                $table->text('alasan')->nullable();
                $table->string('status', 30)->default('menunggu_persetujuan');
                $table->text('catatan_keputusan')->nullable();
                $table->string('id_pengaju', 25)->nullable();
                $table->string('id_pemutus', 25)->nullable();
                $table->dateTime('waktu_pengajuan')->nullable();
                $table->dateTime('waktu_keputusan')->nullable();
                $table->dateTime('waktu_penerapan')->nullable();
                $table->timestamps();

                $table->foreign('id_opname', 'fk_koreksi_opname')
                    ->references('id_opname')->on('stock_opname')
                    ->onDelete('restrict')->onUpdate('cascade');
                $table->foreign('id_pengaju', 'fk_koreksi_pengaju')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
                $table->foreign('id_pemutus', 'fk_koreksi_pemutus')
                    ->references('id_pengguna')->on('pengguna')
                    ->onDelete('set null')->onUpdate('cascade');
            });
        }
    }

    private function resolveCabangIdFromString(?string $lokasiName): ?string
    {
        if (!$lokasiName) {
            return null;
        }
        $trim = trim($lokasiName);
        $direct = DB::table('toko')->where('id_toko', strtoupper($trim))->value('id_toko');
        if ($direct) {
            return $direct;
        }
        $byName = DB::table('toko')->where('nama_toko', $trim)->value('id_toko');
        if ($byName) {
            return $byName;
        }
        $byLike = DB::table('toko')->where('nama_toko', 'like', "%{$trim}%")->value('id_toko');
        if ($byLike) {
            return $byLike;
        }
        if (stripos($trim, 'bantul') !== false) {
            return DB::table('toko')->where('id_toko', 'BANTUL')->value('id_toko');
        }
        if (stripos($trim, 'kotagede') !== false) {
            return DB::table('toko')->where('id_toko', 'KOTAGEDE')->value('id_toko');
        }
        return null;
    }

    public function down(): void
    {
        $isMysql = DB::getDriverName() === 'mysql';

        Schema::dropIfExists('koreksi_persediaan');

        if ($isMysql) {
            Schema::table('stock_opname', function (Blueprint $table) {
                $table->dropForeign('fk_opname_barang');
                $table->dropForeign('fk_opname_lokasi');
                $table->dropForeign('fk_opname_petugas');
            });
            Schema::table('transfer_barang', function (Blueprint $table) {
                $table->dropForeign('fk_transfer_barang');
                $table->dropForeign('fk_transfer_baris_pengajuan');
                $table->dropForeign('fk_transfer_cabang_asal');
                $table->dropForeign('fk_transfer_cabang_tujuan');
                $table->dropForeign('fk_transfer_lokasi_asal');
                $table->dropForeign('fk_transfer_lokasi_tujuan');
                $table->dropForeign('fk_transfer_petugas_kirim');
                $table->dropForeign('fk_transfer_petugas_terima');
                $table->dropForeign('fk_transfer_pemutus_selisih');
            });
            Schema::table('penerimaan_barang', function (Blueprint $table) {
                $table->dropForeign('fk_penerimaan_detail_pembelian');
                $table->dropForeign('fk_penerimaan_pembelian');
                $table->dropForeign('fk_penerimaan_barang');
                $table->dropForeign('fk_penerimaan_petugas');
            });
            Schema::table('detail_pembelian', function (Blueprint $table) {
                $table->dropForeign('fk_detail_pembelian_baris_pengajuan');
            });
            Schema::table('pembelian', function (Blueprint $table) {
                $table->dropForeign('fk_pembelian_cabang');
                $table->dropForeign('fk_pembelian_petugas');
            });
            Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
                $table->dropForeign('fk_pengajuan_cabang');
                $table->dropForeign('fk_pengajuan_pengaju');
            });
            Schema::table('stok_per_toko', function (Blueprint $table) {
                $table->dropForeign('fk_stok_per_toko_barang');
                $table->dropForeign('fk_stok_per_toko_toko');
            });
        }

        Schema::table('stock_opname', function (Blueprint $table) {
            $table->dropColumn(['nomor_opname', 'id_lokasi', 'periode', 'hasil_penelusuran', 'id_petugas', 'waktu_hitung']);
        });
        Schema::table('transfer_barang', function (Blueprint $table) {
            $table->dropColumn([
                'nomor_transfer', 'id_baris_pengajuan', 'id_cabang_asal', 'id_cabang_tujuan',
                'id_lokasi_asal', 'id_lokasi_tujuan', 'alasan', 'jumlah_disetujui',
                'catatan_keputusan', 'id_petugas_pengirim', 'id_petugas_penerima',
                'id_pemutus_selisih', 'waktu_permintaan', 'waktu_kirim', 'waktu_terima',
            ]);
        });
        Schema::table('penerimaan_barang', function (Blueprint $table) {
            $table->dropColumn([
                'id_detail_pembelian', 'catatan_pemeriksaan', 'id_petugas',
                'waktu_terima', 'waktu_konfirmasi', 'status_penerimaan',
            ]);
        });
        Schema::table('detail_pembelian', function (Blueprint $table) {
            $table->dropColumn(['id_baris_pengajuan']);
        });
        Schema::table('pembelian', function (Blueprint $table) {
            $table->dropColumn(['nomor_pesanan', 'id_cabang_penerima', 'id_petugas', 'status_pesanan']);
        });

        Schema::dropIfExists('detail_pengajuan_kebutuhan');
        Schema::table('pengajuan_kebutuhan', function (Blueprint $table) {
            $table->dropColumn(['nomor_pengajuan', 'versi_pengajuan', 'id_cabang_pemohon', 'id_pengaju', 'waktu_pengajuan']);
        });

        Schema::dropIfExists('batas_minimum_stok');
        Schema::dropIfExists('persediaan_lokasi');
        Schema::dropIfExists('lokasi_penyimpanan');

        if ($isMysql) {
            Schema::table('toko', function (Blueprint $table) {
                $table->dropUnique('toko_kode_cabang_unique');
            });
        }
        Schema::table('toko', function (Blueprint $table) {
            $table->dropColumn(['kode_cabang']);
        });
    }
};
