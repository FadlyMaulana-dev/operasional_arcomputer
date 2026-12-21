<?php

namespace App\Http\Controllers;

use App\Services\InventoryService;
use App\Services\PengajuanKebutuhanService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ServisController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $statusFilter = $request->query('status', 'semua');

        $query = DB::table('servis as s')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('s.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(s.id_teknisi_penerima, s.id_pengguna)'))
            ->leftJoin('tagihan_servis as ts', 'ts.id_servis', '=', 's.id_servis')
            ->leftJoin('pembayaran_servis as ps', 'ps.id_tagihan_servis', '=', 'ts.id_tagihan_servis')
            ->leftJoin('penyerahan_unit as pu', 'pu.id_servis', '=', 's.id_servis')
            ->select(
                's.*',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                'pp.nomor_seri',
                't.nama_toko as nama_cabang',
                'u.username as nama_teknisi_penerima',
                'ts.id_tagihan_servis',
                'ts.total_tagihan',
                'ts.status_tagihan',
                'ps.id_pembayaran_servis',
                'ps.nomor_bukti',
                'pu.id_penyerahan',
                'pu.waktu_penyerahan'
            )->selectSub(DB::table('estimasi_servis')->select('estimasi_waktu')
                ->whereColumn('id_servis', 's.id_servis')->where('status_estimasi', '!=', 'draf')
                ->orderByDesc('nomor_versi')->limit(1), 'estimasi_waktu');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('s.id_servis', 'like', "%{$search}%")
                  ->orWhere('s.nomor_servis', 'like', "%{$search}%")
                  ->orWhere('pl.nama_pelanggan', 'like', "%{$search}%")
                  ->orWhere('s.keluhan', 'like', "%{$search}%")
                  ->orWhere('pp.jenis_perangkat', 'like', "%{$search}%")
                  ->orWhere('pp.merek', 'like', "%{$search}%")
                  ->orWhere('pp.tipe', 'like', "%{$search}%")
                  ->orWhere('pp.nomor_seri', 'like', "%{$search}%");
            });
        }

        if ($statusFilter && $statusFilter !== 'semua') {
            $query->where('s.status_servis', $statusFilter);
        }

        $servis = $query->orderBy('s.tanggal_servis', 'DESC')
            ->orderBy('s.id_servis', 'DESC')
            ->get();

        $pelanggans = DB::table('pelanggan')->orderBy('nama_pelanggan')->get();
        $perangkats = DB::table('perangkat_pelanggan')->orderBy('created_at', 'desc')->get();
        $cabangList = DB::table('toko')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('id_toko', $id))->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko')->get();

        return Inertia::render('servis/index', [
            'servis' => $servis,
            'pelanggans' => $pelanggans,
            'perangkats' => $perangkats,
            'cabangList' => $cabangList,
            'userRole' => Auth::user()->role ?? 'service',
            'filters' => [
                'search' => $search,
                'status' => $statusFilter,
            ],
        ]);
    }

    /**
     * FR-SRV-08: Halaman Riwayat Servis (untuk Pemilik & Teknisi)
     * Menampilkan unit sudah diserahkan, estimasi ditolak, gagal diperbaiki, atau pencarian riwayat servis lama.
     */
    public function riwayat(Request $request)
    {
        $user = Auth::user();
        $role = strtolower($user->role ?? '');
        if (!in_array($role, ['pemilik', 'admin', 'service', 'servise', 'penjualan'])) {
            abort(403, 'Anda tidak memiliki akses ke Riwayat Servis.');
        }

        $search = $request->query('search');
        $statusFilter = $request->query('status', 'semua');

        $query = DB::table('servis as s')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('s.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(s.id_teknisi_penerima, s.id_pengguna)'))
            ->leftJoin('tagihan_servis as ts', 'ts.id_servis', '=', 's.id_servis')
            ->leftJoin('pembayaran_servis as ps', 'ps.id_tagihan_servis', '=', 'ts.id_tagihan_servis')
            ->leftJoin('penyerahan_unit as pu', 'pu.id_servis', '=', 's.id_servis')
            ->select(
                's.*',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                'pp.nomor_seri',
                't.nama_toko as nama_cabang',
                'u.username as nama_teknisi_penerima',
                'ts.id_tagihan_servis',
                'ts.total_tagihan',
                'ts.status_tagihan',
                'ps.nomor_bukti',
                'ps.waktu_bayar',
                'pu.id_penyerahan',
                'pu.nama_penerima',
                'pu.waktu_penyerahan',
                'pu.tanggal_akhir_garansi'
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('s.id_servis', 'like', "%{$search}%")
                  ->orWhere('s.nomor_servis', 'like', "%{$search}%")
                  ->orWhere('pl.nama_pelanggan', 'like', "%{$search}%")
                  ->orWhere('pp.jenis_perangkat', 'like', "%{$search}%")
                  ->orWhere('pp.merek', 'like', "%{$search}%")
                  ->orWhere('pp.tipe', 'like', "%{$search}%")
                  ->orWhere('pp.nomor_seri', 'like', "%{$search}%")
                  ->orWhere('s.keluhan', 'like', "%{$search}%");
            });
        }

        if ($statusFilter === 'arsip_selesai') {
            $query->whereIn('s.status_servis', ['Diserahkan', 'Diambil', 'Estimasi Ditolak', 'Gagal Diperbaiki']);
        } elseif ($statusFilter && $statusFilter !== 'semua') {
            $query->where('s.status_servis', $statusFilter);
        }

        $riwayat = $query->orderBy('s.tanggal_servis', 'DESC')
            ->orderBy('s.id_servis', 'DESC')
            ->get();

        return Inertia::render('servis/riwayat', [
            'riwayat' => $riwayat,
            'userRole' => $role,
            'filters' => [
                'search' => $search,
                'status' => $statusFilter,
            ],
        ]);
    }

    public function show($idServis)
    {
        $servis = DB::table('servis as s')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('s.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(s.id_teknisi_penerima, s.id_pengguna)'))
            ->where('s.id_servis', $idServis)
            ->select(
                's.*',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                'pl.alamat as alamat_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                'pp.nomor_seri',
                't.nama_toko as nama_cabang',
                'u.username as nama_teknisi_penerima'
            )
            ->first();

        if (!$servis) {
            abort(404, 'Data servis tidak ditemukan.');
        }

        $pemeriksaans = DB::table('pemeriksaan_servis as ps')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'ps.id_teknisi')
            ->where('ps.id_servis', $idServis)
            ->select('ps.*', 'u.username as nama_teknisi')
            ->orderBy('ps.waktu_pemeriksaan', 'desc')
            ->get();

        $pemeriksaanIds = $pemeriksaans->pluck('id_pemeriksaan');
        $rekomendasisAll = DB::table('rekomendasi_perbaikan')
            ->whereIn('id_pemeriksaan', $pemeriksaanIds)
            ->orderBy('created_at', 'asc')
            ->get();

        $rekomendasiByPemeriksaan = $rekomendasisAll->groupBy('id_pemeriksaan');
        $pemeriksaans = $pemeriksaans->map(function ($p) use ($rekomendasiByPemeriksaan) {
            $p->rekomendasis = $rekomendasiByPemeriksaan[$p->id_pemeriksaan] ?? [];
            return $p;
        });

        $estimasis = DB::table('estimasi_servis as es')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'es.id_teknisi')
            ->where('es.id_servis', $idServis)
            ->select('es.*', 'u.username as nama_teknisi')
            ->orderBy('es.nomor_versi', 'desc')
            ->get();

        $estimasiIds = $estimasis->pluck('id_estimasi');
        $detailEstimasisAll = DB::table('detail_estimasi_servis as des')
            ->leftJoin('barang as b', 'b.id_barang', '=', 'des.id_barang')
            ->leftJoin('rekomendasi_perbaikan as rp', 'rp.id_rekomendasi', '=', 'des.id_rekomendasi')
            ->whereIn('des.id_estimasi', $estimasiIds)
            ->select('des.*', 'b.nama_barang', 'b.satuan', 'rp.uraian_rekomendasi')
            ->get();

        $detailEstimasiByEst = $detailEstimasisAll->groupBy('id_estimasi');
        $estimasis = $estimasis->map(function ($e) use ($detailEstimasiByEst) {
            $e->details = $detailEstimasiByEst[$e->id_estimasi] ?? [];
            return $e;
        });

        $latestEstimasi = $estimasis->first();
        $perluPersetujuanUlang = $latestEstimasi !== null && $latestEstimasi->status_estimasi !== 'disetujui';

        $kebutuhans = DB::table('kebutuhan_sparepart_servis as ks')
            ->leftJoin('detail_pengajuan_kebutuhan as dk', 'dk.id_baris_pengajuan', 'ks.id_baris_pengajuan')
            ->leftJoin('pengajuan_kebutuhan as pk', 'pk.id_pengajuan', 'dk.id_pengajuan')
            ->join('barang as b', 'b.id_barang', '=', 'ks.id_barang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'ks.id_teknisi')
            ->where('ks.id_servis', $idServis)
            ->select('ks.*', 'pk.nomor_pengajuan', 'pk.status as status_pengajuan', 'b.nama_barang', 'b.satuan', 'b.harga_jual', 'u.username as nama_teknisi')
            ->orderBy('ks.waktu_pencatatan', 'desc')
            ->get();

        $kebutuhanIds = $kebutuhans->pluck('id_kebutuhan_sparepart');
        $pemakaiansByKeb = DB::table('pemakaian_sparepart_servis as pss')
            ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pss.id_lokasi_asal')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'pss.id_teknisi')
            ->whereIn('pss.id_kebutuhan_sparepart', $kebutuhanIds)
            ->select('pss.*', 'lp.nama_lokasi', 'lp.kode_lokasi', 'u.username as nama_teknisi')
            ->orderBy('pss.waktu_konfirmasi', 'desc')
            ->get()
            ->groupBy('id_kebutuhan_sparepart');

        $kebutuhans = $kebutuhans->map(function ($k) use ($pemakaiansByKeb) {
            $items = $pemakaiansByKeb[$k->id_kebutuhan_sparepart] ?? collect();
            $k->pemakaians = $items;
            $k->total_dipakai = (int) $items->sum('jumlah_dipakai');
            return $k;
        });

        $tindakans = DB::table('tindakan_perbaikan as tp')
            ->leftJoin('rekomendasi_perbaikan as rp', 'rp.id_rekomendasi', '=', 'tp.id_rekomendasi')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'tp.id_teknisi')
            ->where('tp.id_servis', $idServis)
            ->select('tp.*', 'rp.uraian_rekomendasi', 'u.username as nama_teknisi')
            ->orderBy('tp.waktu_pencatatan', 'desc')
            ->get();

        $pemeriksaanAkhirs = DB::table('pemeriksaan_akhir_servis as pa')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'pa.id_teknisi')
            ->where('pa.id_servis', $idServis)
            ->select('pa.*', 'u.username as nama_teknisi')
            ->orderBy('pa.waktu_pemeriksaan', 'desc')->orderByDesc('pa.id_pemeriksaan_akhir')
            ->get();

        $riwayatVerifikasi = DB::table('riwayat_verifikasi_biaya_servis as rv')
            ->leftJoin('estimasi_servis as es', 'es.id_estimasi', '=', 'rv.id_estimasi')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'rv.id_petugas')
            ->where('rv.id_servis', $idServis)
            ->select('rv.*', 'es.nomor_versi', 'u.username as nama_petugas')
            ->orderBy('rv.waktu_peristiwa', 'desc')
            ->get();

        $tagihan = DB::table('tagihan_servis as ts')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'ts.id_petugas_konfirmasi')
            ->where('ts.id_servis', $idServis)
            ->select('ts.*', 'u.username as nama_petugas_konfirmasi')
            ->first();

        $pembayaran = null;
        if ($tagihan) {
            $pembayaran = DB::table('pembayaran_servis as ps')
                ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'ps.id_kasir')
                ->where('ps.id_tagihan_servis', $tagihan->id_tagihan_servis)
                ->select('ps.*', 'u.username as nama_kasir')
                ->first();
        }

        $penyerahan = DB::table('penyerahan_unit as pu')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'pu.id_petugas')
            ->where('pu.id_servis', $idServis)
            ->select('pu.*', 'u.username as nama_petugas')
            ->first();

        $persediaanMap = DB::table('persediaan_lokasi')->whereIn('id_lokasi', DB::table('lokasi_penyimpanan')->select('id_lokasi')->where('is_active', 1)->where('id_cabang', $servis->id_cabang))
            ->get()
            ->groupBy('id_barang')
            ->map(fn ($rows) => $rows->pluck('jumlah_stok', 'id_lokasi'));

        $branches = DB::table('toko')->where('is_active', 1)->orderByDesc('is_pusat')->get(['id_toko', 'nama_toko']);
        $stock = DB::table('persediaan_lokasi as p')
            ->join('lokasi_penyimpanan as l', 'l.id_lokasi', 'p.id_lokasi')
            ->where('l.is_active', 1)->groupBy('p.id_barang', 'l.id_cabang')
            ->selectRaw('p.id_barang, l.id_cabang, sum(p.jumlah_stok) as jumlah')
            ->get()->groupBy('id_barang');

        $barangs = DB::table('barang')
            ->where('is_active', 1)
            ->select('id_barang', 'nama_barang', 'satuan', 'harga_jual', 'total_stok')
            ->orderBy('nama_barang')
            ->get()
            ->map(function ($b) use ($persediaanMap, $branches, $stock) {
                $qty = $stock->get($b->id_barang, collect())->pluck('jumlah', 'id_cabang');
                $b->stok_cabang = $branches->map(fn ($t) => [
                    'nama' => $t->nama_toko, 'jumlah' => (int) $qty->get($t->id_toko, 0),
                ]);
                $b->stok_per_lokasi = $persediaanMap[$b->id_barang] ?? [];
                $b->total_stok = collect($b->stok_per_lokasi)->sum();
                return $b;
            });

        $lokasiPenyimpananList = DB::table('lokasi_penyimpanan as lp')
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->where('lp.is_active', 1)
            ->when($servis->id_cabang, fn ($q) => $q->where('lp.id_cabang', $servis->id_cabang))
            ->select('lp.id_lokasi', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi', 't.nama_toko as nama_cabang')
            ->orderBy('lp.nama_lokasi')
            ->get();

        $transferList = DB::table('transfer_barang')->when($servis->id_cabang, fn ($q, $id) => $q->where('id_cabang_tujuan', $id))->orderBy('created_at', 'desc')->limit(50)->get();
        $serviceNumber = $servis->nomor_servis ?: $idServis;
        $barisPengajuanList = DB::table('detail_pengajuan_kebutuhan as dpk')->when($servis->id_cabang, fn ($q, $id) => $q->where('pk.id_cabang_pemohon', $id))
            ->join('pengajuan_kebutuhan as pk', 'pk.id_pengajuan', '=', 'dpk.id_pengajuan')
            ->join('barang as b', 'b.id_barang', '=', 'dpk.id_barang')
            ->whereIn('pk.status', ['diajukan', 'dalam pemenuhan'])
            ->select('dpk.id_baris_pengajuan', 'pk.nomor_pengajuan', 'pk.id_transfer', 'dpk.id_barang', 'b.nama_barang', 'dpk.jumlah_diminta')
            ->addSelect('pk.alasan')
            ->orderBy('dpk.created_at', 'desc')
            ->get()->filter(function ($row) use ($serviceNumber) {
                $ref = $this->serviceReference($row->alasan);
                unset($row->alasan);
                $row->terkait_servis = (int) ($ref === $serviceNumber);

                return !$ref || $row->terkait_servis;
            })->values();

        $notaTerkirim = $riwayatVerifikasi->contains('jenis_peristiwa', 'kirim_nota');

        return Inertia::render('servis/show', [
            'servis' => $servis,
            'antreanAktif' => DB::table('servis')->where('id_cabang', $servis->id_cabang)
                ->whereIn('status_servis', ['Menunggu', 'Proses', 'Dikerjakan'])->count(),
            'pemeriksaans' => $pemeriksaans,
            'rekomendasisAll' => $rekomendasisAll,
            'estimasis' => $estimasis,
            'latestEstimasi' => $latestEstimasi,
            'perluPersetujuanUlang' => $perluPersetujuanUlang,
            'detailEstimasisAll' => $detailEstimasisAll,
            'kebutuhans' => $kebutuhans,
            'tindakans' => $tindakans,
            'pemeriksaanAkhirs' => $pemeriksaanAkhirs,
            'riwayatVerifikasi' => $riwayatVerifikasi,
            'notaTerkirim' => $notaTerkirim,
            'tagihan' => $tagihan,
            'pembayaran' => $pembayaran,
            'penyerahan' => $penyerahan,
            'barangs' => $barangs,
            'lokasiPenyimpananList' => $lokasiPenyimpananList,
            'transferList' => $transferList,
            'barisPengajuanList' => $barisPengajuanList,
            'userRole' => Auth::user()->role ?? 'service',
        ]);
    }

    /**
     * FR-SRV-06: Nota Hasil Servis (Cetak & Unduh)
     */
    public function nota($idServis)
    {
        $servis = DB::table('servis as s')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('s.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(s.id_teknisi_penerima, s.id_pengguna)'))
            ->where('s.id_servis', $idServis)
            ->select(
                's.*',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                'pl.alamat as alamat_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                'pp.nomor_seri',
                't.nama_toko as nama_cabang',
                't.alamat as alamat_cabang',
                'u.username as nama_teknisi_penerima'
            )
            ->first();

        if (!$servis) {
            abort(404, 'Data servis tidak ditemukan.');
        }

        $pemeriksaanAkhir = DB::table('pemeriksaan_akhir_servis')
            ->where('id_servis', $idServis)
            ->orderBy('waktu_pemeriksaan', 'desc')->orderByDesc('id_pemeriksaan_akhir')
            ->first();

        $tindakans = DB::table('tindakan_perbaikan')
            ->where('id_servis', $idServis)
            ->orderBy('waktu_pencatatan', 'asc')
            ->get();

        $spareparts = DB::table('pemakaian_sparepart_servis as pss')
            ->join('kebutuhan_sparepart_servis as ks', 'ks.id_kebutuhan_sparepart', '=', 'pss.id_kebutuhan_sparepart')
            ->join('barang as b', 'b.id_barang', '=', 'ks.id_barang')
            ->where('ks.id_servis', $idServis)
            ->select('b.nama_barang', 'b.satuan', 'b.harga_jual', 'pss.jumlah_dipakai', 'pss.waktu_konfirmasi')
            ->get();

        $estimasiDisetujui = DB::table('estimasi_servis')
            ->where('id_servis', $idServis)
            ->where('status_estimasi', 'disetujui')
            ->orderBy('nomor_versi', 'desc')
            ->first();

        $tagihan = DB::table('tagihan_servis')->where('id_servis', $idServis)->first();
        $pembayaran = $tagihan
            ? DB::table('pembayaran_servis')->where('id_tagihan_servis', $tagihan->id_tagihan_servis)->first()
            : null;
        $penyerahan = DB::table('penyerahan_unit')->where('id_servis', $idServis)->first();

        return Inertia::render('servis/nota', [
            'servis' => $servis,
            'pemeriksaanAkhir' => $pemeriksaanAkhir,
            'tindakans' => $tindakans,
            'spareparts' => $spareparts,
            'estimasiDisetujui' => $estimasiDisetujui,
            'tagihan' => $tagihan,
            'pembayaran' => $pembayaran,
            'penyerahan' => $penyerahan,
        ]);
    }

    /**
     * FR-SRV-06: Teruskan Nota Hasil Servis ke Kasir untuk verifikasi biaya
     */
    public function teruskanKeKasir(Request $request, $idServis)
    {
        $servis = DB::table('servis')->where('id_servis', $idServis)->first();
        if (!$servis) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $lulusQc = DB::table('pemeriksaan_akhir_servis')
            ->where('id_servis', $idServis)
            ->orderByDesc('waktu_pemeriksaan')->orderByDesc('id_pemeriksaan_akhir')->value('status_kelulusan') === 'lulus';

        if (!$lulusQc) {
            return redirect()->back()->with('error', 'Nota hanya dapat diteruskan ke Kasir setelah Pemeriksaan Akhir dinyatakan Lulus.');
        }

        $validated = $request->validate([
            'biaya_jasa' => 'nullable|numeric|min:0',
            'biaya_sparepart' => 'nullable|numeric|min:0',
            'catatan' => 'nullable|string',
        ]);

        DB::transaction(function () use ($idServis, $servis, $validated) {
            DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
            $user = Auth::user();
            $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

            $est = $this->assertLatestEstimateApprovedIfPresent($idServis);

            $biayaJasa = isset($validated['biaya_jasa']) ? (float) $validated['biaya_jasa'] : (float) ($servis->biaya_jasa ?? 0);
            if ($est && !isset($validated['biaya_jasa'])) {
                $estJasa = (float) DB::table('detail_estimasi_servis')
                    ->where('id_estimasi', $est->id_estimasi)
                    ->where('jenis_biaya', 'jasa')
                    ->sum('subtotal');
                if ($estJasa > 0) {
                    $biayaJasa = $estJasa;
                }
            }

            $biayaSp = isset($validated['biaya_sparepart']) ? (float) $validated['biaya_sparepart'] : (float) DB::table('pemakaian_sparepart_servis as pss')
                ->join('kebutuhan_sparepart_servis as ks', 'ks.id_kebutuhan_sparepart', '=', 'pss.id_kebutuhan_sparepart')
                ->join('barang as b', 'b.id_barang', '=', 'ks.id_barang')
                ->where('ks.id_servis', $idServis)
                ->select(DB::raw('COALESCE(SUM(pss.jumlah_dipakai * COALESCE(b.harga_jual, 0)), 0) as total_sp'))
                ->value('total_sp');

            $totalTagihan = $biayaJasa + $biayaSp;
            $invoice = DB::table('tagihan_servis')->where('id_servis', $idServis)->lockForUpdate()->first();
            if ($invoice && !in_array($invoice->status_tagihan, ['belum_dibayar', 'koreksi'])) {
                throw \Illuminate\Validation\ValidationException::withMessages(['tagihan' => 'Tagihan sudah selesai.']);
            }
            if ($invoice?->status_tagihan === 'koreksi' && (empty($validated['catatan']) || !isset($validated['biaya_jasa'], $validated['biaya_sparepart']))) {
                throw \Illuminate\Validation\ValidationException::withMessages(['catatan' => 'Lengkapi rincian dan penjelasan koreksi.']);
            }
            if ($invoice?->status_tagihan === 'belum_dibayar') {
                $totalTagihan = $invoice->total_tagihan;
            }
            if ($est && $totalTagihan > (float) $est->total_estimasi) {
                throw \Illuminate\Validation\ValidationException::withMessages(['biaya_jasa' => 'Total melebihi estimasi yang disetujui.']);
            }
            DB::table('riwayat_verifikasi_biaya_servis')->insert([
                'id_verifikasi' => substr('VER-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                'id_servis' => $idServis,
                'id_estimasi' => $est?->id_estimasi,
                'jenis_peristiwa' => $invoice ? 'kirim_ulang' : 'kirim_nota',
                'catatan_koreksi' => $validated['catatan'] ?? 'Nota hasil servis diteruskan teknisi ke Kasir untuk verifikasi biaya.',
                'biaya_akhir' => $totalTagihan,
                'id_petugas' => $validUser,
                'waktu_peristiwa' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            if ($invoice?->status_tagihan === 'koreksi') {
                DB::table('tagihan_servis')->where('id_servis', $idServis)->update([
                    'biaya_jasa' => $biayaJasa, 'biaya_sparepart' => $biayaSp, 'total_tagihan' => $totalTagihan,
                    'status_tagihan' => $totalTagihan > 0 ? 'belum_dibayar' : 'tidak_ada_tagihan',
                    'updated_at' => now(),
                ]);
                if ($totalTagihan == 0.0) {
                    DB::table('servis')->where('id_servis', $idServis)->update(['status_servis' => 'Siap Diserahkan', 'updated_at' => now()]);
                }
            } elseif (!$invoice) {
                DB::table('tagihan_servis')->insert([
                    'id_tagihan_servis' => substr('INV-SRV-' . date('YmdHis') . '-' . strtoupper(Str::random(2)), 0, 30),
                    'id_servis' => $idServis,
                    'id_estimasi_disetujui' => $est?->id_estimasi,
                    'biaya_jasa' => $biayaJasa,
                    'biaya_sparepart' => $biayaSp,
                    'total_tagihan' => $totalTagihan,
                    'status_tagihan' => $totalTagihan == 0.0 ? 'tidak_ada_tagihan' : 'belum_dibayar',
                    'id_petugas_konfirmasi' => $validUser,
                    'waktu_konfirmasi_biaya' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if ($totalTagihan == 0.0) {
                    DB::table('servis')->where('id_servis', $idServis)->update([
                        'status_servis' => 'Siap Diserahkan',
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return redirect()->back()->with('success', 'Nota hasil servis berhasil diteruskan ke Kasir untuk verifikasi & pembayaran.');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_pelanggan' => 'required|string|exists:pelanggan,id_pelanggan',
            'id_cabang' => 'required|string|exists:toko,id_toko',
            'id_perangkat' => 'nullable|string|exists:perangkat_pelanggan,id_perangkat',
            'perangkat_baru_jenis' => 'required_without:id_perangkat|nullable|string|max:60',
            'perangkat_baru_merek' => 'nullable|string|max:60',
            'perangkat_baru_tipe' => 'nullable|string|max:80',
            'perangkat_baru_seri' => 'nullable|string|max:80',
            'keluhan' => 'required|string',
            'biaya_jasa' => 'nullable|numeric|min:0',
        ]);

        try {
            $idServis = DB::transaction(function () use ($validated) {
                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                $idPerangkat = $validated['id_perangkat'] ?? null;
                if ($idPerangkat) {
                    $dev = DB::table('perangkat_pelanggan')->where('id_perangkat', $idPerangkat)->first();
                    if (!$dev || $dev->id_pelanggan !== $validated['id_pelanggan']) {
                        throw new Exception('Perangkat yang dipilih bukan milik pelanggan tersebut.');
                    }
                } else {
                    $idPerangkat = 'DEV-' . date('Ymd') . '-' . strtoupper(Str::random(4));
                    DB::table('perangkat_pelanggan')->insert([
                        'id_perangkat' => substr($idPerangkat, 0, 30),
                        'id_pelanggan' => $validated['id_pelanggan'],
                        'jenis_perangkat' => $validated['perangkat_baru_jenis'],
                        'merek' => $validated['perangkat_baru_merek'] ?? null,
                        'tipe' => $validated['perangkat_baru_tipe'] ?? null,
                        'nomor_seri' => $validated['perangkat_baru_seri'] ?? null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                $prefix = 'SRV-' . date('Ymd');
                $lastSrv = DB::table('servis')->where('id_servis', 'like', $prefix . '-%')->orderBy('id_servis', 'desc')->first();
                $num = $lastSrv ? ((int) substr($lastSrv->id_servis, -3) + 1) : 1;
                $idServis = substr($prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT), 0, 25);

                DB::table('servis')->insert([
                    'id_servis' => $idServis,
                    'nomor_servis' => $idServis,
                    'id_pelanggan' => $validated['id_pelanggan'],
                    'id_perangkat' => $idPerangkat,
                    'id_cabang' => $validated['id_cabang'],
                    'id_pengguna' => $validUser,
                    'id_teknisi_penerima' => $validUser,
                    'tanggal_servis' => date('Y-m-d'),
                    'waktu_pendaftaran' => now(),
                    'keluhan' => $validated['keluhan'],
                    'status_servis' => 'Menunggu',
                    'biaya_jasa' => $validated['biaya_jasa'] ?? 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                return $idServis;
            });

            return redirect()->route('servis.show', $idServis)->with('success', "Order servis {$idServis} berhasil didaftarkan.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function foto(Request $request, string $servis, string $foto)
    {
        $path = DB::table('pemeriksaan_servis')->where('id_servis', $servis)
            ->where('id_pemeriksaan', $foto)->value('rujukan_foto');
        $disk = \Illuminate\Support\Facades\Storage::disk('local');
        abort_unless($path && preg_match('~^servis-foto/[a-zA-Z0-9]+\.(jpg|jpeg|png|webp)$~D', $path) && $disk->exists($path), 404);

        return $disk->response($path, null, ['Cache-Control' => 'private, no-store']);
    }

    public function storePemeriksaan(Request $request, $idServis)
    {
        $servis = DB::table('servis')->where('id_servis', $idServis)->first();
        if (!$servis) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'jenis_pemeriksaan' => 'required|string|max:50',
            'komponen' => 'nullable|string|max:120',
            'kondisi_awal' => 'nullable|string',
            'kelengkapan' => 'nullable|string',
            'hasil_pemeriksaan' => 'required|string',
            'diagnosis' => 'required|string',
            'foto' => 'nullable|image|mimes:jpeg,png,webp|max:2048',
        ]);

        if ($request->hasFile('foto')) {
            $validated['rujukan_foto'] = $request->file('foto')->store('servis-foto', 'local');
            abort_unless($validated['rujukan_foto'], 500);
        }
        $user = Auth::user();
        $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

        DB::transaction(function () use ($idServis, $validated, $validUser, $servis) {
            $idPemeriksaan = substr('CHK-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);
            DB::table('pemeriksaan_servis')->insert([
                'id_pemeriksaan' => $idPemeriksaan,
                'id_servis' => $idServis,
                'jenis_pemeriksaan' => $validated['jenis_pemeriksaan'],
                'komponen' => $validated['komponen'] ?? null,
                'kondisi_awal' => $validated['kondisi_awal'] ?? null,
                'kelengkapan' => $validated['kelengkapan'] ?? null,
                'hasil_pemeriksaan' => $validated['hasil_pemeriksaan'],
                'diagnosis' => $validated['diagnosis'],
                'rujukan_foto' => $validated['rujukan_foto'] ?? null,
                'id_teknisi' => $validUser,
                'waktu_pemeriksaan' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('servis')->where('id_servis', $idServis)->update([
                'diagnosis' => $validated['diagnosis'],
                'status_servis' => $servis->status_servis === 'Menunggu' ? 'Dikerjakan' : $servis->status_servis,
                'updated_at' => now(),
            ]);
        });

        return redirect()->back()->with('success', 'Pemeriksaan servis berhasil dicatat.');
    }

    public function storeRekomendasi(Request $request, $idPemeriksaan)
    {
        if (!DB::table('pemeriksaan_servis')->where('id_pemeriksaan', $idPemeriksaan)->exists()) {
            return redirect()->back()->with('error', 'Data pemeriksaan tidak ditemukan.');
        }

        $validated = $request->validate([
            'uraian_rekomendasi' => 'required|string',
            'pilihan_pelanggan' => 'nullable|in:menunggu,disetujui,ditolak',
            'catatan' => 'nullable|string',
        ]);

        $pilihan = $validated['pilihan_pelanggan'] ?? 'menunggu';

        DB::table('rekomendasi_perbaikan')->insert([
            'id_rekomendasi' => substr('REK-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
            'id_pemeriksaan' => $idPemeriksaan,
            'uraian_rekomendasi' => $validated['uraian_rekomendasi'],
            'pilihan_pelanggan' => $pilihan,
            'waktu_pilihan' => $pilihan !== 'menunggu' ? now() : null,
            'catatan' => $validated['catatan'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Rekomendasi perbaikan berhasil ditambahkan.');
    }

    public function updatePilihanRekomendasi(Request $request, $idRekomendasi)
    {
        $validated = $request->validate([
            'pilihan_pelanggan' => 'required|in:menunggu,disetujui,ditolak',
            'catatan' => 'nullable|string',
        ]);

        DB::table('rekomendasi_perbaikan')->where('id_rekomendasi', $idRekomendasi)->update([
            'pilihan_pelanggan' => $validated['pilihan_pelanggan'],
            'waktu_pilihan' => now(),
            'catatan' => $validated['catatan'] ?? null,
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Keputusan pelanggan pada rekomendasi berhasil diperbarui.');
    }

    public function storeEstimasi(Request $request, $idServis)
    {
        if (!DB::table('servis')->where('id_servis', $idServis)->exists()) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'draf' => 'sometimes|boolean',
            'estimasi_waktu' => 'nullable|string|max:80',
            'target' => 'nullable|date_format:Y-m-d',
            'jenis_pengerjaan' => 'nullable|in:Ditunggu,Ditinggal',
            'versi_acuan' => 'sometimes|integer|min:0',
            'items' => 'required|array|min:1',
            'items.*.id_rekomendasi' => 'nullable|string|exists:rekomendasi_perbaikan,id_rekomendasi',
            'items.*.id_barang' => 'required_if:items.*.jenis_biaya,sparepart|nullable|string|exists:barang,id_barang',
            'items.*.jenis_biaya' => 'required|in:jasa,sparepart,lainnya',
            'items.*.uraian' => 'required|string|max:255',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_satuan' => 'required|numeric|min:0',
        ]);

        if (!empty($validated['jenis_pengerjaan'])) {
            $waktu = implode(' · ', array_filter([$validated['estimasi_waktu'] ?? '', $validated['jenis_pengerjaan'], $validated['target'] ?? '']));
            if (mb_strlen($waktu) > 80) {
                return back()->withErrors(['estimasi' => 'Persingkat keterangan durasi pengerjaan.']);
            }
            $validated['estimasi_waktu'] = $waktu;
        }

        try {
            $versi = DB::transaction(function () use ($idServis, $validated) {
                DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
                $lastVersi = (int) DB::table('estimasi_servis')->where('id_servis', $idServis)->max('nomor_versi');
                if ((int) ($validated['versi_acuan'] ?? 0) !== $lastVersi) {
                    throw new Exception('Versi acuan sudah berubah. Muat ulang dan revisi estimasi terbaru.');
                }
                if (DB::table('tagihan_servis')->where('id_servis', $idServis)->exists()) {
                    throw new Exception('Estimasi tidak dapat diubah setelah tagihan diterbitkan.');
                }
                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                $nextVersi = $lastVersi + 1;

                // FR-SRV-03: Jika estimasi berubah/direvisi ke versi baru, versi lama menjadi direvisi sehingga wajib persetujuan ulang
                if ($lastVersi > 0) {
                    DB::table('estimasi_servis')
                        ->where('id_servis', $idServis)
                        ->whereIn('status_estimasi', ['draf', 'diajukan', 'disetujui'])
                        ->update([
                            'status_estimasi' => 'direvisi',
                            'updated_at' => now(),
                        ]);
                }

                $totalEstimasi = 0;
                foreach ($validated['items'] as $item) {
                    if (!empty($item['id_rekomendasi'])) {
                        $rekServisId = DB::table('rekomendasi_perbaikan as rp')
                            ->join('pemeriksaan_servis as ps', 'ps.id_pemeriksaan', '=', 'rp.id_pemeriksaan')
                            ->where('rp.id_rekomendasi', $item['id_rekomendasi'])
                            ->value('ps.id_servis');
                        if ($rekServisId !== $idServis) {
                            throw new Exception('Rekomendasi perbaikan yang dirujuk tidak berasal dari servis yang sama.');
                        }
                    }
                    $totalEstimasi += ((int) $item['jumlah'] * (float) $item['harga_satuan']);
                }

                $idEstimasi = substr('EST-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);

                DB::table('estimasi_servis')->insert([
                    'id_estimasi' => $idEstimasi,
                    'id_servis' => $idServis,
                    'nomor_versi' => $nextVersi,
                    'estimasi_waktu' => $validated['estimasi_waktu'] ?? null,
                    'total_estimasi' => $totalEstimasi,
                    'status_estimasi' => !empty($validated['draf']) ? 'draf' : 'diajukan',
                    'keputusan_pelanggan' => 'menunggu',
                    'id_teknisi' => $validUser,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                foreach ($validated['items'] as $idx => $item) {
                    $qty = (int) $item['jumlah'];
                    $harga = (float) $item['harga_satuan'];
                    DB::table('detail_estimasi_servis')->insert([
                        'id_detail_estimasi' => substr($idEstimasi . '-D' . ($idx + 1), 0, 30),
                        'id_estimasi' => $idEstimasi,
                        'id_rekomendasi' => !empty($item['id_rekomendasi']) ? $item['id_rekomendasi'] : null,
                        'id_barang' => !empty($item['id_barang']) ? $item['id_barang'] : null,
                        'jenis_biaya' => $item['jenis_biaya'],
                        'uraian' => $item['uraian'],
                        'jumlah' => $qty,
                        'harga_satuan' => $harga,
                        'subtotal' => $qty * $harga,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                return $nextVersi;
            });

        if (!empty($validated['draf'])) {
            return back()->with('success', 'Draf estimasi tersimpan.');
        }
            return redirect()->back()->with('success', "Estimasi servis versi {$versi} berhasil dibuat dan menunggu persetujuan pelanggan.");
        } catch (Exception $e) {
            return back()->withErrors(['estimasi' => $e instanceof \Illuminate\Database\QueryException
                ? 'Estimasi gagal disimpan. Muat ulang dan periksa data.' : $e->getMessage()]);
        }
    }

    public function keputusanEstimasi(Request $request, $idEstimasi)
    {
        $estimasi = DB::table('estimasi_servis')->where('id_estimasi', $idEstimasi)->first();
        if (!$estimasi) {
            return redirect()->back()->with('error', 'Estimasi tidak ditemukan.');
        }

        $validated = $request->validate([
            'keputusan_pelanggan' => 'required|in:setuju,tolak,revisi',
        ]);

        $statusEst = match ($validated['keputusan_pelanggan']) {
            'setuju' => 'disetujui',
            'tolak' => 'ditolak',
            'revisi' => 'direvisi',
        };

        DB::transaction(function () use ($idEstimasi, $estimasi, $validated, $statusEst) {
            DB::table('servis')->where('id_servis', $estimasi->id_servis)->lockForUpdate()->firstOrFail();
            $latest = DB::table('estimasi_servis')->where('id_servis', $estimasi->id_servis)
                ->orderByDesc('nomor_versi')->lockForUpdate()->first();
            if (!$latest || $latest->id_estimasi !== $idEstimasi || $latest->status_estimasi !== 'diajukan'
                || $latest->keputusan_pelanggan !== 'menunggu'
                || DB::table('tagihan_servis')->where('id_servis', $estimasi->id_servis)->exists()) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'estimasi' => 'Hanya estimasi terbaru yang masih menunggu dapat diputuskan.',
                ]);
            }
            DB::table('estimasi_servis')->where('id_estimasi', $idEstimasi)->update([
                'keputusan_pelanggan' => $validated['keputusan_pelanggan'],
                'status_estimasi' => $statusEst,
                'waktu_keputusan' => now(),
                'updated_at' => now(),
            ]);

            if ($validated['keputusan_pelanggan'] === 'tolak') {
                DB::table('servis')->where('id_servis', $estimasi->id_servis)->update([
                    'status_servis' => 'Estimasi Ditolak',
                    'updated_at' => now(),
                ]);
            } elseif ($validated['keputusan_pelanggan'] === 'setuju') {
                $srv = DB::table('servis')->where('id_servis', $estimasi->id_servis)->first();
                if ($srv && in_array($srv->status_servis, ['Menunggu', 'Estimasi Ditolak', 'Proses'])) {
                    DB::table('servis')->where('id_servis', $estimasi->id_servis)->update([
                        'status_servis' => 'Dikerjakan',
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return redirect()->back()->with('success', "Keputusan pelanggan pada estimasi v{$estimasi->nomor_versi} disimpan ({$statusEst}).");
    }

    private function assertLatestEstimateApprovedIfPresent(string $idServis): ?object
    {
        $latest = DB::table('estimasi_servis')
            ->where('id_servis', $idServis)
            ->orderBy('nomor_versi', 'desc')
            ->first();

        if ($latest && $latest->status_estimasi !== 'disetujui') {
            throw \Illuminate\Validation\ValidationException::withMessages(['estimasi' => "Estimasi terbaru (v{$latest->nomor_versi}) belum disetujui pelanggan."]);
        }
        return $latest;
    }

    private function serviceReference(?string $reason): ?string
    {
        return preg_match('/\bSRV-[A-Z0-9-]+\b/i', $reason ?? '', $match) ? strtoupper($match[0]) : null;
    }

    public function storeKebutuhanSparepart(Request $request, $idServis)
    {
        $servis = DB::table('servis')->where('id_servis', $idServis)->first();
        if (!$servis) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'id_detail_estimasi' => 'nullable|string|exists:detail_estimasi_servis,id_detail_estimasi',
            'jumlah_dibutuhkan' => 'required|integer|min:1',
            'jumlah_disetujui' => 'nullable|integer|min:0',
            'id_transfer' => 'nullable|string|exists:transfer_barang,id_transfer',
            'id_baris_pengajuan' => 'nullable|string|exists:detail_pengajuan_kebutuhan,id_baris_pengajuan',
        ]);

        $request->validate(['ajukan' => 'sometimes|boolean']);
        $message = DB::transaction(function () use ($request, $servis, $idServis, $validated) {
            DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
            $estimate = $this->assertLatestEstimateApprovedIfPresent($idServis);
            $item = $validated['id_barang'];
            $qtyButuh = (int) $validated['jumlah_dibutuhkan'];
            $qtySetuju = (int) ($validated['jumlah_disetujui'] ?? $qtyButuh);
            $validUser = $request->user()->id_pengguna;
            $reject = static function (string $message): never {
                throw \Illuminate\Validation\ValidationException::withMessages(['sparepart' => $message]);
            };
            if ($qtySetuju > $qtyButuh) {
                $reject('Jumlah disetujui melebihi kebutuhan.');
            }
            if ($estimate || !empty($validated['id_detail_estimasi'])) {
                $detail = DB::table('detail_estimasi_servis')
                    ->where('id_estimasi', $estimate?->id_estimasi)->where('jenis_biaya', 'sparepart')
                    ->where('id_barang', $item)->where('id_detail_estimasi', $validated['id_detail_estimasi'] ?? null)->first();
                if (!$detail || $qtySetuju > $detail->jumlah) {
                    $reject('Barang dan jumlah harus sesuai estimasi terbaru yang disetujui.');
                }
                if (DB::table('kebutuhan_sparepart_servis')->where('id_detail_estimasi', $detail->id_detail_estimasi)->exists()) {
                    $reject('Kebutuhan untuk rincian estimasi ini sudah dicatat.');
                }
            }

            $stock = (int) DB::table('persediaan_lokasi as p')
                ->join('lokasi_penyimpanan as l', 'l.id_lokasi', 'p.id_lokasi')
                ->where('l.id_cabang', $servis->id_cabang)->where('l.is_active', 1)
                ->where('p.id_barang', $item)->sum('p.jumlah_stok');
            $number = $servis->nomor_servis ?: $idServis;
            $requests = DB::table('detail_pengajuan_kebutuhan as d')
                ->join('pengajuan_kebutuhan as p', 'p.id_pengajuan', 'd.id_pengajuan')
                ->where('p.id_cabang_pemohon', $servis->id_cabang)->where('d.id_barang', $item)
                ->whereIn('p.status', ['diajukan', 'dalam pemenuhan']);
            $existing = (clone $requests)->pluck('p.alasan')
                ->contains(fn ($reason) => $this->serviceReference($reason) === $number);
            $message = 'Kebutuhan sparepart servis berhasil dicatat.';
            if ($request->boolean('ajukan')) {
                if ($existing || !empty($validated['id_baris_pengajuan']) || !empty($validated['id_transfer'])) {
                    $reject('Sudah ada pengajuan atau transfer. Pilih rujukan yang ada.');
                }
                if ($qtySetuju <= $stock) {
                    $reject('Tidak ada kekurangan stok. Muat ulang untuk melihat saldo terbaru.');
                }
                [$ref, $validated['id_baris_pengajuan']] = PengajuanKebutuhanService::buat([
                    'id_barang' => $item,
                    'jumlah' => $qtySetuju - $stock,
                    'lokasi_pemohon' => DB::table('toko')->where('id_toko', $servis->id_cabang)->value('nama_toko'),
                    'id_cabang_pemohon' => $servis->id_cabang,
                    'alasan' => "Kebutuhan servis {$number}",
                ]);
                $request->attributes->set('pengajuan_servis', $ref);
                $message = "Kebutuhan dicatat dan pengajuan {$ref} dikirim ke gudang.";
            } elseif (!empty($validated['id_baris_pengajuan'])) {
                $link = $requests->where('d.id_baris_pengajuan', $validated['id_baris_pengajuan'])
                    ->lockForUpdate()->first(['p.alasan', 'p.id_transfer']);
                $ref = $this->serviceReference($link?->alasan);
                if (!$link || (($existing || $ref) && $ref !== $number)) {
                    $reject('Pilih pengajuan aktif untuk barang dan servis ini.');
                }
                if ($link->id_transfer) {
                    $validated['id_transfer'] = $link->id_transfer;
                }
            } elseif ($existing && $stock < $qtySetuju) {
                $reject('Hubungkan pengajuan yang sudah ada untuk servis ini.');
            }
            if (!empty($validated['id_transfer']) && !DB::table('transfer_barang')
                ->where('id_transfer', $validated['id_transfer'])->where('id_cabang_tujuan', $servis->id_cabang)
                ->where('id_barang', $item)->exists()) {
                $reject('Transfer harus sesuai cabang dan barang servis.');
            }

            DB::table('kebutuhan_sparepart_servis')->insert([
                'id_kebutuhan_sparepart' => substr('KSP-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                'id_servis' => $idServis,
                'id_barang' => $validated['id_barang'],
                'id_detail_estimasi' => !empty($validated['id_detail_estimasi']) ? $validated['id_detail_estimasi'] : null,
                'jumlah_dibutuhkan' => $qtyButuh,
                'jumlah_disetujui' => $qtySetuju,
                'status_pemenuhan' => $qtySetuju > 0 && $stock >= $qtySetuju ? 'tersedia' : 'menunggu',
                'id_transfer' => !empty($validated['id_transfer']) ? $validated['id_transfer'] : null,
                'id_baris_pengajuan' => !empty($validated['id_baris_pengajuan']) ? $validated['id_baris_pengajuan'] : null,
                'id_teknisi' => $validUser,
                'waktu_pencatatan' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return $message;
        });

        return back()->with('success', $message);
    }

    public function pakaiSparepart(Request $request, $idKebutuhan)
    {
        $validated = $request->validate([
            'id_lokasi_asal' => 'required|string|exists:lokasi_penyimpanan,id_lokasi',
            'jumlah_dipakai' => 'required|integer|min:1',
        ]);

        try {
            DB::transaction(function () use ($idKebutuhan, $validated) {
                $keb = DB::table('kebutuhan_sparepart_servis')
                    ->where('id_kebutuhan_sparepart', $idKebutuhan)
                    ->lockForUpdate()
                    ->first();

                if (!$keb) {
                    throw new Exception('Data kebutuhan sparepart tidak ditemukan.');
                }

                $this->assertLatestEstimateApprovedIfPresent($keb->id_servis);

                $servis = DB::table('servis')->where('id_servis', $keb->id_servis)->first();
                $lokasi = DB::table('lokasi_penyimpanan')->where('id_lokasi', $validated['id_lokasi_asal'])->first();

                if ($servis && $servis->id_cabang && $lokasi->id_cabang !== $servis->id_cabang) {
                    throw new Exception('Lokasi asal sparepart tidak berada pada cabang servis yang sama.');
                }

                $sudahDipakai = (int) DB::table('pemakaian_sparepart_servis')
                    ->where('id_kebutuhan_sparepart', $idKebutuhan)
                    ->sum('jumlah_dipakai');

                $batas = (int) ($keb->jumlah_disetujui ?? $keb->jumlah_dibutuhkan);
                $jumlahPakai = (int) $validated['jumlah_dipakai'];

                if ($sudahDipakai + $jumlahPakai > $batas) {
                    throw new Exception("Jumlah pemakaian kumulatif (" . ($sudahDipakai + $jumlahPakai) . ") melebihi batas kebutuhan disetujui ({$batas} unit).");
                }

                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;
                $idPemakaian = substr('USE-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);

                DB::table('pemakaian_sparepart_servis')->insert([
                    'id_pemakaian' => $idPemakaian,
                    'id_kebutuhan_sparepart' => $idKebutuhan,
                    'id_lokasi_asal' => $lokasi->id_lokasi,
                    'jumlah_dipakai' => $jumlahPakai,
                    'id_teknisi' => $validUser,
                    'waktu_konfirmasi' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                InventoryService::adjustStock(
                    idBarang: $keb->id_barang,
                    idToko: $lokasi->id_cabang,
                    qtyDelta: -$jumlahPakai,
                    jenisMutasi: 'Pemakaian Sparepart',
                    rujukanTransaksi: $keb->id_servis,
                    keterangan: "Pemakaian sparepart servis {$keb->id_servis} ({$idPemakaian})",
                    idPengguna: $validUser,
                    allowNegative: false,
                    idLokasiPenyimpanan: $lokasi->id_lokasi,
                    idLokasiAsal: $lokasi->id_lokasi,
                    idPemakaianSparepart: $idPemakaian,
                    kunciIdempotensi: "SRV-USE-{$idPemakaian}"
                );

                $totalBaru = $sudahDipakai + $jumlahPakai;
                $statusBaru = $totalBaru >= $batas ? 'terpenuhi' : 'terpenuhi_sebagian';
                DB::table('kebutuhan_sparepart_servis')->where('id_kebutuhan_sparepart', $idKebutuhan)->update([
                    'status_pemenuhan' => $statusBaru,
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', 'Pemakaian sparepart dikonfirmasi dan stok berhasil dipotong.');
        } catch (Exception $e) {
            return back()->withErrors(['sparepart' => $e instanceof \Illuminate\Database\QueryException
                ? 'Pemakaian gagal disimpan. Periksa ulang saldo.' : $e->getMessage()]);
        }
    }

    public function storeTindakan(Request $request, $idServis)
    {
        if (!DB::table('servis')->where('id_servis', $idServis)->exists()) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'id_rekomendasi' => 'nullable|string|exists:rekomendasi_perbaikan,id_rekomendasi',
            'jenis_tindakan' => 'required|string|max:60',
            'uraian_tindakan' => 'required|string',
            'kendala' => 'nullable|string',
            'hasil_tindakan' => 'nullable|string',
        ]);

        try {
            if (!empty($validated['id_rekomendasi'])) {
                $rekServisId = DB::table('rekomendasi_perbaikan as rp')
                    ->join('pemeriksaan_servis as ps', 'ps.id_pemeriksaan', '=', 'rp.id_pemeriksaan')
                    ->where('rp.id_rekomendasi', $validated['id_rekomendasi'])
                    ->value('ps.id_servis');
                if ($rekServisId !== $idServis) {
                    throw new Exception('Rekomendasi perbaikan tidak berasal dari servis yang sama.');
                }
            }

            $this->assertLatestEstimateApprovedIfPresent($idServis);

            $user = Auth::user();
            $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

            DB::transaction(function () use ($idServis, $validated, $validUser) {
                DB::table('tindakan_perbaikan')->insert([
                    'id_tindakan' => substr('TND-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                    'id_servis' => $idServis,
                    'id_rekomendasi' => !empty($validated['id_rekomendasi']) ? $validated['id_rekomendasi'] : null,
                    'jenis_tindakan' => $validated['jenis_tindakan'],
                    'uraian_tindakan' => $validated['uraian_tindakan'],
                    'kendala' => $validated['kendala'] ?? null,
                    'hasil_tindakan' => $validated['hasil_tindakan'] ?? null,
                    'id_teknisi' => $validUser,
                    'waktu_pencatatan' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::table('servis')->where('id_servis', $idServis)->update([
                    'tindakan' => $validated['uraian_tindakan'],
                    'status_servis' => 'Dikerjakan',
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', 'Tindakan perbaikan berhasil dicatat.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function storePemeriksaanAkhir(Request $request, $idServis)
    {
        if (!DB::table('servis')->where('id_servis', $idServis)->exists()) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'hasil_pengujian' => 'required|string',
            'status_kelulusan' => 'required|in:lulus,tidak_lulus,belum_lulus,gagal_diperbaiki',
            'catatan' => 'nullable|string',
        ]);

        $kelulusan = $validated['status_kelulusan'] === 'belum_lulus' ? 'tidak_lulus' : $validated['status_kelulusan'];
        $user = Auth::user();
        $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

        DB::transaction(function () use ($idServis, $validated, $kelulusan, $validUser) {
            // DATETIME hanya menyimpan detik. Urutkan QC satu servis dalam detik yang sama.
            DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
            $time = now()->startOfSecond();
            $sequence = DB::table('pemeriksaan_akhir_servis')->where('id_servis', $idServis)
                ->where('waktu_pemeriksaan', $time)->count();
            DB::table('pemeriksaan_akhir_servis')->insert([
                'id_pemeriksaan_akhir' => sprintf('QC-%s-%04d%s', $time->format('YmdHis'), $sequence, strtoupper(Str::random(8))),
                'id_servis' => $idServis,
                'hasil_pengujian' => $validated['hasil_pengujian'],
                'status_kelulusan' => $kelulusan,
                'catatan' => $validated['catatan'] ?? null,
                'id_teknisi' => $validUser,
                'waktu_pemeriksaan' => $time,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            if ($kelulusan === 'lulus') {
                $tagihan = DB::table('tagihan_servis')->where('id_servis', $idServis)->first();
                $sudahSiap = $tagihan && in_array($tagihan->status_tagihan, ['lunas', 'tidak_ada_tagihan']);
                DB::table('servis')->where('id_servis', $idServis)->update([
                    'status_servis' => $sudahSiap ? 'Siap Diserahkan' : 'Selesai Dikerjakan',
                    'updated_at' => now(),
                ]);
            } elseif ($kelulusan === 'gagal_diperbaiki') {
                DB::table('servis')->where('id_servis', $idServis)->update([
                    'status_servis' => 'Gagal Diperbaiki',
                    'updated_at' => now(),
                ]);
            } else {
                // FR-SRV-05: Jika Belum Lulus, pekerjaan kembali ke Dikerjakan
                DB::table('servis')->where('id_servis', $idServis)->update([
                    'status_servis' => 'Dikerjakan',
                    'updated_at' => now(),
                ]);
            }
        });

        return redirect()->back()->with('success', 'Hasil pemeriksaan akhir berhasil disimpan.');
    }

    public function storeVerifikasiBiaya(Request $request, $idServis)
    {
        if (!DB::table('servis')->where('id_servis', $idServis)->exists()) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'id_estimasi' => 'nullable|string|exists:estimasi_servis,id_estimasi',
            'jenis_peristiwa' => 'required|in:kirim_nota,koreksi,kirim_ulang,konfirmasi_biaya',
            'catatan_koreksi' => 'required_if:jenis_peristiwa,koreksi|nullable|string',
            'biaya_akhir' => 'nullable|numeric|min:0',
        ]);

        $kasir = $request->user()->role === 'penjualan';
        abort_if($kasir && $validated['jenis_peristiwa'] !== 'koreksi', 403);
        try {
            if (!empty($validated['id_estimasi'])) {
                $est = DB::table('estimasi_servis')->where('id_estimasi', $validated['id_estimasi'])
                    ->where('nomor_versi', DB::table('estimasi_servis')->where('id_servis', $idServis)->max('nomor_versi'))->first();
                if (!$est || $est->id_servis !== $idServis) {
                    throw new Exception('Estimasi yang dirujuk tidak berasal dari servis yang sama.');
                }
            }

            $user = Auth::user();
            $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

            DB::transaction(function () use ($validated, $idServis, $validUser) {
                if ($validated['jenis_peristiwa'] === 'koreksi') {
                    $invoice = DB::table('tagihan_servis')->where('id_servis', $idServis)->lockForUpdate()->first();
                    if (!$invoice || $invoice->status_tagihan !== 'belum_dibayar') {
                        throw new Exception('Hanya tagihan yang belum dibayar dapat dikembalikan.');
                    }
                    DB::table('tagihan_servis')->where('id_servis', $idServis)->update(['status_tagihan' => 'koreksi', 'updated_at' => now()]);
                    $validated['biaya_akhir'] = $invoice->total_tagihan;
                    $validated['id_estimasi'] = $invoice->id_estimasi_disetujui;
                }
                DB::table('riwayat_verifikasi_biaya_servis')->insert([
                    'id_verifikasi' => substr('VER-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                    'id_servis' => $idServis,
                    'id_estimasi' => !empty($validated['id_estimasi']) ? $validated['id_estimasi'] : null,
                    'jenis_peristiwa' => $validated['jenis_peristiwa'],
                    'catatan_koreksi' => $validated['catatan_koreksi'] ?? null,
                    'biaya_akhir' => $validated['biaya_akhir'] ?? null,
                    'id_petugas' => $validUser,
                    'waktu_peristiwa' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', 'Peristiwa verifikasi biaya servis berhasil dicatat.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function buatTagihan(Request $request, $idServis)
    {
        $servis = DB::table('servis')->where('id_servis', $idServis)->first();
        if (!$servis) {
            return redirect()->back()->with('error', 'Data servis tidak ditemukan.');
        }

        $validated = $request->validate([
            'id_estimasi_disetujui' => 'nullable|string|exists:estimasi_servis,id_estimasi',
            'biaya_jasa' => 'required|numeric|min:0',
            'biaya_sparepart' => 'required|numeric|min:0',
            'tidak_ada_tagihan' => 'nullable|boolean',
        ]);

        try {
            DB::transaction(function () use ($idServis, $servis, $validated) {
                DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
                if (DB::table('tagihan_servis')->where('id_servis', $idServis)->exists()) {
                    throw new Exception('Tagihan final untuk servis ini sudah diterbitkan (maksimal 1 tagihan final per servis).');
                }

                $est = $this->assertLatestEstimateApprovedIfPresent($idServis);
                if (!empty($validated['id_estimasi_disetujui']) && $validated['id_estimasi_disetujui'] !== $est?->id_estimasi) {
                    throw new Exception('Tagihan harus merujuk estimasi terbaru yang disetujui.');
                }
                $validated['id_estimasi_disetujui'] = $est?->id_estimasi;

                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                $jasa = (float) $validated['biaya_jasa'];
                $sp = (float) $validated['biaya_sparepart'];
                $total = $jasa + $sp;
                if ($est && $total > (float) $est->total_estimasi) {
                    throw new Exception('Tagihan melebihi estimasi yang telah disetujui.');
                }
                $noTagihan = (bool) ($validated['tidak_ada_tagihan'] ?? false);
                $statusTagihan = ($noTagihan || $total == 0.0) ? 'tidak_ada_tagihan' : 'belum_dibayar';

                DB::table('tagihan_servis')->insert([
                    'id_tagihan_servis' => substr('INV-SRV-' . date('YmdHis') . '-' . strtoupper(Str::random(2)), 0, 30),
                    'id_servis' => $idServis,
                    'id_estimasi_disetujui' => !empty($validated['id_estimasi_disetujui']) ? $validated['id_estimasi_disetujui'] : null,
                    'biaya_jasa' => $jasa,
                    'biaya_sparepart' => $sp,
                    'total_tagihan' => $total,
                    'status_tagihan' => $statusTagihan,
                    'id_petugas_konfirmasi' => $validUser,
                    'waktu_konfirmasi_biaya' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $nextStatus = $servis->status_servis;
                if ($statusTagihan === 'tidak_ada_tagihan' && in_array($servis->status_servis, ['Selesai Dikerjakan', 'Selesai'])) {
                    $nextStatus = 'Siap Diserahkan';
                }

                DB::table('servis')->where('id_servis', $idServis)->update([
                    'biaya_jasa' => $jasa,
                    'status_servis' => $nextStatus,
                    'updated_at' => now(),
                ]);

                DB::table('riwayat_verifikasi_biaya_servis')->insert([
                    'id_verifikasi' => substr('VER-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                    'id_servis' => $idServis,
                    'id_estimasi' => !empty($validated['id_estimasi_disetujui']) ? $validated['id_estimasi_disetujui'] : null,
                    'jenis_peristiwa' => 'konfirmasi_biaya',
                    'catatan_koreksi' => 'Tagihan final dikonfirmasi',
                    'biaya_akhir' => $total,
                    'id_petugas' => $validUser,
                    'waktu_peristiwa' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', 'Tagihan servis final berhasil diterbitkan.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function bayarTagihan(Request $request, $idTagihan)
    {
        $validated = $request->validate([
            'metode_pembayaran' => 'required|string|max:30',
            'jumlah_diterima' => 'required|numeric|min:0',
            'rujukan_bukti' => 'nullable|string|max:255',
        ]);

        try {
            DB::transaction(function () use ($idTagihan, $validated) {
                $tagihan = DB::table('tagihan_servis')
                    ->where('id_tagihan_servis', $idTagihan)
                    ->lockForUpdate()
                    ->first();

                if (!$tagihan) {
                    throw new Exception('Data tagihan servis tidak ditemukan.');
                }

                if ($tagihan->status_tagihan === 'koreksi') {
                    throw new Exception('Tunggu nota dikirim ulang oleh teknisi.');
                }
                if ($tagihan->status_tagihan === 'lunas' || DB::table('pembayaran_servis')->where('id_tagihan_servis', $idTagihan)->exists()) {
                    throw new Exception('Tagihan servis ini sudah dibayar lunas.');
                }

                $nominal = (float) $tagihan->total_tagihan;
                $diterima = (float) $validated['jumlah_diterima'];

                if ($diterima < $nominal) {
                    throw new Exception('Jumlah diterima kurang dari total tagihan (Rp ' . number_format($nominal, 0, ',', '.') . ').');
                }

                $kembalian = $diterima - $nominal;
                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;
                $nomorBukti = 'BKT-SRV-' . date('YmdHis') . '-' . strtoupper(Str::random(3));

                DB::table('pembayaran_servis')->insert([
                    'id_pembayaran_servis' => substr('PAY-SRV-' . date('YmdHis') . '-' . strtoupper(Str::random(2)), 0, 30),
                    'id_tagihan_servis' => $idTagihan,
                    'nomor_bukti' => substr($nomorBukti, 0, 40),
                    'metode_pembayaran' => $validated['metode_pembayaran'],
                    'nominal_pembayaran' => $nominal,
                    'jumlah_diterima' => $diterima,
                    'kembalian' => $kembalian,
                    'status_pembayaran' => 'lunas',
                    'id_kasir' => $validUser,
                    'waktu_bayar' => now(),
                    'rujukan_bukti' => $validated['rujukan_bukti'] ?? null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::table('tagihan_servis')->where('id_tagihan_servis', $idTagihan)->update([
                    'status_tagihan' => 'lunas',
                    'updated_at' => now(),
                ]);

                // Sinkronkan status servis menjadi Siap Diserahkan jika pekerjaan sudah selesai dikerjakan
                $srv = DB::table('servis')->where('id_servis', $tagihan->id_servis)->first();
                if ($srv && in_array($srv->status_servis, ['Selesai Dikerjakan', 'Selesai'])) {
                    DB::table('servis')->where('id_servis', $tagihan->id_servis)->update([
                        'status_servis' => 'Siap Diserahkan',
                        'updated_at' => now(),
                    ]);
                }
            });

            return redirect()->back()->with('success', 'Pembayaran servis berhasil dicatat, status Lunas dikirim ke Modul Servis.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function serahkanUnit(Request $request, $idServis)
    {
        $validated = $request->validate([
            'nama_penerima' => 'required|string|max:100',
            'waktu_penyerahan' => 'nullable|date',
            'kelengkapan_dikembalikan' => 'nullable|string',
            'catatan_penyerahan' => 'nullable|string',
            'cakupan_garansi' => 'nullable|string|max:120',
            'durasi_garansi' => 'nullable|string|max:50',
            'durasi_hari' => 'nullable|integer|min:0',
            'ketentuan_garansi' => 'nullable|string',
        ]);

        try {
            DB::transaction(function () use ($idServis, $validated) {
                DB::table('servis')->where('id_servis', $idServis)->lockForUpdate()->firstOrFail();
                if (DB::table('penyerahan_unit')->where('id_servis', $idServis)->exists()) {
                    throw new Exception('Unit untuk servis ini sudah diserahkan sebelumnya.');
                }

                $tagihan = DB::table('tagihan_servis')->where('id_servis', $idServis)->first();
                if (!$tagihan) {
                    $latest = DB::table('estimasi_servis')->where('id_servis', $idServis)->orderByDesc('nomor_versi')->first();
                    if ($latest?->status_estimasi !== 'ditolak' || DB::table('tindakan_perbaikan')->where('id_servis', $idServis)->exists()
                        || DB::table('pemakaian_sparepart_servis as p')->join('kebutuhan_sparepart_servis as k', 'k.id_kebutuhan_sparepart', '=', 'p.id_kebutuhan_sparepart')->where('k.id_servis', $idServis)->exists()) {
                        throw new Exception('Tagihan atau penolakan estimasi sebelum pengerjaan diperlukan.');
                    }
                    $validated['durasi_hari'] = 0;
                    $validated['durasi_garansi'] = $validated['cakupan_garansi'] = $validated['ketentuan_garansi'] = null;
                }
                if ($tagihan && DB::table('pemeriksaan_akhir_servis')->where('id_servis', $idServis)
                    ->orderByDesc('waktu_pemeriksaan')->orderByDesc('id_pemeriksaan_akhir')->value('status_kelulusan') !== 'lulus') {
                    throw new Exception('Unit belum lulus pemeriksaan akhir.');
                }
                if ($tagihan && !in_array($tagihan->status_tagihan, ['lunas', 'tidak_ada_tagihan'])) {
                    throw new Exception('Penyerahan unit ditolak: tagihan servis belum berstatus lunas.');
                }

                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                $waktuSerah = !empty($validated['waktu_penyerahan'])
                    ? Carbon::parse($validated['waktu_penyerahan'])
                    : Carbon::now();

                $tglAkhirGaransi = null;
                if (!empty($validated['durasi_hari']) && (int) $validated['durasi_hari'] > 0) {
                    $tglAkhirGaransi = $waktuSerah->copy()->addDays((int) $validated['durasi_hari'] - 1)->format('Y-m-d');
                }

                DB::table('penyerahan_unit')->insert([
                    'id_penyerahan' => substr('HND-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                    'id_servis' => $idServis,
                    'id_petugas' => $validUser,
                    'nama_penerima' => $validated['nama_penerima'],
                    'waktu_penyerahan' => $waktuSerah->format('Y-m-d H:i:s'),
                    'kelengkapan_dikembalikan' => $validated['kelengkapan_dikembalikan'] ?? null,
                    'catatan_penyerahan' => $validated['catatan_penyerahan'] ?? null,
                    'cakupan_garansi' => $validated['cakupan_garansi'] ?? null,
                    'durasi_garansi' => $validated['durasi_garansi'] ?? null,
                    'tanggal_akhir_garansi' => $tglAkhirGaransi,
                    'ketentuan_garansi' => $validated['ketentuan_garansi'] ?? null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::table('servis')->where('id_servis', $idServis)->update([
                    'status_servis' => 'Diserahkan',
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', 'Serah terima unit berhasil dicatat dan status berubah menjadi Diserahkan.');
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
