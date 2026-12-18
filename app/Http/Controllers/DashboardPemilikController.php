<?php

namespace App\Http\Controllers;

use App\Services\InventoryService;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardPemilikController extends Controller
{
    public function __invoke(): Response
    {
        $today = today();
        $start = $today->copy()->startOfMonth();
        $previous = $start->copy()->subMonth();
        $days = min($today->day, $previous->daysInMonth);
        $stores = DB::table('toko')->where('is_active', 1)->orderByDesc('is_pusat')->get();
        $ids = $stores->pluck('id_toko');

        // Agregasi harian juga dipakai untuk membandingkan bulan yang panjangnya berbeda.
        $sales = DB::table('penjualan as p')->whereIn('p.id_cabang', $ids)
            ->where('p.status_transaksi', 'selesai')
            ->where('p.tanggal_penjualan', '<', $today->copy()->addDay());
        $daily = (clone $sales)->where('p.tanggal_penjualan', '>=', $start->copy()->subMonths(5))
            ->selectRaw('p.id_cabang, DATE(p.tanggal_penjualan) as hari, COUNT(*) as transaksi, SUM(p.total_bayar) as omzet')
            ->groupBy('p.id_cabang')->groupByRaw('DATE(p.tanggal_penjualan)')->get();
        $current = $daily->where('hari', '>=', $start->toDateString());
        $matched = $current->where('hari', '<', $start->copy()->addDays($days)->toDateString());
        $prior = $daily->where('hari', '>=', $previous->toDateString())
            ->where('hari', '<', $previous->copy()->addDays($days)->toDateString());
        $branches = $stores->map(function ($branch) use ($current, $matched, $prior) {
            $rows = $current->where('id_cabang', $branch->id_toko);
            return [
                'nama' => $branch->nama_toko,
                'omzet' => (float) $rows->sum('omzet'),
                'transaksi' => (int) $rows->sum('transaksi'),
                'selisih' => (float) $matched->where('id_cabang', $branch->id_toko)->sum('omzet')
                    - $prior->where('id_cabang', $branch->id_toko)->sum('omzet'),
            ];
        });
        $trend = collect(range(5, 0))->map(function ($offset) use ($daily, $start) {
            $month = $start->copy()->subMonths($offset);
            $rows = $daily->where('hari', '>=', $month->toDateString())
                ->where('hari', '<', $month->copy()->addMonth()->toDateString());

            return ['bulan' => $month->translatedFormat('M y'), 'omzet' => (float) $rows->sum('omzet')];
        });

        $sales->where('p.tanggal_penjualan', '>=', $start);
        $buyers = (clone $sales)->whereNotNull('p.id_pelanggan')
            ->selectRaw('COUNT(*) as frekuensi')->groupBy('p.id_pelanggan')->get();
        $items = (clone $sales)->join('detail_penjualan as d', 'd.id_penjualan', '=', 'p.id_penjualan');
        $products = (clone $items)
            ->join('barang as b', 'b.id_barang', '=', 'd.id_barang')
            ->selectRaw('b.nama_barang as nama, SUM(d.jumlah) as unit')
            ->groupBy('b.id_barang', 'b.nama_barang')->orderByDesc('unit')->orderBy('b.nama_barang')->get();
        $priority = $items->joinSub(InventoryService::stokKritisCabang(), 'kritis', fn ($join) => $join
            ->on('kritis.id_barang', '=', 'd.id_barang')->on('kritis.id_toko', '=', 'p.id_cabang'))
            ->selectRaw('kritis.nama_barang as barang, kritis.nama_toko as cabang, kritis.total_stok as stok, kritis.stok_minimum as batas, SUM(d.jumlah) as unit')
            ->groupBy('kritis.id_barang', 'kritis.id_toko', 'kritis.nama_barang', 'kritis.nama_toko', 'kritis.total_stok', 'kritis.stok_minimum')
            ->orderByDesc('unit')->orderBy('stok')->orderBy('barang')->first();
        $service = DB::table('servis')->whereIn('id_cabang', $ids)
            ->whereBetween('tanggal_servis', [$start, $today->copy()->endOfDay()])
            ->selectRaw('status_servis, COUNT(*) as jumlah')->groupBy('status_servis')->get();
        $stock = DB::table('persediaan_lokasi as p')
            ->join('barang as b', 'b.id_barang', '=', 'p.id_barang')
            ->join('lokasi_penyimpanan as l', 'l.id_lokasi', '=', 'p.id_lokasi')
            ->whereIn('l.id_cabang', $ids)->where('b.is_active', 1);
        $value = DB::raw('p.jumlah_stok * b.harga_beli');
        $assets = (float) (clone $stock)->sum($value);
        $unsold = (float) $stock->whereNotExists(function ($q) use ($today) {
            $q->selectRaw('1')->from('detail_penjualan as d')
                ->join('penjualan as j', 'j.id_penjualan', '=', 'd.id_penjualan')
                ->whereColumn('d.id_barang', 'p.id_barang')->whereColumn('j.id_cabang', 'l.id_cabang')
                ->where('j.status_transaksi', 'selesai')
                ->whereBetween('j.tanggal_penjualan', [$today->copy()->subDays(29), $today->copy()->endOfDay()]);
        })->sum($value);

        return Inertia::render('dashboard-pemilik', [
            'periode' => $today->translatedFormat('F Y'),
            'cabang' => $branches,
            'aset' => $assets,
            'analisis' => [
                'tanggal' => $today->translatedFormat('j F Y'),
                'tren' => $trend,
                'pembanding' => 'Tanggal '.($days === 1 ? '1' : '1–'.$days).' '.$start->translatedFormat('M Y').' dibanding '.$previous->translatedFormat('M Y'),
                'kini' => ['omzet' => (float) $matched->sum('omzet'), 'transaksi' => (int) $matched->sum('transaksi')],
                'lalu' => ['omzet' => (float) $prior->sum('omzet'), 'transaksi' => (int) $prior->sum('transaksi')],
                'pelanggan' => $buyers->count(),
                'berulang' => $buyers->where('frekuensi', '>', 1)->count(),
                'prioritas' => $priority,
                'unit' => (int) $products->sum('unit'),
                'terlaris' => $products->take(3)->map(fn ($item) => ['nama' => $item->nama, 'unit' => (int) $item->unit]),
                'servis' => (int) $service->sum('jumlah'),
                'selesai' => (int) $service->whereIn('status_servis', ['Selesai', 'Selesai Dikerjakan', 'Siap Diserahkan', 'Diserahkan', 'Diambil'])->sum('jumlah'),
                'tanpaPenjualan' => $unsold,
            ],
            'kritis' => InventoryService::stokKritisCabang('semua')->count(),
            'keputusan' => [
                'pengajuan' => DB::table('pengajuan_kebutuhan')->whereIn('status', ['diajukan', 'diperiksa'])->count(),
                'persetujuan' => DB::table('pembelian')->where('status', 'menunggu_persetujuan')->count(),
                'transfer' => DB::table('transfer_barang')->where('status', 'Diajukan')
                    ->orWhere('status_selisih', 'menunggu_penyelesaian')->count(),
                'opname' => DB::table('stock_opname')->where('status', 'Menunggu Konfirmasi')
                    ->whereColumn('stok_fisik', '<>', 'stok_sistem')->count(),
            ],
        ]);
    }
}
