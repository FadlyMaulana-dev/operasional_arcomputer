<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Barang;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BarangController extends Controller
{
    public function index()
    {
        return response()->json(Barang::with('kategori')->get());
    }

    public function store(Request $request)
    {
        $request->validate(['nama_barang' => 'required']);

        $stokGudang = (int)($request->stok_gudang ?? 0);
        $stokToko   = (int)($request->stok_toko   ?? 0);

        $barang = Barang::create([
            'id_barang'   => 'BRG-' . strtoupper(Str::random(6)),
            'id_kategori' => $request->id_kategori,
            'nama_barang' => $request->nama_barang,
            'harga_beli'  => $request->harga_beli  ?? 0,
            'harga_jual'  => $request->harga_jual  ?? 0,
            'stok_gudang' => $stokGudang,
            'stok_toko'   => $stokToko,
            'total_stok'  => $stokGudang + $stokToko,
        ]);

        return response()->json(['success' => true, 'data' => $barang], 201);
    }

    public function update(Request $request, $id)
    {
        $barang = Barang::findOrFail($id);

        $data = $request->only(['id_kategori', 'nama_barang', 'harga_beli', 'harga_jual', 'stok_gudang', 'stok_toko']);

        if (isset($data['stok_gudang']) || isset($data['stok_toko'])) {
            $g = (int)($data['stok_gudang'] ?? $barang->stok_gudang);
            $t = (int)($data['stok_toko']   ?? $barang->stok_toko);
            $data['total_stok'] = $g + $t;
        }

        $barang->update($data);
        return response()->json(['success' => true, 'data' => $barang]);
    }

    public function destroy($id)
    {
        Barang::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
