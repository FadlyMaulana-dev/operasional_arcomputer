<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User as Pengguna;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PenggunaController extends Controller
{
    public function index()
    {
        return response()->json(Pengguna::all());
    }

    public function store(Request $request)
    {
        $request->validate([
            'username' => 'required|unique:pengguna,username',
            'password' => 'required|min:6',
            'role'     => 'required|in:pemilik,admin,gudang,penjualan,service',
            'id_cabang' => 'exclude_if:role,pemilik,admin|required|string|exists:toko,id_toko,is_active,1',
        ]);

        $pengguna = Pengguna::create([
            'id_pengguna' => 'USR-' . strtoupper(Str::random(6)),
            'username'    => $request->username,
            'password'    => $request->password,
            'role'        => $request->role,
            'id_cabang' => in_array($request->role, ['pemilik', 'admin'], true) ? null : $request->id_cabang,
        ]);

        return response()->json(['success' => true, 'data' => $pengguna], 201);
    }

    public function update(Request $request, $id)
    {
        $pengguna = Pengguna::findOrFail($id);
        $request->merge(['role' => $request->input('role', $pengguna->role), 'id_cabang' => $request->input('id_cabang', $pengguna->id_cabang)]);
        $data = $request->validate([
            'username' => ['sometimes','required','string','max:50', \Illuminate\Validation\Rule::unique('pengguna')->ignore($pengguna)],
            'password' => 'sometimes|required|string|min:6',
            'role' => 'required|in:pemilik,admin,gudang,penjualan,service',
            'id_cabang' => 'exclude_if:role,pemilik,admin|required|string|exists:toko,id_toko,is_active,1',
        ]);
        abort_if($id === auth()->id() && $data['role'] !== 'pemilik', 403);
        $data['id_cabang'] ??= null;
        DB::transaction(function () use ($pengguna, $data) {
            $pengguna->fill($data);
            if ($pengguna->isDirty(['role', 'id_cabang'])) {
                DB::table('notifikasi_operasional')->where('id_pengguna', $pengguna->getKey())->delete();
            }
            $pengguna->save();
        });
        return response()->json(['success' => true, 'data' => $pengguna]);
    }

    public function destroy($id)
    {
        abort_if($id === auth()->id(), 403);
        Pengguna::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
