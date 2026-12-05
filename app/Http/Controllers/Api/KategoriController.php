<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kategori;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class KategoriController extends Controller
{
    public function index()
    {
        return response()->json(Kategori::all());
    }

    public function store(Request $request)
    {
        $request->validate(['nama_kategori' => 'required']);

        $kategori = Kategori::create([
            'id_kategori'   => 'KAT-' . strtoupper(Str::random(6)),
            'nama_kategori' => $request->nama_kategori,
            'deskripsi'     => $request->deskripsi,
        ]);

        return response()->json(['success' => true, 'data' => $kategori], 201);
    }

    public function update(Request $request, $id)
    {
        $kategori = Kategori::findOrFail($id);
        $kategori->update($request->only(['nama_kategori', 'deskripsi']));
        return response()->json(['success' => true, 'data' => $kategori]);
    }

    public function destroy($id)
    {
        Kategori::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
