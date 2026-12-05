<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PelangganController extends Controller
{
    public function index()
    {
        $pelanggan = DB::table('pelanggan')
            ->select('id_pelanggan', 'nama_pelanggan', 'no_hp', 'email', 'alamat')
            ->orderBy('nama_pelanggan')
            ->get();

        return Inertia::render('pelanggan/index', [
            'pelanggan' => $pelanggan,
        ]);
    }
}
