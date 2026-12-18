<?php

namespace App\Services;

use App\Models\Toko;
use Exception;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class InventoryService
{
    public static function refreshServiceNeeds(string $item, string $branch, int $stock): void
    {
        $pending = DB::table('kebutuhan_sparepart_servis')
            ->where('id_barang', $item)
            ->whereIn('id_servis', DB::table('servis')->select('id_servis')->where('id_cabang', $branch))
            ->whereIn('status_pemenuhan', ['menunggu', 'tersedia']);
        (clone $pending)->where('status_pemenuhan', 'menunggu')
            ->whereBetween('jumlah_disetujui', [1, $stock])
            ->update(['status_pemenuhan' => 'tersedia', 'updated_at' => now()]);
        $pending->where('status_pemenuhan', 'tersedia')
            ->where(fn ($q) => $q->where('jumlah_disetujui', '<=', 0)->orWhere('jumlah_disetujui', '>', $stock))
            ->update(['status_pemenuhan' => 'menunggu', 'updated_at' => now()]);
    }

    /**
     * Mendapatkan lokasi/cabang yang ditetapkan sebagai Gudang Pusat / Sumber.
     */
    public static function getGudangPusat(): Toko
    {
        $pusat = Toko::getPusat();
        if (!$pusat) {
            $pusat = Toko::first() ?? new Toko([
                'id_toko' => 'PUSAT',
                'kode_cabang' => 'PUSAT',
                'nama_toko' => 'Gudang Pusat',
                'jenis_lokasi' => 'Pusat & Gudang Sumber',
                'is_pusat' => true,
                'is_active' => true,
            ]);
        }
        return $pusat;
    }

    public static function stokKritisCabang(?string $branch = null): \Illuminate\Database\Query\Builder
    {
        return DB::table('barang as b')->crossJoin('toko as t')
            ->leftJoin('kategori as k', 'k.id_kategori', 'b.id_kategori')
            ->leftJoin('stok_per_toko as s', fn ($j) => $j->on('s.id_barang', 'b.id_barang')->on('s.id_toko', 't.id_toko'))
            ->leftJoin('batas_minimum_stok as bm', fn ($j) => $j->on('bm.id_barang', 'b.id_barang')->on('bm.id_cabang', 't.id_toko'))
            ->where('b.is_active', 1)->where('t.is_active', 1)
            ->when($branch && $branch !== 'semua', fn ($q) => $q->where('t.id_toko', $branch))
            ->whereRaw('COALESCE(s.jumlah, 0) <= COALESCE(bm.jumlah_minimum, b.stok_minimum, 5)')
            ->select('t.id_toko', 't.nama_toko', 'b.id_barang', 'b.nama_barang', 'b.satuan', 'k.nama_kategori')
            ->selectRaw('COALESCE(s.jumlah, 0) as total_stok, COALESCE(bm.jumlah_minimum, b.stok_minimum, 5) as stok_minimum');
    }

    /**
     * Menemukan ID Cabang (Toko) berdasarkan nama atau ID string.
     */
    public static function resolveIdToko(string $lokasiNameOrId): string
    {
        $trim = trim($lokasiNameOrId);

        $byLokasi = DB::table('lokasi_penyimpanan')->where('id_lokasi', $trim)->first();
        if ($byLokasi) {
            return $byLokasi->id_cabang;
        }

        $byKey = Toko::find(strtoupper($trim));
        if ($byKey) {
            return $byKey->id_toko;
        }

        $byName = Toko::where('nama_toko', $trim)->first();
        if ($byName) {
            return $byName->id_toko;
        }

        $byLike = Toko::where('nama_toko', 'like', "%{$trim}%")->first();
        if ($byLike) {
            return $byLike->id_toko;
        }

        if (stripos($trim, 'bantul') !== false) {
            return 'BANTUL';
        }
        if (stripos($trim, 'kotagede') !== false) {
            return 'KOTAGEDE';
        }

        return self::getGudangPusat()->id_toko;
    }

    /**
     * Mendapatkan atau membuat lokasi penyimpanan utama untuk cabang tertentu.
     */
    public static function resolveDefaultLokasiPenyimpanan(string $idCabang): ?object
    {
        $lokasi = DB::table('lokasi_penyimpanan')
            ->where('id_cabang', $idCabang)
            ->where('is_active', 1)
            ->orderByRaw("CASE WHEN kode_lokasi LIKE '%-GDG' THEN 0 WHEN jenis_lokasi LIKE 'Gudang%' THEN 1 ELSE 2 END")
            ->orderBy('created_at', 'asc')
            ->first();

        if ($lokasi) {
            return $lokasi;
        }

        $toko = Toko::find($idCabang);
        if (!$toko) {
            return null;
        }

        $idLokasi = 'LOC-' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $toko->id_toko), 0, 15)) . '-01';
        $existing = DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->first();
        if ($existing) {
            return $existing;
        }

        DB::table('lokasi_penyimpanan')->insert([
            'id_lokasi' => $idLokasi,
            'id_cabang' => $toko->id_toko,
            'kode_lokasi' => $toko->is_pusat ? 'GDG-UTAMA' : 'RAK-TOKO',
            'nama_lokasi' => $toko->is_pusat ? 'Gudang Utama ' . $toko->nama_toko : 'Area Toko ' . $toko->nama_toko,
            'jenis_lokasi' => $toko->is_pusat ? 'Gudang Utama' : 'Etalase & Rak Toko',
            'area_rak' => $toko->is_pusat ? 'Rak Utama' : 'Etalase Depan',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->first();
    }

    /**
     * Mengambil stok cabang saat ini (agregasi dari persediaan_lokasi / stok_per_toko).
     */
    public static function getStokLokasi(string $idBarang, string $idToko, bool $lock = false): int
    {
        $q = DB::table('stok_per_toko')
            ->where('id_barang', $idBarang)
            ->where('id_toko', $idToko);

        if ($lock) {
            $q->lockForUpdate();
        }

        return (int) ($q->value('jumlah') ?? 0);
    }

    /**
     * Mengambil stok pada lokasi penyimpanan fisik tertentu (persediaan_lokasi).
     */
    public static function getStokByLokasiPenyimpanan(string $idBarang, string $idLokasi, bool $lock = false): int
    {
        $q = DB::table('persediaan_lokasi')
            ->where('id_barang', $idBarang)
            ->where('id_lokasi', $idLokasi);

        if ($lock) {
            $q->lockForUpdate();
        }

        return (int) ($q->value('jumlah_stok') ?? 0);
    }

    /**
     * Mutasi & perubahan stok secara atomik pada persediaan_lokasi, stok_per_toko, barang, dan mutasi_stok.
     *
     * @throws Exception
     */
    public static function adjustStock(
        string $idBarang,
        string $idToko,
        int $qtyDelta,
        string $jenisMutasi,
        ?string $rujukanTransaksi,
        string $keterangan,
        ?string $lokasiAsal = null,
        ?string $lokasiTujuan = null,
        ?string $idPengguna = null,
        bool $allowNegative = false,
        ?string $idLokasiPenyimpanan = null,
        ?string $idLokasiAsal = null,
        ?string $idLokasiTujuan = null,
        ?string $idPenerimaan = null,
        ?string $idTransfer = null,
        ?string $idDetailPenjualan = null,
        ?string $idPemakaianSparepart = null,
        ?string $idKoreksi = null,
        ?string $kunciIdempotensi = null
    ): array {
        if ($kunciIdempotensi !== null) {
            $existingMutasi = DB::table('mutasi_stok')
                ->where('kunci_idempotensi', $kunciIdempotensi)
                ->first();
            if ($existingMutasi) {
                throw new Exception("Mutasi stok duplikat dicegah (kunci: {$kunciIdempotensi}).");
            }
        }

        $barang = DB::table('barang')->where('id_barang', $idBarang)->lockForUpdate()->first();
        if (!$barang) {
            throw new Exception("Barang dengan ID {$idBarang} tidak ditemukan.");
        }

        // Jika idLokasiPenyimpanan diberikan, validasi lokasinya dan gunakan cabangnya
        $lokasiObj = null;
        if ($idLokasiPenyimpanan) {
            $lokasiObj = DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasiPenyimpanan)->first();
            if (!$lokasiObj || !$lokasiObj->is_active) {
                throw new Exception("Lokasi penyimpanan {$idLokasiPenyimpanan} tidak ditemukan.");
            }
            if ($lokasiObj->id_cabang !== $idToko) {
                throw new Exception('Rak tidak sesuai dengan cabang transaksi.');
            }
            $idTokoClean = $lokasiObj->id_cabang;
        } else {
            $idTokoClean = self::resolveIdToko($idToko);
            $lokasiObj = self::resolveDefaultLokasiPenyimpanan($idTokoClean);
            $idLokasiPenyimpanan = $lokasiObj?->id_lokasi;
        }

        $tokoObj = Toko::find($idTokoClean);
        $namaCabang = $tokoObj ? $tokoObj->nama_toko : $idTokoClean;
        $namaLokasiLabel = $lokasiObj ? "{$namaCabang} ({$lokasiObj->kode_lokasi})" : $namaCabang;

        // Kunci dan perbarui persediaan_lokasi jika lokasi penyimpanan ada
        $stokSebelum = 0;
        $stokSesudah = 0;

        if ($idLokasiPenyimpanan) {
            $persediaan = DB::table('persediaan_lokasi')
                ->where('id_barang', $idBarang)
                ->where('id_lokasi', $idLokasiPenyimpanan)
                ->lockForUpdate()
                ->first();

            // Jika belum ada record persediaan_lokasi tetapi ada stok_per_toko legacy, sinkronkan dulu
            if (!$persediaan) {
                $legacyTokoQty = (int) (DB::table('stok_per_toko')
                    ->where('id_barang', $idBarang)
                    ->where('id_toko', $idTokoClean)
                    ->value('jumlah') ?? 0);

                $existingAnyLoc = DB::table('persediaan_lokasi as pl')
                    ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pl.id_lokasi')
                    ->where('pl.id_barang', $idBarang)
                    ->where('lp.id_cabang', $idTokoClean)
                    ->exists();

                $initialQty = $existingAnyLoc ? 0 : $legacyTokoQty;
                $stokSebelum = $initialQty;
                $stokSesudah = $stokSebelum + $qtyDelta;

                if (!$allowNegative && $stokSesudah < 0) {
                    throw new Exception("Stok tidak mencukupi di {$namaLokasiLabel}. Stok tersedia: {$stokSebelum}, dibutuhkan: " . abs($qtyDelta));
                }

                DB::table('persediaan_lokasi')->insert([
                    'id_persediaan' => 'PRS-' . strtoupper(substr(md5($idBarang . '|' . $idLokasiPenyimpanan), 0, 12)),
                    'id_barang' => $idBarang,
                    'id_lokasi' => $idLokasiPenyimpanan,
                    'jumlah_stok' => max(0, $stokSesudah),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } else {
                $stokSebelum = (int) $persediaan->jumlah_stok;
                $stokSesudah = $stokSebelum + $qtyDelta;

                if (!$allowNegative && $stokSesudah < 0) {
                    throw new Exception("Stok tidak mencukupi di {$namaLokasiLabel}. Stok tersedia: {$stokSebelum}, dibutuhkan: " . abs($qtyDelta));
                }

                DB::table('persediaan_lokasi')
                    ->where('id_persediaan', $persediaan->id_persediaan)
                    ->update([
                        'jumlah_stok' => $stokSesudah,
                        'updated_at' => now(),
                    ]);
            }

            // Agregasi total stok cabang dari semua persediaan_lokasi di cabang tsb
            $totalCabang = (int) DB::table('persediaan_lokasi as pl')
                ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pl.id_lokasi')
                ->where('pl.id_barang', $idBarang)
                ->where('lp.id_cabang', $idTokoClean)
                ->sum('pl.jumlah_stok');

            $tokoRecord = DB::table('stok_per_toko')
                ->where('id_barang', $idBarang)
                ->where('id_toko', $idTokoClean)
                ->lockForUpdate()
                ->first();

            if ($tokoRecord) {
                DB::table('stok_per_toko')
                    ->where('id_barang', $idBarang)
                    ->where('id_toko', $idTokoClean)
                    ->update(['jumlah' => $totalCabang]);
            } else {
                DB::table('stok_per_toko')->insert([
                    'id_barang' => $idBarang,
                    'id_toko' => $idTokoClean,
                    'jumlah' => max(0, $totalCabang),
                ]);
            }
        } else {
            // Fallback bila cabang belum punya lokasi
            $record = DB::table('stok_per_toko')
                ->where('id_barang', $idBarang)
                ->where('id_toko', $idTokoClean)
                ->lockForUpdate()
                ->first();

            $stokSebelum = $record ? (int) $record->jumlah : 0;
            $stokSesudah = $stokSebelum + $qtyDelta;

            if (!$allowNegative && $stokSesudah < 0) {
                throw new Exception("Stok tidak mencukupi di {$namaCabang}. Stok tersedia: {$stokSebelum}, dibutuhkan: " . abs($qtyDelta));
            }

            if ($record) {
                DB::table('stok_per_toko')
                    ->where('id_barang', $idBarang)
                    ->where('id_toko', $idTokoClean)
                    ->update(['jumlah' => $stokSesudah]);
            } else {
                DB::table('stok_per_toko')->insert([
                    'id_barang' => $idBarang,
                    'id_toko' => $idTokoClean,
                    'jumlah' => max(0, $stokSesudah),
                ]);
            }
        }

        // Ketersediaan mengikuti saldo cabang, termasuk setelah penerimaan parsial.
        self::refreshServiceNeeds($idBarang, $idTokoClean, $totalCabang ?? $stokSesudah);

        // Sinkronisasi kolom legacy di tabel barang
        $pusat = self::getGudangPusat();
        $allTokoStok = DB::table('stok_per_toko')->where('id_barang', $idBarang)->get();
        $totalStok = (int) $allTokoStok->sum('jumlah');
        $stokGudangPusat = (int) ($allTokoStok->firstWhere('id_toko', $pusat->id_toko)?->jumlah ?? 0);
        $stokCabangLain = max(0, $totalStok - $stokGudangPusat);

        DB::table('barang')->where('id_barang', $idBarang)->update([
            'stok_gudang' => $stokGudangPusat,
            'stok_toko' => $stokCabangLain,
            'total_stok' => max(0, $totalStok),
        ]);

        // Catat ke mutasi_stok
        $prefix = match ($jenisMutasi) {
            'Penerimaan Supplier' => 'RCV-MUT',
            'Transfer Keluar' => 'TRF-OUT',
            'Transfer Masuk' => 'TRF-IN',
            'Koreksi Opname' => 'OPN-ADJ',
            'Penjualan' => 'SLS-OUT',
            'Pemakaian Sparepart' => 'SRV-USE',
            default => 'MUT',
        };

        $idMutasi = substr($prefix . '-' . date('YmdHis') . '-' . strtoupper(Str::random(4)), 0, 25);

        $rawUserId = $idPengguna ?? Auth::user()?->id_pengguna;
        $validUserId = ($rawUserId && DB::table('pengguna')->where('id_pengguna', $rawUserId)->exists())
            ? $rawUserId
            : null;

        $resolvedLokAsal = $idLokasiAsal ?? ($qtyDelta < 0 ? $idLokasiPenyimpanan : null);
        $resolvedLokTujuan = $idLokasiTujuan ?? ($qtyDelta > 0 ? $idLokasiPenyimpanan : null);

        DB::table('mutasi_stok')->insert([
            'id_mutasi' => $idMutasi,
            'rujukan_transaksi' => $rujukanTransaksi,
            'id_penerimaan' => $idPenerimaan,
            'id_transfer' => $idTransfer,
            'id_detail_penjualan' => $idDetailPenjualan,
            'id_pemakaian_sparepart' => $idPemakaianSparepart,
            'id_koreksi' => $idKoreksi,
            'kunci_idempotensi' => $kunciIdempotensi,
            'id_barang' => $idBarang,
            'tanggal_mutasi' => date('Y-m-d'),
            'waktu_mutasi' => now(),
            'jenis_mutasi' => $jenisMutasi,
            'jumlah' => $qtyDelta,
            'stok_sebelum' => $stokSebelum,
            'stok_sesudah' => $stokSesudah,
            'lokasi' => mb_substr($namaLokasiLabel, 0, 50),
            'lokasi_asal' => mb_substr($lokasiAsal ?? ($qtyDelta < 0 ? $namaLokasiLabel : 'Supplier/Transit'), 0, 50),
            'id_lokasi_asal' => $resolvedLokAsal,
            'lokasi_tujuan' => mb_substr($lokasiTujuan ?? ($qtyDelta > 0 ? $namaLokasiLabel : 'Pelanggan/Pemakaian'), 0, 50),
            'id_lokasi_tujuan' => $resolvedLokTujuan,
            'keterangan' => mb_substr($keterangan, 0, 255),
            'id_pengguna' => $validUserId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return [
            'stok_sebelum' => $stokSebelum,
            'stok_sesudah' => $stokSesudah,
            'id_mutasi' => $idMutasi,
            'id_lokasi' => $idLokasiPenyimpanan,
        ];
    }
}
