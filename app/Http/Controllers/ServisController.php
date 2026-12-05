<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class ServisController extends Controller
{
    public function index()
    {
        $servis = DB::table('servis as s')
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->select(
                's.id_servis',
                's.tanggal_servis',
                'pl.nama_pelanggan',
                's.keluhan',
                's.diagnosis',
                's.tindakan',
                's.status_servis',
                's.biaya_jasa'
            )
            ->orderBy('s.tanggal_servis', 'DESC')
            ->orderBy('s.id_servis', 'DESC')
            ->get();

        return Inertia::render('servis/index', [
            'servis' => $servis,
        ]);
    }
}
