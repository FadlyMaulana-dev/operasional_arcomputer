<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pelanggan;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PelangganController extends Controller
{
    public function index()
    {
        return response()->json(Pelanggan::all());
    }

    public function store(Request $request)
    {
        $request->validate(['nama_pelanggan' => 'required']);

        $pelanggan = Pelanggan::create([
            'id_pelanggan'   => 'PLG-' . strtoupper(Str::random(6)),
            'nama_pelanggan' => $request->nama_pelanggan,
            'no_hp'          => $request->no_hp,
            'email'          => $request->email,
            'alamat'         => $request->alamat,
        ]);

        return response()->json(['success' => true, 'data' => $pelanggan], 201);
    }

    public function update(Request $request, $id)
    {
        $pelanggan = Pelanggan::findOrFail($id);
        $pelanggan->update($request->only(['nama_pelanggan', 'no_hp', 'email', 'alamat']));
        return response()->json(['success' => true, 'data' => $pelanggan]);
    }

    public function destroy($id)
    {
        Pelanggan::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
