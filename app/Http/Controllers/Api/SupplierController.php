<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use App\Http\Requests\SupplierRequest;
use Illuminate\Support\Str;

class SupplierController extends Controller
{
    public function index()
    {
        return response()->json(Supplier::all());
    }

    public function store(SupplierRequest $request)
    {
        $supplier = Supplier::create([
            'id_supplier'   => 'SUP-' . strtoupper(Str::random(6)),
            ...$request->validated(),
        ]);

        return response()->json(['success' => true, 'data' => $supplier], 201);
    }

    public function update(SupplierRequest $request, $id)
    {
        $supplier = Supplier::findOrFail($id);
        $supplier->update($request->validated());
        return response()->json(['success' => true, 'data' => $supplier]);
    }

    public function destroy($id)
    {
        Supplier::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
