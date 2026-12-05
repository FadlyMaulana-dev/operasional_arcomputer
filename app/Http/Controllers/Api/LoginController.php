<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengguna;
use Illuminate\Http\Request;

class LoginController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required',
            'password' => 'required',
            'role'     => 'required|in:pemilik,gudang,service,penjualan',
        ]);

        $user = Pengguna::where('username', $request->username)
            ->where('password', $request->password)
            ->where('role', $request->role)
            ->first();

        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Username atau password salah!'], 401);
        }

        return response()->json([
            'success'  => true,
            'id'       => $user->id_pengguna,
            'username' => $user->username,
            'role'     => $user->role,
        ]);
    }
}
