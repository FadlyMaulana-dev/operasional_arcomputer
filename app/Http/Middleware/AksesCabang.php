<?php

namespace App\Http\Middleware;

use App\Models\SuratJalan;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AksesCabang
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        if ($user->role === 'pemilik') {
            return $next($request);
        }

        if ($user->role === 'admin') {
            abort_unless($request->routeIs(
                'dashboard', 'notifikasi.*', 'barang.*', 'kategori.*', 'supplier.*', 'lokasi.*',
                'pelanggan.*', 'pengguna.*', 'laporan.*', 'mutasistok.*', 'servis.*', 'penjualan.*',
                'stok.index', 'stok.antarcabang', 'stok.minimum', 'stok.distribusi', 'stok.opname.simpan',
                'stok.transfer.request', 'stok.transfer.kirim', 'stok.transfer.terima',
                'pengadaan.index', 'pengadaan.pengajuan.store', 'pengadaan.pengajuan.revisi',
                'pengadaan.riwayat', 'pengadaan.po.store', 'pengadaan.po.terbit', 'pengadaan.po.bukti', 'pengadaan.penerimaan.store',
                'pembelian.index', 'pembelian.store', 'surat-jalan.supplier', 'surat-jalan.unduh',
                'surat-jalan.sampah', 'surat-jalan.pulihkan'
            ), 403);

            return $next($request);
        }

        $id = $user->id_cabang;
        $toko = DB::table('toko')->where('id_toko', $id)->where('is_active', 1)->first();
        abort_unless($toko && $id, 403, 'Hubungi Pemilik untuk menetapkan cabang aktif.');

        $name = $request->route()->getName();
        $shared = ['dashboard', 'notifikasi.*', 'stok.index', 'stok.antarcabang', 'pengadaan.index', 'pembelian.index', 'pengadaan.pengajuan.store', 'pengadaan.pengajuan.revisi', 'pengadaan.riwayat'];
        $allowed = match ($user->role) {
            'gudang' => ['barang.*', 'kategori.*', 'supplier.*', 'lokasi.index', 'lokasi.penyimpanan.*',
                'stok.distribusi', 'stok.transfer.request', 'stok.transfer.kirim', 'stok.transfer.terima',
                'stok.opname.simpan', 'mutasistok.*', 'pengadaan.po.store', 'pengadaan.po.terbit', 'pengadaan.po.bukti', 'pembelian.store', 'pengadaan.penerimaan.store',
                'surat-jalan.supplier', 'surat-jalan.unduh', 'surat-jalan.sampah', 'surat-jalan.pulihkan',
            ],
            'penjualan' => ['penjualan.*', 'pelanggan.*', 'servis.nota', 'servis.verifikasi.store', 'servis.tagihan.store', 'servis.tagihan.bayar'],
            'service', 'servise' => ['servis.*', 'pelanggan.*'],
            default => abort(403),
        };
        abort_unless($request->routeIs(...array_merge($shared, $allowed)), 403);
        if ($name === 'servis.tagihan.bayar') {
            abort_unless($user->role === 'penjualan', 403);
        }

        $field = match ($name) {
            'pengadaan.pengajuan.store' => 'id_cabang_pemohon',
            'pengadaan.po.store', 'pembelian.store' => 'id_cabang_penerima',
            'mutasistok.store' => 'id_toko',
            'servis.store', 'penjualan.store', 'stok.minimum', 'lokasi.penyimpanan.store', 'lokasi.penyimpanan.update' => 'id_cabang',
            default => null,
        };
        if ($field) {
            abort_if($request->filled($field) && $request->input($field) !== $id, 403);
            $request->merge([$field => $id]);
        }
        if ($name === 'stok.opname.simpan') {
            $request->merge(['lokasi' => $toko->nama_toko]);
        }
        if ($name === 'pengadaan.pengajuan.store') {
            $request->merge(['lokasi_pemohon' => $toko->nama_toko]);
        }

        $racks = match ($name) {
            'stok.distribusi' => [$request->input('asal'), $request->input('tujuan')],
            'stok.transfer.request' => [$request->input('id_lokasi_tujuan')],
            'stok.opname.simpan' => [$request->input('id_lokasi')],
            'mutasistok.store' => $request->filled('id_lokasi') ? [$request->input('id_lokasi')] : [],
            'lokasi.penyimpanan.update', 'lokasi.penyimpanan.toggle' => [$request->route('idLokasi')],
            default => [],
        };
        foreach ($racks as $rack) {
            abort_unless(is_string($rack) && DB::table('lokasi_penyimpanan')->where('id_lokasi', $rack)->where('id_cabang', $id)->exists(), 403);
        }
        if ($request->route('transfer')) {
            $column = $name === 'stok.transfer.kirim' ? 'id_cabang_asal' : 'id_cabang_tujuan';
            abort_unless(DB::table('transfer_barang')->where('id_transfer', $request->route('transfer'))->where($column, $id)->exists(), 403);
        }
        if ($name === 'pengadaan.penerimaan.store') {
            abort_unless(is_string($request->input('id_pembelian')) && DB::table('pembelian')
                ->where('id_pembelian', $request->input('id_pembelian'))->where('id_cabang_penerima', $id)->exists(), 403);
        }
        if ($name === 'surat-jalan.supplier') {
            abort_unless(DB::table('penerimaan_barang as pb')->join('pembelian as p', 'p.id_pembelian', 'pb.id_pembelian')
                ->where('pb.id_penerimaan', $request->route('penerimaan'))->where('p.id_cabang_penerima', $id)->exists(), 403);
        } elseif ($request->routeIs('surat-jalan.*')) {
            abort_unless(SuratJalan::withTrashed()->whereKey($request->route('id'))->exists(), 404);
        }
        if ($request->routeIs('servis.*') && $request->route()->parameters()) {
            $service = DB::table('servis as s')->where('s.id_cabang', $id);
            if ($request->route('servis')) {
                $service->where('s.id_servis', $request->route('servis'));
            } elseif ($request->route('rekomendasi')) {
                $service->join('pemeriksaan_servis as ps', 'ps.id_servis', 's.id_servis')
                    ->join('rekomendasi_perbaikan as r', 'r.id_pemeriksaan', 'ps.id_pemeriksaan')
                    ->where('r.id_rekomendasi', $request->route('rekomendasi'));
            } else {
                [$key, $table, $pk] = match (true) {
                    $request->route('pemeriksaan') !== null => ['pemeriksaan', 'pemeriksaan_servis', 'id_pemeriksaan'],
                    $request->route('estimasi') !== null => ['estimasi', 'estimasi_servis', 'id_estimasi'],
                    $request->route('kebutuhan') !== null => ['kebutuhan', 'kebutuhan_sparepart_servis', 'id_kebutuhan_sparepart'],
                    $request->route('tagihan') !== null => ['tagihan', 'tagihan_servis', 'id_tagihan_servis'],
                    default => abort(403),
                };
                $service->join($table.' as d', 'd.id_servis', 's.id_servis')->where('d.'.$pk, $request->route($key));
            }
            abort_unless($service->exists(), 403);
        }

        return $next($request);
    }
}
