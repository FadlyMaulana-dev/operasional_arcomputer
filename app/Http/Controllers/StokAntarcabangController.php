<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StokAntarcabangController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $cabang = DB::table('toko')->where('is_active', 1)
            ->orderByDesc('is_pusat')->orderBy('nama_toko')
            ->get(['id_toko', 'nama_toko']);

        $saldo = DB::table('persediaan_lokasi as p')
            ->join('lokasi_penyimpanan as l', 'l.id_lokasi', 'p.id_lokasi')
            ->where('l.is_active', 1)->whereIn('l.id_cabang', $cabang->pluck('id_toko'))
            ->groupBy('p.id_barang', 'l.id_cabang')
            ->selectRaw('p.id_barang, l.id_cabang, SUM(p.jumlah_stok) AS jumlah')
            ->get()->groupBy('id_barang');

        $minimum = DB::table('batas_minimum_stok')->whereIn('id_cabang', $cabang->pluck('id_toko'))
            ->get(['id_barang', 'id_cabang', 'jumlah_minimum'])->groupBy('id_barang');

        $barang = DB::table('barang as b')->leftJoin('kategori as k', 'k.id_kategori', 'b.id_kategori')
            ->where('b.is_active', 1)->orderBy('b.nama_barang')->orderBy('b.id_barang')
            ->get(['b.id_barang', 'b.barcode', 'b.nama_barang', 'b.merek', 'b.tipe', 'b.spesifikasi',
                'b.satuan', 'k.nama_kategori', 'b.stok_minimum'])
            ->map(function ($item) use ($cabang, $saldo, $minimum) {
                $jumlah = $saldo->get($item->id_barang, collect())->pluck('jumlah', 'id_cabang');
                $batas = $minimum->get($item->id_barang, collect())->pluck('jumlah_minimum', 'id_cabang');
                $item->stok = $cabang->map(function ($toko) use ($jumlah, $batas, $item) {
                    $qty = (int) $jumlah->get($toko->id_toko, 0);
                    $min = $batas->get($toko->id_toko) ?? $item->stok_minimum ?? 5;

                    return ['jumlah' => $qty, 'status' => $qty <= 0 ? 'Habis' : ($qty <= $min ? 'Menipis' : 'Tersedia')];
                });
                unset($item->stok_minimum);

                return $item;
            });

        return Inertia::render('stok/antarcabang', [
            'cabang' => $cabang,
            'barang' => $barang,
            'cabangKerja' => $request->user()->id_cabang,
            'diperbarui' => now('Asia/Jakarta')->format('H:i:s'),
        ]);
    }
}
