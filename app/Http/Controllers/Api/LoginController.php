<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;

class LoginController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
            'role'     => 'required|in:pemilik,admin,gudang,service,penjualan',
        ]);

        $user = User::where('username', $request->username)
            ->where('role', $request->role)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password) || !$user->cabangAktif()) {
            return response()->json(['success' => false, 'message' => 'Username atau password salah!'], 401);
        }

        return response()->json([
            'success'  => true,
            'id_cabang' => $user->id_cabang,
            'id'       => $user->id_pengguna,
            'username' => $user->username,
            'role'     => $user->role,
        ]);
    }
}
