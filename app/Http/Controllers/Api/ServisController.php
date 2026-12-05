<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Servis;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ServisController extends Controller
{
    public function index()
    {
        return response()->json(Servis::with('pelanggan')->get());
    }

    public function store(Request $request)
    {
        $request->validate(['keluhan' => 'required', 'tanggal_servis' => 'required']);

        $servis = Servis::create([
            'id_servis'     => 'SRV-' . strtoupper(Str::random(6)),
            'id_pelanggan'  => $request->id_pelanggan,
            'id_pengguna'   => $request->id_pengguna,
            'tanggal_servis'=> $request->tanggal_servis,
            'keluhan'       => $request->keluhan,
            'status_servis' => $request->status_servis ?? 'Menunggu',
            'biaya_jasa'    => $request->biaya_jasa    ?? 0,
            'total_biaya'   => $request->total_biaya   ?? 0,
        ]);

        return response()->json(['success' => true, 'data' => $servis], 201);
    }

    public function update(Request $request, $id)
    {
        $servis = Servis::findOrFail($id);
        $servis->update($request->only(['id_pelanggan', 'tanggal_servis', 'keluhan', 'status_servis', 'biaya_jasa', 'total_biaya']));
        return response()->json(['success' => true, 'data' => $servis]);
    }

    public function destroy($id)
    {
        Servis::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
