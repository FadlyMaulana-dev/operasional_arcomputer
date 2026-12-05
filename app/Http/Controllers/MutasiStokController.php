<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Exception;

class MutasiStokController extends Controller
{
    /**
     * Riwayat Mutasi Stok Multi-Lokasi
     * Menampilkan:
     * - Nomor mutasi dan rujukan transaksi.
     * - Barang, lokasi, dan jenis kegiatan.
     * - Jumlah masuk atau keluar.
     * - Stok sebelum dan sesudah.
     * - Waktu, pengguna, dan alasan.
     * Pencarian & Filter: barang, lokasi, periode, dan jenis kegiatan.
     * Mutasi yang telah dikonfirmasi tidak dapat diedit atau dihapus.
     */
    public function index(Request $request)
    {
        $search = $request->query('search');
        $jenis = $request->query('jenis');
        $barangFilter = $request->query('barang');
        $lokasiFilter = $request->query('lokasi');
        $tanggalMulai = $request->query('tanggal_mulai');
        $tanggalSelesai = $request->query('tanggal_selesai');

        $query = DB::table('mutasi_stok as m')
            ->join('barang as b', 'b.id_barang', '=', 'm.id_barang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'm.id_pengguna')
            ->select(
                'm.id_mutasi',
                'm.rujukan_transaksi',
                'm.tanggal_mutasi',
                'm.created_at',
                'b.id_barang',
                'b.nama_barang',
                'b.merek',
                'b.satuan',
                'm.jenis_mutasi',
                'm.jumlah',
                'm.stok_sebelum',
                'm.stok_sesudah',
                'm.lokasi',
                'm.lokasi_asal',
                'm.lokasi_tujuan',
                'm.keterangan',
                'm.id_pengguna',
                'u.username as nama_pengguna'
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('b.id_barang', 'like', "%{$search}%")
                  ->orWhere('m.id_mutasi', 'like', "%{$search}%")
                  ->orWhere('m.rujukan_transaksi', 'like', "%{$search}%")
                  ->orWhere('m.keterangan', 'like', "%{$search}%")
                  ->orWhere('m.lokasi', 'like', "%{$search}%")
                  ->orWhere('m.lokasi_asal', 'like', "%{$search}%")
                  ->orWhere('m.lokasi_tujuan', 'like', "%{$search}%");
            });
        }

        if ($jenis && $jenis !== 'semua') {
            $query->where('m.jenis_mutasi', $jenis);
        }

        if ($barangFilter && $barangFilter !== 'semua') {
            $query->where('m.id_barang', $barangFilter);
        }

        if ($lokasiFilter && $lokasiFilter !== 'semua') {
            $idToko = InventoryService::resolveIdToko($lokasiFilter);
            $toko = Toko::find($idToko);
            $namaToko = $toko ? $toko->nama_toko : $lokasiFilter;

            $query->where(function ($q) use ($lokasiFilter, $namaToko) {
                $q->where('m.lokasi', 'like', "%{$lokasiFilter}%")
                  ->orWhere('m.lokasi', 'like', "%{$namaToko}%")
                  ->orWhere('m.lokasi_asal', 'like', "%{$lokasiFilter}%")
                  ->orWhere('m.lokasi_tujuan', 'like', "%{$lokasiFilter}%");
            });
        }

        if ($tanggalMulai) {
            $query->whereDate('m.tanggal_mutasi', '>=', $tanggalMulai);
        }

        if ($tanggalSelesai) {
            $query->whereDate('m.tanggal_mutasi', '<=', $tanggalSelesai);
        }

        $mutasi_stok = $query->orderBy('m.created_at', 'DESC')
            ->orderBy('m.tanggal_mutasi', 'DESC')
            ->orderBy('m.id_mutasi', 'DESC')
            ->limit(250)
            ->get();

        $barangList = DB::table('barang')->select('id_barang', 'nama_barang')->orderBy('nama_barang')->get();
        $lokasiList = DB::table('toko')->where('is_active', 1)->select('id_toko', 'nama_toko', 'is_pusat')->orderBy('nama_toko')->get();

        $jenisKegiatanList = [
            'Penerimaan Supplier',
            'Transfer Keluar',
            'Transfer Masuk',
            'Koreksi Opname',
            'Penyesuaian Masuk',
            'Penyesuaian Keluar'
        ];

        return Inertia::render('mutasi-stok/index', [
            'mutasi_stok' => $mutasi_stok,
            'barangList' => $barangList,
            'lokasiList' => $lokasiList,
            'jenisKegiatanList' => $jenisKegiatanList,
            'filters' => [
                'search' => $search,
                'jenis' => $jenis ?? 'semua',
                'barang' => $barangFilter ?? 'semua',
                'lokasi' => $lokasiFilter ?? 'semua',
                'tanggal_mulai' => $tanggalMulai,
                'tanggal_selesai' => $tanggalSelesai,
            ]
        ]);
    }

    /**
     * Penyesuaian stok manual (hanya jika diperlukan oleh pengelola/pemilik)
     * Tetap dilakukan dalam satu transaksi basis data dan merekam sebelum/sesudah.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'id_toko' => 'required|string|exists:toko,id_toko',
            'jenis_mutasi' => 'required|in:Masuk,Keluar',
            'jumlah' => 'required|integer|min:1',
            'keterangan' => 'required|string|max:255',
        ]);

        $jumlah = (int) $validated['jumlah'];
        $qtyDelta = ($validated['jenis_mutasi'] === 'Masuk') ? $jumlah : -$jumlah;
        $jenisLabel = ($validated['jenis_mutasi'] === 'Masuk') ? 'Penyesuaian Masuk' : 'Penyesuaian Keluar';

        try {
            DB::transaction(function () use ($validated, $qtyDelta, $jenisLabel) {
                InventoryService::adjustStock(
                    idBarang: $validated['id_barang'],
                    idToko: $validated['id_toko'],
                    qtyDelta: $qtyDelta,
                    jenisMutasi: $jenisLabel,
                    rujukanTransaksi: 'MANUAL-' . date('Ymd'),
                    keterangan: $validated['keterangan'],
                    idPengguna: Auth::user()->id_pengguna ?? 'USR-001',
                    allowNegative: false
                );
            });

            return redirect()->back()->with('success', 'Mutasi penyesuaian stok berhasil dicatat.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
