<?php

namespace App\Http\Controllers;

use App\Services\InventoryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class LaporanController extends Controller
{
    public function penjualan(Request $request)
    {
        $mulai = $request->query('tanggal_mulai');
        $selesai = $request->query('tanggal_selesai');
        $cabang = $request->query('cabang', 'semua');

        $query = DB::table('penjualan as p')
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 'p.id_pelanggan')
            ->leftJoin('toko as t', 't.id_toko', '=', 'p.id_cabang')
            ->leftJoin('ketentuan_diskon as kd', 'kd.id_diskon', '=', 'p.id_diskon')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(p.id_kasir, p.id_pengguna)'))
            ->select(
                'p.*',
                'pl.nama_pelanggan',
                't.nama_toko as nama_cabang',
                'kd.nama_diskon',
                'u.username as nama_kasir'
            );

        if ($mulai) {
            $query->whereDate('p.tanggal_penjualan', '>=', $mulai);
        }
        if ($selesai) {
            $query->whereDate('p.tanggal_penjualan', '<=', $selesai);
        }
        if ($cabang && $cabang !== 'semua') {
            $query->where('p.id_cabang', $cabang);
        }

        $rows = $query->orderBy('p.tanggal_penjualan', 'desc')->get();
        $cabangList = DB::table('toko')->where('is_active', 1)->orderBy('nama_toko')->get();

        $summary = [
            'total_transaksi' => $rows->count(),
            'total_sebelum_diskon' => (float) $rows->sum(fn ($r) => (float) ($r->total_sebelum_diskon ?: $r->total_bayar)),
            'total_diskon' => (float) $rows->sum('nominal_diskon'),
            'total_omset' => (float) $rows->sum('total_bayar'),
        ];

        $perMetode = $rows->groupBy('metode_pembayaran')->map(fn ($grp, $metode) => [
            'metode' => $metode ?: 'Lainnya',
            'jumlah' => $grp->count(),
            'total' => (float) $grp->sum('total_bayar'),
        ])->values();

        return Inertia::render('laporan/penjualan', [
            'rows' => $rows,
            'summary' => $summary,
            'perMetode' => $perMetode,
            'cabangList' => $cabangList,
            'filters' => [
                'tanggal_mulai' => $mulai,
                'tanggal_selesai' => $selesai,
                'cabang' => $cabang,
            ],
        ]);
    }

    public function pembelian(Request $request)
    {
        $mulai = $request->query('tanggal_mulai');
        $selesai = $request->query('tanggal_selesai');
        $status = $request->query('status', 'semua');

        $cabang = $request->query('cabang', 'semua');
        $query = DB::table('pembelian as p')
            ->when($cabang !== 'semua', fn ($q) => $q->where('p.id_cabang_penerima', $cabang))
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->leftJoin('toko as t', 't.id_toko', '=', 'p.id_cabang_penerima')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(p.id_petugas, p.id_pengguna)'))
            ->select(
                'p.*',
                's.nama_supplier',
                't.nama_toko as nama_cabang_penerima',
                'u.username as nama_petugas'
            );

        if ($mulai) {
            $query->whereDate('p.tanggal_pembelian', '>=', $mulai);
        }
        if ($selesai) {
            $query->whereDate('p.tanggal_pembelian', '<=', $selesai);
        }
        if ($status && $status !== 'semua') {
            $query->where('p.status', $status);
        }

        $rows = $query->orderBy('p.tanggal_pembelian', 'desc')->get();
        $poIds = $rows->pluck('id_pembelian');

        $penerimaans = DB::table('penerimaan_barang as pb')
            ->join('barang as b', 'b.id_barang', '=', 'pb.id_barang')
            ->whereIn('pb.id_pembelian', $poIds)
            ->select('pb.*', 'b.nama_barang', 'b.satuan')
            ->orderBy('pb.tanggal_terima', 'desc')
            ->get();

        $summary = [
            'total_po' => $rows->count(),
            'total_nilai_po' => (float) $rows->sum('total_pembelian'),
            'po_disetujui_atau_selesai' => $rows->whereIn('status', ['disetujui', 'diterima_sebagian', 'diterima'])->count(),
            'total_unit_layak' => (int) $penerimaans->sum('jumlah_layak'),
            'total_unit_ditolak' => (int) $penerimaans->sum('jumlah_ditolak'),
        ];

        return Inertia::render('laporan/pembelian', [
            'cabangList' => DB::table('toko')->orderBy('nama_toko')->get(),
            'rows' => $rows,
            'penerimaans' => $penerimaans,
            'summary' => $summary,
            'filters' => [
                'cabang' => $cabang,
                'tanggal_mulai' => $mulai,
                'tanggal_selesai' => $selesai,
                'status' => $status,
            ],
        ]);
    }

    public function servis(Request $request)
    {
        $mulai = $request->query('tanggal_mulai');
        $selesai = $request->query('tanggal_selesai');
        $cabang = $request->query('cabang', 'semua');

        $query = DB::table('servis as s')
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('tagihan_servis as ts', 'ts.id_servis', '=', 's.id_servis')
            ->leftJoin('pembayaran_servis as ps', 'ps.id_tagihan_servis', '=', 'ts.id_tagihan_servis')
            ->leftJoin('penyerahan_unit as pu', 'pu.id_servis', '=', 's.id_servis')
            ->select(
                's.*',
                'pl.nama_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                't.nama_toko as nama_cabang',
                'ts.biaya_jasa as tagihan_jasa',
                'ts.biaya_sparepart as tagihan_sparepart',
                'ts.total_tagihan',
                'ts.status_tagihan',
                'ps.nomor_bukti',
                'ps.metode_pembayaran',
                'ps.nominal_pembayaran',
                'pu.nama_penerima',
                'pu.waktu_penyerahan',
                'pu.tanggal_akhir_garansi'
            );

        if ($mulai) {
            $query->whereDate('s.tanggal_servis', '>=', $mulai);
        }
        if ($selesai) {
            $query->whereDate('s.tanggal_servis', '<=', $selesai);
        }
        if ($cabang && $cabang !== 'semua') {
            $query->where('s.id_cabang', $cabang);
        }

        $rows = $query->orderBy('s.tanggal_servis', 'desc')->get();
        $cabangList = DB::table('toko')->where('is_active', 1)->orderBy('nama_toko')->get();

        $summary = [
            'total_servis' => $rows->count(),
            'servis_selesai_atau_diambil' => $rows->whereIn('status_servis', ['Selesai', 'Selesai Dikerjakan', 'Siap Diserahkan', 'Diserahkan', 'Diambil'])->count(),
            'total_tagihan' => (float) $rows->sum(fn ($r) => (float) ($r->total_tagihan ?? $r->biaya_jasa ?? 0)),
            'total_terbayar' => (float) $rows->sum('nominal_pembayaran'),
        ];

        $qc = DB::table('pemeriksaan_akhir_servis')->select('id_servis')
            ->selectRaw('MAX(waktu_pemeriksaan) as selesai')->groupBy('id_servis');
        $analisis = DB::table('servis as s')->joinSub($qc, 'q', 'q.id_servis', '=', 's.id_servis')
            ->join('pemeriksaan_akhir_servis as a', function ($join) {
                $join->on('a.id_servis', '=', 's.id_servis')->on('a.waktu_pemeriksaan', '=', 'q.selesai');
            })->where('a.status_kelulusan', 'lulus')
            ->join('tindakan_perbaikan as t', 't.id_servis', '=', 's.id_servis')
            ->when($mulai, fn ($q) => $q->whereDate('q.selesai', '>=', $mulai))
            ->when($selesai, fn ($q) => $q->whereDate('q.selesai', '<=', $selesai))
            ->when($cabang && $cabang !== 'semua', fn ($q) => $q->where('s.id_cabang', $cabang))
            ->selectRaw('LOWER(TRIM(t.jenis_tindakan)) as jenis, COUNT(DISTINCT s.id_servis) as jumlah')
            ->groupByRaw('LOWER(TRIM(t.jenis_tindakan))')->orderByDesc('jumlah')->get();

        return Inertia::render('laporan/servis', [
            'analisis' => $analisis,
            'rows' => $rows,
            'summary' => $summary,
            'cabangList' => $cabangList,
            'filters' => [
                'tanggal_mulai' => $mulai,
                'tanggal_selesai' => $selesai,
                'cabang' => $cabang,
            ],
        ]);
    }

    public function stok(Request $request)
    {
        $cabang = $request->query('cabang', 'semua');

        $persediaanQuery = DB::table('persediaan_lokasi as pl')
            ->join('barang as b', 'b.id_barang', '=', 'pl.id_barang')
            ->leftJoin('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pl.id_lokasi')
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->leftJoin('batas_minimum_stok as bm', function ($join) {
                $join->on('bm.id_barang', '=', 'b.id_barang')
                     ->on('bm.id_cabang', '=', 't.id_toko');
            })
            ->select(
                'pl.id_persediaan',
                'b.id_barang',
                'b.nama_barang',
                'b.satuan',
                'b.harga_beli',
                'b.harga_jual',
                'k.nama_kategori',
                't.id_toko',
                't.nama_toko as nama_cabang',
                'lp.id_lokasi',
                'lp.kode_lokasi',
                'lp.nama_lokasi',
                'pl.jumlah_stok',
                DB::raw('COALESCE(bm.jumlah_minimum, b.stok_minimum, 5) as batas_minimum'),
                DB::raw('(pl.jumlah_stok * COALESCE(b.harga_beli, 0)) as nilai_aset')
            );

        if ($cabang && $cabang !== 'semua') {
            $persediaanQuery->where('t.id_toko', $cabang);
        }

        $rows = $persediaanQuery->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderBy('b.nama_barang')
            ->get();

        $perCabang = $rows->groupBy(fn ($r) => $r->id_toko.'|'.$r->id_barang);
        foreach ($perCabang as $group) {
            $total = $group->sum('jumlah_stok');
            foreach ($group as $row) {
                $row->stok_cabang = $total;
            }
        }

        $koreksiList = DB::table('koreksi_persediaan as kp')
            ->join('stock_opname as so', 'so.id_opname', '=', 'kp.id_opname')
            ->join('barang as b', 'b.id_barang', '=', 'so.id_barang')
            ->select('kp.*', 'so.lokasi', 'so.stok_sistem', 'so.stok_fisik', 'b.nama_barang')
            ->orderBy('kp.created_at', 'desc')
            ->limit(30)
            ->get();

        $cabangList = DB::table('toko')->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko')->get();

        $summary = [
            'total_baris_lokasi' => $rows->count(),
            'total_unit' => (int) $rows->sum('jumlah_stok'),
            'total_nilai_aset' => (float) $rows->sum('nilai_aset'),
            'item_kritis' => InventoryService::stokKritisCabang($cabang)->count(),
        ];

        return Inertia::render('laporan/stok', [
            'rows' => $rows,
            'koreksiList' => $koreksiList,
            'summary' => $summary,
            'cabangList' => $cabangList,
            'filters' => [
                'cabang' => $cabang,
            ],
        ]);
    }
}
