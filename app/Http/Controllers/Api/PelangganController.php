<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pelanggan;
use App\Http\Requests\PelangganRequest;
use Illuminate\Support\Str;

class PelangganController extends Controller
{
    public function index()
    {
        return response()->json(Pelanggan::all());
    }

    public function store(PelangganRequest $request)
    {
        $pelanggan = Pelanggan::create([
            'id_pelanggan'   => 'PLG-' . strtoupper(Str::random(6)),
            ...$request->validated(),
        ]);

        return response()->json(['success' => true, 'data' => $pelanggan], 201);
    }

    public function update(PelangganRequest $request, $id)
    {
        $pelanggan = Pelanggan::findOrFail($id);
        $pelanggan->update($request->validated());
        return response()->json(['success' => true, 'data' => $pelanggan]);
    }

    public function destroy($id)
    {
        Pelanggan::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
