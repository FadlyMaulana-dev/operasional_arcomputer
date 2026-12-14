<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use App\Services\InventoryService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $role = $user->role ?? 'pemilik';
        $now = Carbon::now();
        $lokasiFilter = $user->id_cabang ?? $request->query('lokasi', 'semua');
        $branch = $lokasiFilter === 'semua' ? null : $lokasiFilter;

        $gudangPusat = InventoryService::getGudangPusat();
        $lokasiList = DB::table('toko')->when($user->id_cabang, fn ($q, $id) => $q->where('id_toko', $id))->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko', 'asc')->get();

        // 1. Stok per lokasi aktual
        $stokPerLokasi = [];
        foreach ($lokasiList as $lokasi) {
            if ($branch && $branch !== $lokasi->id_toko) {
                continue;
            }
            $sumToko = DB::table('stok_per_toko')->where('id_toko', $lokasi->id_toko)->sum('jumlah');
            $stokPerLokasi[] = [
                'id' => $lokasi->id_toko,
                'nama' => $lokasi->nama_toko,
                'is_pusat' => (bool)$lokasi->is_pusat,
                'jenis' => $lokasi->is_pusat ? 'Gudang Pusat / Sumber Utama' : 'Cabang / Lokasi Penyimpanan',
                'total_unit' => (int) $sumToko,
                'link' => '/stok?tab=semua&lokasi=' . $lokasi->id_toko
            ];
        }

        // 2. Ringkasan Stok Minimum
        $stokMinimumQuery = InventoryService::stokKritisCabang($lokasiFilter)->orderBy('total_stok');
        $totalStokMinimum = $stokMinimumQuery->count();
        $barangDiBawahMinimum = $stokMinimumQuery->take(5)->get();

        // 3. Usulan Pembelian Menunggu Persetujuan Pemilik
        $usulanMenungguPersetujuanQuery = DB::table('pembelian as p')->when($branch, fn ($q, $id) => $q->where('p.id_cabang_penerima', $id))
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'p.id_pengguna')
            ->where('p.status', 'menunggu_persetujuan')
            ->select(
                'p.id_pembelian',
                'p.tanggal_pembelian',
                'p.id_supplier',
                's.nama_supplier',
                'u.username as diajukan_oleh',
                'p.total_pembelian',
                'p.status',
                'p.catatan'
            )
            ->orderBy('p.tanggal_pembelian', 'desc');

        $totalMenungguPersetujuan = $usulanMenungguPersetujuanQuery->count();
        $daftarUsulanMenunggu = $usulanMenungguPersetujuanQuery->get();

        // Ambil detail items untuk modal/tinjauan persetujuan pemilik
        if ($daftarUsulanMenunggu->isNotEmpty()) {
            $poIds = $daftarUsulanMenunggu->pluck('id_pembelian');
            $detailItems = DB::table('detail_pembelian as dp')
                ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
                ->whereIn('dp.id_pembelian', $poIds)
                ->select('dp.*', 'b.nama_barang', 'b.satuan')
                ->get()
                ->groupBy('id_pembelian');

            $daftarUsulanMenunggu = $daftarUsulanMenunggu->map(function ($po) use ($detailItems) {
                $po->items = $detailItems[$po->id_pembelian] ?? [];
                return $po;
            });
        }

        // 4. PO Belum Diterima Seluruhnya (status: disetujui atau diterima_sebagian)
        $pembelianBelumDiterimaQuery = DB::table('pembelian as p')->when($branch, fn ($q, $id) => $q->where('p.id_cabang_penerima', $id))
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->whereIn('p.status', ['disetujui', 'diterima_sebagian'])
            ->select('p.id_pembelian', 'p.tanggal_pembelian', 's.nama_supplier', 'p.total_pembelian', 'p.status')
            ->orderBy('p.tanggal_pembelian', 'desc');

        $totalPembelianBelumDiterima = $pembelianBelumDiterimaQuery->count();
        $pembelianBelumDiterima = $pembelianBelumDiterimaQuery->take(5)->get();

        // 5. Transfer dalam pengiriman
        $transferPengirimanQuery = DB::table('transfer_barang as t')->when($branch, fn ($q) => $q->where(fn ($w) => $w->where('t.id_cabang_asal', $branch)->orWhere('t.id_cabang_tujuan', $branch)))
            ->join('barang as b', 'b.id_barang', '=', 't.id_barang')
            ->where('t.status', 'Dalam Pengiriman')
            ->select('t.id_transfer', 't.id_barang', 'b.nama_barang', 't.lokasi_asal', 't.lokasi_tujuan', 't.jumlah_kirim', 't.tanggal_kirim')
            ->orderBy('t.tanggal_kirim', 'desc');

        $totalTransferPengiriman = $transferPengirimanQuery->count();
        $transferDalamPengiriman = $transferPengirimanQuery->take(5)->get();

        // 6. Transfer Berselisih (status 'Diterima Berselisih' atau status_selisih 'menunggu_penyelesaian')
        $transferBerselisihQuery = DB::table('transfer_barang as t')->when($branch, fn ($q) => $q->where(fn ($w) => $w->where('t.id_cabang_asal', $branch)->orWhere('t.id_cabang_tujuan', $branch)))
            ->join('barang as b', 'b.id_barang', '=', 't.id_barang')
            ->where(function ($q) {
                $q->where('t.status', 'Diterima Berselisih')
                  ->orWhere('t.status_selisih', 'menunggu_penyelesaian')
                  ->orWhere('t.selisih', '>', 0);
            })
            ->where('t.status', '!=', 'Selesai')
            ->select('t.id_transfer', 't.id_barang', 'b.nama_barang', 't.lokasi_asal', 't.lokasi_tujuan', 't.jumlah_kirim', 't.jumlah_terima_layak', 't.selisih', 't.status_selisih', 't.tanggal_terima')
            ->orderBy('t.updated_at', 'desc');

        $totalTransferBerselisih = $transferBerselisihQuery->count();
        $transferBerselisih = $transferBerselisihQuery->take(5)->get();

        // 7. Pengajuan Menunggu Pemeriksaan
        $pengajuanMenunggu = DB::table('pengajuan_kebutuhan')->when($branch, fn ($q, $id) => $q->where('id_cabang_pemohon', $id))->where('status', 'diajukan')->count();

        // 8. Metrik Finansial & Operasional untuk Pemilik
        $totalOmset = (float) DB::table('penjualan')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->sum('total_bayar');
        $totalPengadaan = (float) DB::table('pembelian')->when($branch, fn ($q, $id) => $q->where('id_cabang_penerima', $id))->whereIn('status', ['disetujui', 'selesai', 'diterima_sebagian', 'diterima_seluruhnya'])->sum('total_pembelian');
        $totalNilaiAset = $branch ? (float) DB::table('stok_per_toko as st')->join('barang as b', 'b.id_barang', 'st.id_barang')
            ->where('b.is_active', 1)->where('st.id_toko', $branch)->sum(DB::raw('st.jumlah * b.harga_beli')) : (float) (DB::table('barang')->where('is_active', 1)->select(DB::raw('SUM(total_stok * COALESCE(harga_beli, 0)) as total'))->first()->total ?? 0);
        $totalBiayaJasaServis = (float) DB::table('servis')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->sum('biaya_jasa');

        // 9. Metrik & Data untuk Kasir / Penjualan
        $totalTransaksiPenjualan = DB::table('penjualan')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->count();
        $totalPelanggan = $branch ? DB::table('penjualan')->where('id_cabang', $branch)->pluck('id_pelanggan')
            ->merge(DB::table('servis')->where('id_cabang', $branch)->pluck('id_pelanggan'))->filter()->unique()->count() : DB::table('pelanggan')->count();
        $penjualanTerbaru = DB::table('penjualan as p')->when($branch, fn ($q, $id) => $q->where('p.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 'p.id_pelanggan')
            ->select(
                'p.id_penjualan',
                'p.tanggal_penjualan',
                'p.metode_pembayaran',
                'p.total_bayar',
                'pl.nama_pelanggan'
            )
            ->orderBy('p.tanggal_penjualan', 'desc')
            ->orderBy('p.id_penjualan', 'desc')
            ->take(6)
            ->get();

        $produkTerlaris = DB::table('detail_penjualan as dp')->when($branch, fn ($q) => $q->whereIn('dp.id_penjualan', DB::table('penjualan')->where('id_cabang', $branch)->select('id_penjualan')))
            ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
            ->select('b.id_barang', 'b.nama_barang', 'b.satuan', 'b.total_stok', DB::raw('SUM(dp.jumlah) as total_terjual'), DB::raw('SUM(dp.subtotal) as total_nominal'))
            ->groupBy('b.id_barang', 'b.nama_barang', 'b.satuan', 'b.total_stok')
            ->orderByDesc('total_terjual')
            ->take(5)
            ->get();

        // 10. Metrik & Data untuk Teknisi / Servis
        $totalServis = DB::table('servis')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->count();
        $servisDalamProses = DB::table('servis')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->whereIn('status_servis', ['Proses', 'Dalam Proses', 'Dikerjakan', 'Menunggu Sparepart'])->count();
        $servisMenunggu = DB::table('servis')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->whereIn('status_servis', ['Menunggu', 'Pemeriksaan', 'Baru'])->count();
        $servisSelesai = DB::table('servis')->when($branch, fn ($q, $id) => $q->where('id_cabang', $id))->whereIn('status_servis', ['Selesai', 'Selesai Dikerjakan', 'Siap Diserahkan', 'Diserahkan', 'Diambil', 'Sudah Diambil'])->count();

        $servisTerbaru = DB::table('servis as s')->when($branch, fn ($q, $id) => $q->where('s.id_cabang', $id))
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
            ->orderBy('s.tanggal_servis', 'desc')
            ->orderBy('s.id_servis', 'desc')
            ->take(6)
            ->get();

        // 11. Statistik Gabungan
        $stats = [
            'totalBarang' => DB::table('barang')->where('is_active', 1)->count(),
            'stokKritis' => $totalStokMinimum,
            'menungguPersetujuan' => $totalMenungguPersetujuan,
            'pengajuanMenunggu' => $pengajuanMenunggu,
            'pembelianBelumDiterima' => $totalPembelianBelumDiterima,
            'transferDalamPengiriman' => $totalTransferPengiriman,
            'transferBerselisih' => $totalTransferBerselisih,
            // Metrik Pemilik & Bisnis
            'totalOmset' => $totalOmset,
            'totalPengadaan' => $totalPengadaan,
            'totalNilaiAset' => $totalNilaiAset,
            'totalBiayaJasaServis' => $totalBiayaJasaServis,
            // Metrik Kasir
            'totalTransaksiPenjualan' => $totalTransaksiPenjualan,
            'totalPelanggan' => $totalPelanggan,
            // Metrik Servis
            'totalServis' => $totalServis,
            'servisDalamProses' => $servisDalamProses,
            'servisMenunggu' => $servisMenunggu,
            'servisSelesai' => $servisSelesai,
        ];

        // 12. Grafik: Pergerakan Stok 7 Hari Terakhir (Unit Masuk vs Unit Keluar dari mutasi_stok aktual)
        $pergerakanStok7Hari = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = $now->copy()->subDays($i)->format('Y-m-d');
            $dateLabel = $now->copy()->subDays($i)->translatedFormat('d M');

            $mQuery = DB::table('mutasi_stok')->whereDate('tanggal_mutasi', $date)
                ->whereNotIn('jenis_mutasi', ['Distribusi Masuk', 'Distribusi Keluar']);

            if ($branch) {
                $mQuery->whereIn(DB::raw('CASE WHEN jumlah < 0 THEN id_lokasi_asal ELSE id_lokasi_tujuan END'),
                    DB::table('lokasi_penyimpanan')->where('id_cabang', $branch)->select('id_lokasi'));
            }

            $mutasiHariIni = $mQuery->get();

            $unitMasuk = $mutasiHariIni->where('jumlah', '>', 0)->sum('jumlah');
            $unitKeluar = abs($mutasiHariIni->where('jumlah', '<', 0)->sum('jumlah'));

            $pergerakanStok7Hari[] = [
                'name' => $dateLabel,
                'tanggal' => $date,
                'masuk' => (int) $unitMasuk,
                'keluar' => (int) $unitKeluar,
            ];
        }

        // 13. Grafik Kategori: Jumlah Jenis Barang Aktif per Kategori
        $kategoriData = DB::table('barang as b')
            ->join('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->where('b.is_active', 1)
            ->select('k.nama_kategori as name', DB::raw('COUNT(b.id_barang) as value'))
            ->groupBy('k.id_kategori', 'k.nama_kategori')
            ->orderBy('value', 'desc')
            ->get();

        $colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];
        $formattedKategori = [];
        $totalBarangKategori = $kategoriData->sum('value');

        foreach ($kategoriData as $index => $item) {
            $formattedKategori[] = [
                'name' => $item->name,
                'value' => (int) $item->value,
                'color' => $colors[$index % count($colors)]
            ];
        }

        if ($branch) {
            $stocks = DB::table('stok_per_toko')->where('id_toko', $branch)->pluck('jumlah', 'id_barang');
            foreach ($produkTerlaris as $item) {
                $item->total_stok = $stocks[$item->id_barang] ?? 0;
            }
        }
        if ($role !== 'pemilik') {
            unset($stats['totalNilaiAset'], $stats['totalPengadaan']);
            $daftarUsulanMenunggu = [];
            if ($role !== 'penjualan') {
                $penjualanTerbaru = $produkTerlaris = [];
                unset($stats['totalOmset']);
            }
            if (!in_array($role, ['service', 'servise'], true)) {
                $servisTerbaru = [];
                unset($stats['totalBiayaJasaServis']);
            }
            if ($role !== 'gudang') {
                $pembelianBelumDiterima = $transferDalamPengiriman = $transferBerselisih = [];
            }
        }
        return Inertia::render('dashboard', [
            'stats' => $stats,
            'stokPerLokasi' => $stokPerLokasi,
            'barangDiBawahMinimum' => $barangDiBawahMinimum,
            'pembelianBelumDiterima' => $pembelianBelumDiterima,
            'transferDalamPengiriman' => $transferDalamPengiriman,
            'transferBerselisih' => $transferBerselisih,
            'usulanMenungguPersetujuan' => $daftarUsulanMenunggu,
            'lokasiList' => $lokasiList,
            'gudangPusat' => $gudangPusat,
            'userRole' => $role,
            'charts' => [
                'pergerakanStok' => $pergerakanStok7Hari,
                'kategori' => $formattedKategori,
                'totalJenisBarang' => $totalBarangKategori,
            ],
            'penjualanTerbaru' => $penjualanTerbaru,
            'produkTerlaris' => $produkTerlaris,
            'servisTerbaru' => $servisTerbaru,
            'filters' => [
                'lokasi' => $lokasiFilter,
            ],
            'currentDate' => $now->translatedFormat('l, d F Y - H:i') . ' WIB',
        ]);
    }
}
