<?php

namespace App\Services;

use App\Models\Toko;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Exception;

class InventoryService
{
    /**
     * Mendapatkan lokasi yang ditetapkan sebagai Gudang Pusat / Sumber.
     * Tidak hardcode 'BANTUL'.
     */
    public static function getGudangPusat(): Toko
    {
        $pusat = Toko::getPusat();
        if (!$pusat) {
            // Jika belum ada toko sama sekali, buat fallback dummy
            $pusat = Toko::first() ?? new Toko([
                'id_toko' => 'PUSAT',
                'nama_toko' => 'Gudang Pusat',
                'jenis_lokasi' => 'Pusat & Gudang Sumber',
                'is_pusat' => true,
                'is_active' => true,
            ]);
        }
        return $pusat;
    }

    /**
     * Menemukan ID Toko berdasarkan nama atau ID string.
     */
    public static function resolveIdToko(string $lokasiNameOrId): string
    {
        $trim = trim($lokasiNameOrId);

        // Jika ID langsung ada
        $byKey = Toko::find(strtoupper($trim));
        if ($byKey) {
            return $byKey->id_toko;
        }

        // Cari berdasarkan nama
        $byName = Toko::where('nama_toko', $trim)->first();
        if ($byName) {
            return $byName->id_toko;
        }

        // Cari like nama
        $byLike = Toko::where('nama_toko', 'like', "%{$trim}%")->first();
        if ($byLike) {
            return $byLike->id_toko;
        }

        // Fallback cek apakah mengandung kata 'Bantul' atau 'Kotagede'
        if (stripos($trim, 'bantul') !== false) {
            return 'BANTUL';
        }
        if (stripos($trim, 'kotagede') !== false) {
            return 'KOTAGEDE';
        }

        // Fallback ke gudang pusat
        return self::getGudangPusat()->id_toko;
    }

    /**
     * Mengambil stok saat ini di lokasi tertentu dengan locking.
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
     * Mutasi & perubahan stok secara atomik dan tercatat lengkap di mutasi_stok.
     *
     * @param string $idBarang
     * @param string $idToko
     * @param int $qtyDelta (positif = masuk, negatif = keluar)
     * @param string $jenisMutasi ('Penerimaan Supplier', 'Transfer Keluar', 'Transfer Masuk', 'Koreksi Opname', dll)
     * @param string|null $rujukanTransaksi (ID PO, ID Transfer, ID Opname)
     * @param string $keterangan
     * @param string|null $lokasiAsal
     * @param string|null $lokasiTujuan
     * @param string|null $idPengguna
     * @param bool $allowNegative
     * @return array ['stok_sebelum' => int, 'stok_sesudah' => int, 'id_mutasi' => string]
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
        bool $allowNegative = false
    ): array {
        // Ambil data barang
        $barang = DB::table('barang')->where('id_barang', $idBarang)->lockForUpdate()->first();
        if (!$barang) {
            throw new Exception("Barang dengan ID {$idBarang} tidak ditemukan.");
        }

        $idTokoClean = self::resolveIdToko($idToko);
        $tokoObj = Toko::find($idTokoClean);
        $namaLokasi = $tokoObj ? $tokoObj->nama_toko : $idTokoClean;

        // Ambil stok sekarang dengan lock
        $record = DB::table('stok_per_toko')
            ->where('id_barang', $idBarang)
            ->where('id_toko', $idTokoClean)
            ->lockForUpdate()
            ->first();

        $stokSebelum = $record ? (int)$record->jumlah : 0;
        $stokSesudah = $stokSebelum + $qtyDelta;

        if (!$allowNegative && $stokSesudah < 0) {
            throw new Exception("Stok tidak mencukupi di {$namaLokasi}. Stok tersedia: {$stokSebelum}, dibutuhkan: " . abs($qtyDelta));
        }

        // Update atau insert stok_per_toko
        if ($record) {
            DB::table('stok_per_toko')
                ->where('id_barang', $idBarang)
                ->where('id_toko', $idTokoClean)
                ->update(['jumlah' => $stokSesudah]);
        } else {
            DB::table('stok_per_toko')->insert([
                'id_barang' => $idBarang,
                'id_toko' => $idTokoClean,
                'jumlah' => max(0, $stokSesudah)
            ]);
        }

        // Sinkronisasi kolom legacy di tabel barang agar data tetap konsisten
        $pusat = self::getGudangPusat();
        $isPusat = ($idTokoClean === $pusat->id_toko);

        $allTokoStok = DB::table('stok_per_toko')->where('id_barang', $idBarang)->get();
        $totalStok = $allTokoStok->sum('jumlah');
        $stokGudangPusat = $allTokoStok->firstWhere('id_toko', $pusat->id_toko)?->jumlah ?? 0;
        $stokCabangLain = $totalStok - $stokGudangPusat;

        DB::table('barang')->where('id_barang', $idBarang)->update([
            'stok_gudang' => $stokGudangPusat,
            'stok_toko' => max(0, $stokCabangLain),
            'total_stok' => max(0, $totalStok)
        ]);

        // Catat ke mutasi_stok
        $prefix = match ($jenisMutasi) {
            'Penerimaan Supplier' => 'RCV-MUT',
            'Transfer Keluar' => 'TRF-OUT',
            'Transfer Masuk' => 'TRF-IN',
            'Koreksi Opname' => 'OPN-ADJ',
            default => 'MUT'
        };

        $idMutasi = $prefix . '-' . date('YmdHis') . '-' . strtoupper(Str::random(3));
        $userId = $idPengguna ?? (Auth::user()?->id_pengguna ?? 'SISTEM');

        DB::table('mutasi_stok')->insert([
            'id_mutasi' => substr($idMutasi, 0, 25),
            'rujukan_transaksi' => $rujukanTransaksi,
            'id_barang' => $idBarang,
            'tanggal_mutasi' => date('Y-m-d'),
            'jenis_mutasi' => $jenisMutasi,
            'jumlah' => $qtyDelta,
            'stok_sebelum' => $stokSebelum,
            'stok_sesudah' => $stokSesudah,
            'lokasi' => $namaLokasi,
            'lokasi_asal' => $lokasiAsal ?? ($qtyDelta < 0 ? $namaLokasi : 'Supplier/Transit'),
            'lokasi_tujuan' => $lokasiTujuan ?? ($qtyDelta > 0 ? $namaLokasi : 'Transit/Pihak Ketiga'),
            'keterangan' => $keterangan,
            'id_pengguna' => $userId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return [
            'stok_sebelum' => $stokSebelum,
            'stok_sesudah' => $stokSesudah,
            'id_mutasi' => $idMutasi
        ];
    }
}
