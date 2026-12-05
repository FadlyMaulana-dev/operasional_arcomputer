<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MutasiStok;
use App\Models\Barang;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MutasiStokController extends Controller
{
    public function index()
    {
        $mutasi = MutasiStok::join('barang', 'mutasi_stok.id_barang', '=', 'barang.id_barang')
            ->select('mutasi_stok.*', 'barang.nama_barang')
            ->orderBy('mutasi_stok.tanggal_mutasi', 'desc')
            ->get();
        return response()->json($mutasi);
    }

    public function store(Request $request)
    {
        $request->validate([
            'id_barang' => 'required',
            'jenis_mutasi' => 'required|in:Masuk,Keluar',
            'jumlah' => 'required|numeric|min:1',
            'keterangan' => 'nullable|string'
        ]);

        $barang = Barang::findOrFail($request->id_barang);
        $jumlah = (int)$request->jumlah;

        if ($request->jenis_mutasi === 'Keluar' && $barang->stok_gudang < $jumlah) {
            return response()->json(['success' => false, 'message' => 'Stok tidak mencukupi untuk dikeluarkan']);
        }

        // Update Stok
        if ($request->jenis_mutasi === 'Masuk') {
            $barang->stok_gudang += $jumlah;
            $barang->total_stok += $jumlah;
        } else {
            $barang->stok_gudang -= $jumlah;
            $barang->total_stok -= $jumlah;
        }
        $barang->save();

        MutasiStok::create([
            'id_mutasi' => 'MUT-' . strtoupper(Str::random(6)),
            'id_barang' => $barang->id_barang,
            'tanggal_mutasi' => now(),
            'jenis_mutasi' => $request->jenis_mutasi,
            'jumlah' => $jumlah,
            'keterangan' => $request->keterangan ?: 'Manual Adjustment'
        ]);

        return response()->json(['success' => true]);
    }
}
