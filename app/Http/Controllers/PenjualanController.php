<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PenjualanController extends Controller
{
    public function index()
    {
        $penjualan = DB::table('penjualan as p')
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 'p.id_pelanggan')
            ->select(
                'p.id_penjualan',
                'p.tanggal_penjualan',
                'pl.nama_pelanggan',
                'p.metode_pembayaran',
                'p.total_bayar'
            )
            ->orderBy('p.tanggal_penjualan', 'DESC')
            ->orderBy('p.id_penjualan', 'DESC')
            ->get();

        return Inertia::render('penjualan/index', [
            'penjualan' => $penjualan,
        ]);
    }
}
