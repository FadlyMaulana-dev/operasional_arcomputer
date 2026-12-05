<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengguna;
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
            'role'     => 'required|in:pemilik,gudang',
        ]);

        $pengguna = Pengguna::create([
            'id_pengguna' => 'USR-' . strtoupper(Str::random(6)),
            'username'    => $request->username,
            'password'    => $request->password,
            'role'        => $request->role,
        ]);

        return response()->json(['success' => true, 'data' => $pengguna], 201);
    }

    public function update(Request $request, $id)
    {
        $pengguna = Pengguna::findOrFail($id);
        $pengguna->update($request->only(['username', 'password', 'role']));
        return response()->json(['success' => true, 'data' => $pengguna]);
    }

    public function destroy($id)
    {
        Pengguna::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
