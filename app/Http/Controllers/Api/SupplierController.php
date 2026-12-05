<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SupplierController extends Controller
{
    public function index()
    {
        return response()->json(Supplier::all());
    }

    public function store(Request $request)
    {
        $request->validate(['nama_supplier' => 'required']);

        $supplier = Supplier::create([
            'id_supplier'   => 'SUP-' . strtoupper(Str::random(6)),
            'nama_supplier' => $request->nama_supplier,
            'no_hp'         => $request->no_hp,
            'alamat'        => $request->alamat,
        ]);

        return response()->json(['success' => true, 'data' => $supplier], 201);
    }

    public function update(Request $request, $id)
    {
        $supplier = Supplier::findOrFail($id);
        $supplier->update($request->only(['nama_supplier', 'no_hp', 'alamat']));
        return response()->json(['success' => true, 'data' => $supplier]);
    }

    public function destroy($id)
    {
        Supplier::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
