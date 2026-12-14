<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use App\Services\InventoryService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MutasiStokController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $jenis = $request->query('jenis');
        $barangFilter = $request->query('barang');
        $lokasiFilter = $request->query('lokasi');
        $tanggalMulai = $request->query('tanggal_mulai');
        $tanggalSelesai = $request->query('tanggal_selesai');

        $query = DB::table('mutasi_stok as m')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->whereRaw('CASE WHEN m.jumlah < 0 THEN la.id_cabang ELSE lt.id_cabang END = ?', [$id]))
            ->join('barang as b', 'b.id_barang', '=', 'm.id_barang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'm.id_pengguna')
            ->leftJoin('lokasi_penyimpanan as la', 'la.id_lokasi', '=', 'm.id_lokasi_asal')
            ->leftJoin('lokasi_penyimpanan as lt', 'lt.id_lokasi', '=', 'm.id_lokasi_tujuan')
            ->select(
                'm.id_mutasi',
                'm.rujukan_transaksi',
                'm.id_penerimaan',
                'm.id_transfer',
                'm.id_detail_penjualan',
                'm.id_pemakaian_sparepart',
                'm.id_koreksi',
                'm.tanggal_mutasi',
                'm.waktu_mutasi',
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
                'm.id_lokasi_asal',
                'la.nama_lokasi as nama_lokasi_asal_fisik',
                'm.lokasi_tujuan',
                'm.id_lokasi_tujuan',
                'lt.nama_lokasi as nama_lokasi_tujuan_fisik',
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
                  ->orWhere('m.id_penerimaan', 'like', "%{$search}%")
                  ->orWhere('m.id_transfer', 'like', "%{$search}%")
                  ->orWhere('m.id_detail_penjualan', 'like', "%{$search}%")
                  ->orWhere('m.id_pemakaian_sparepart', 'like', "%{$search}%")
                  ->orWhere('m.id_koreksi', 'like', "%{$search}%")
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
                $q->where('m.id_lokasi_asal', $lokasiFilter)
                  ->orWhere('m.id_lokasi_tujuan', $lokasiFilter)
                  ->orWhere('m.lokasi', 'like', "%{$lokasiFilter}%")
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
        $lokasiList = DB::table('toko')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('id_toko', $id))->where('is_active', 1)->select('id_toko', 'nama_toko', 'is_pusat')->orderBy('nama_toko')->get();
        $lokasiPenyimpananList = DB::table('lokasi_penyimpanan as lp')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->where('lp.is_active', 1)
            ->select('lp.id_lokasi', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi', 't.nama_toko as nama_cabang')
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderByRaw("CASE WHEN lp.kode_lokasi LIKE '%-GDG' THEN 0 ELSE 1 END")
            ->orderBy('lp.kode_lokasi')
            ->get();

        $jenisKegiatanList = [
            'Penerimaan Supplier',
            'Distribusi Keluar',
            'Distribusi Masuk',
            'Transfer Keluar',
            'Transfer Masuk',
            'Koreksi Opname',
            'Penjualan',
            'Pemakaian Sparepart',
            'Penyesuaian Masuk',
            'Penyesuaian Keluar',
        ];

        return Inertia::render('mutasi-stok/index', [
            'mutasi_stok' => $mutasi_stok,
            'barangList' => $barangList,
            'lokasiList' => $lokasiList,
            'lokasiPenyimpananList' => $lokasiPenyimpananList,
            'jenisKegiatanList' => $jenisKegiatanList,
            'filters' => [
                'search' => $search,
                'jenis' => $jenis ?? 'semua',
                'barang' => $barangFilter ?? 'semua',
                'lokasi' => $lokasiFilter ?? 'semua',
                'tanggal_mulai' => $tanggalMulai,
                'tanggal_selesai' => $tanggalSelesai,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'id_toko' => 'required_without:id_lokasi|nullable|string|exists:toko,id_toko',
            'id_lokasi' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'jenis_mutasi' => 'required|in:Masuk,Keluar',
            'jumlah' => 'required|integer|min:1',
            'keterangan' => 'required|string|max:255',
        ]);

        $jumlah = (int) $validated['jumlah'];
        $qtyDelta = ($validated['jenis_mutasi'] === 'Masuk') ? $jumlah : -$jumlah;
        $jenisLabel = ($validated['jenis_mutasi'] === 'Masuk') ? 'Penyesuaian Masuk' : 'Penyesuaian Keluar';

        $idLokasi = $validated['id_lokasi'] ?? null;
        $idToko = $validated['id_toko'] ?? ($idLokasi
            ? DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->value('id_cabang')
            : InventoryService::getGudangPusat()->id_toko);

        try {
            DB::transaction(function () use ($validated, $qtyDelta, $jenisLabel, $idToko, $idLokasi) {
                InventoryService::adjustStock(
                    idBarang: $validated['id_barang'],
                    idToko: $idToko,
                    qtyDelta: $qtyDelta,
                    jenisMutasi: $jenisLabel,
                    rujukanTransaksi: 'MANUAL-' . date('Ymd'),
                    keterangan: $validated['keterangan'],
                    idPengguna: Auth::user()->id_pengguna ?? null,
                    allowNegative: false,
                    idLokasiPenyimpanan: $idLokasi
                );
            });

            return redirect()->back()->with('success', 'Mutasi penyesuaian stok berhasil dicatat.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
