<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class NotifikasiOperasional
{
    private const MODUL = [
        'barang' => 'Barang', 'kategori' => 'Kategori', 'supplier' => 'Supplier',
        'pelanggan' => 'Pelanggan', 'pengguna' => 'Pengguna', 'lokasi' => 'Lokasi',
        'stok' => 'Persediaan', 'mutasistok' => 'Mutasi Stok', 'mutasi_stok' => 'Mutasi Stok',
        'pengadaan' => 'Pengadaan', 'pembelian' => 'Pembelian', 'penjualan' => 'Penjualan',
        'servis' => 'Servis', 'surat-jalan' => 'Surat Jalan',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        if ($request->isMethodSafe() || ! $request->user()) {
            return $response;
        }
        $route = $request->route()->getName() ?? '';
        $module = self::MODUL[explode('.', $route)[0]] ?? null;
        if (! $module) {
            return $response;
        }
        if ($request->is('api/*')) {
            if (! $response->isSuccessful() || data_get(json_decode($response->getContent()), 'success') !== true) {
                return $response;
            }
            $message = $module.' '.match ($request->method()) {
                'DELETE' => 'dihapus.', 'PUT', 'PATCH' => 'diperbarui.', default => 'ditambahkan.',
            };
        } else {
            // Abaikan pesan dari kunjungan sebelumnya dan respons validasi yang gagal.
            if (! $response->isRedirect() || ! in_array('success', $request->session()->get('_flash.new', []), true)) {
                return $response;
            }
            $message = (string) $request->session()->get('success');
        }

        try {
            $message = $this->ringkasan($request, $route, $message);
            $data = [
                'modul' => $module,
                'pelaku' => $request->user()->username,
                'pesan' => $message,
                'created_at' => now(),
            ];
            $rows = $this->penerima($request, $route)->pluck('id_pengguna')
                ->map(fn ($id) => ['id_pengguna' => $id] + $data);
            if ($rows->isNotEmpty()) {
                DB::table('notifikasi_operasional')->insert($rows->all());
            }
        } catch (Throwable $error) {
            // Transaksi sumber sudah berhasil. Jangan minta pengguna mengulang transaksi.
            report($error);
        }

        return $response;
    }

    private function penerima(Request $request, string $route)
    {
        $users = DB::table('pengguna');
        $module = explode('.', $route)[0];
        if (in_array($module, ['barang', 'kategori'], true)) {
            return $users;
        }
        $branches = [$request->user()->id_cabang ?: $request->attributes->get('cabang_notifikasi')];
        if ($route === 'pengadaan.pengajuan.periksa') {
            $branches[] = $request->attributes->get('cabang_notifikasi');
        }
        $roles = match ($module) {
            'pengguna' => [],
            'supplier', 'lokasi', 'surat-jalan', 'pembelian' => ['gudang'],
            'penjualan' => ['penjualan', 'gudang'],
            'servis', 'pelanggan' => ['service', 'servise', 'penjualan'],
            default => ['gudang', 'penjualan', 'service', 'servise'],
        };
        if (str_starts_with($route, 'stok.transfer.')) {
            $transfer = DB::table('transfer_barang')->where('id_transfer', $request->route('transfer') ?? $request->attributes->get('transfer_baru'))->first();
            $branches = [$transfer?->id_cabang_asal, $transfer?->id_cabang_tujuan];
        }
        if ($module === 'supplier') {
            return $users->whereIn('role', ['pemilik', 'admin', 'gudang']);
        }
        $users->whereIn('role', ['pemilik', 'admin'])->orWhere(fn ($q) => $q->whereIn('role', $roles)->whereIn('id_cabang', array_filter($branches)));
        if ($request->attributes->get('pengajuan_servis')) {
            $users->orWhere(fn ($q) => $q->where('role', 'gudang')->whereIn('id_cabang', array_filter($branches)));
        }
        if (str_starts_with($route, 'pengadaan.pengajuan.') || $request->attributes->get('pengajuan_servis')) {
            $users->orWhere(fn ($q) => $q->where('role', 'gudang')->whereIn('id_cabang', DB::table('toko')->select('id_toko')->where('is_pusat', 1)));
        }

        return $users;
    }

    private function ringkasan(Request $request, string $route, string $message): string
    {
        // Jangan sebarkan identitas pelanggan, kredensial atau isi formulir.
        if ($route === 'pelanggan.store') {
            return 'Pelanggan baru ditambahkan.';
        }
        if (str_starts_with($route, 'pengguna.')) {
            return match ($route) {
                'pengguna.store' => 'Akun pengguna ditambahkan.',
                'pengguna.destroy' => 'Akun pengguna dihapus.',
                default => 'Akun pengguna diperbarui.',
            };
        }
        if (str_starts_with($route, 'stok.transfer.')) {
            $id = $request->route('transfer') ?? $request->attributes->get('transfer_baru');
            $transfer = DB::table('transfer_barang as t')->join('barang as b', 'b.id_barang', 't.id_barang')
                ->where('id_transfer', $id)->select('t.*', 'b.nama_barang', 'b.satuan')->first();
            if ($transfer) {
                $action = match ($route) {
                    'stok.transfer.request' => "Diminta {$transfer->jumlah_minta}",
                    'stok.transfer.keputusan' => "Keputusan {$transfer->status} untuk {$transfer->jumlah_minta}",
                    'stok.transfer.kirim' => 'Dikirim '.$request->integer('jumlah_kirim'),
                    'stok.transfer.terima' => "Diterima layak {$transfer->jumlah_terima_layak}",
                    default => 'Selisih diselesaikan, jumlah diterima '.$transfer->jumlah_terima_layak,
                };

                return "{$id} | {$transfer->lokasi_asal} ke {$transfer->lokasi_tujuan}. {$action} {$transfer->satuan} {$transfer->nama_barang}. Status {$transfer->status}.";
            }
        }
        if ($route === 'stok.distribusi') {
            $request->attributes->set('cabang_notifikasi', DB::table('lokasi_penyimpanan')->where('id_lokasi', $request->input('asal'))->value('id_cabang'));
            $row = DB::table('mutasi_stok as m')->join('barang as b', 'b.id_barang', 'm.id_barang')
                ->where('m.kunci_idempotensi', 'DIS-'.$request->input('key').'-IN')->first();
            if ($row) {
                return "Distribusi {$row->jumlah} {$row->satuan} {$row->nama_barang} dari {$row->lokasi_asal} ke {$row->lokasi_tujuan}.";
            }
        }
        if ($route === 'barang.store' || $route === 'barang.update') {
            $message .= ' '.$request->input('nama_barang');
        }
        $branch = match ($route) {
            'penjualan.store', 'servis.store', 'lokasi.penyimpanan.store', 'stok.minimum' => $request->input('id_cabang'),
            'pengadaan.pengajuan.store' => $request->input('id_cabang_pemohon'),
            'pengadaan.po.store', 'pembelian.store' => $request->input('id_cabang_penerima'),
            default => null,
        };
        if ($route === 'pengadaan.pengajuan.periksa') {
            $order = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $request->route('pengajuan'))->first();
            if ($order) {
                $branch = $order->id_cabang_pemohon;
                if ($order->id_transfer) {
                    $message .= " Transfer {$order->id_transfer} sebanyak {$order->jumlah_transfer} unit.";
                }
                if ($order->id_pembelian) {
                    $message .= " PO {$order->id_pembelian} sebanyak {$order->jumlah_pembelian} unit.";
                }
            }
        }
        if (str_starts_with($route, 'servis.') && $request->route('servis')) {
            $service = DB::table('servis')->where('id_servis', $request->route('servis'))->first();
            if ($service) {
                $branch = $service->id_cabang;
                $message = ($service->nomor_servis ?: $service->id_servis).' | '.$message;
            }
        }
        $place = is_string($branch) ? DB::table('toko')->where('id_toko', $branch)->value('nama_toko') : null;
        $rack = match ($route) {
            'stok.opname.simpan', 'mutasistok.store', 'mutasi_stok.store' => $request->input('id_lokasi'),
            'pengadaan.penerimaan.store' => $request->input('id_lokasi_penyimpanan'),
            'servis.kebutuhan.pakai' => $request->input('id_lokasi_asal'),
            default => null,
        };
        if ($route === 'stok.opname.konfirmasi') {
            $rack = DB::table('stock_opname')->where('id_opname', $request->route('opname'))->value('id_lokasi');
        }
        if ($rack) {
            $place = DB::table('lokasi_penyimpanan')->where('id_lokasi', $rack)->value('kode_lokasi') ?: $place;
        }

        if ($rack) {
            $branch = DB::table('lokasi_penyimpanan')->where('id_lokasi', $rack)->value('id_cabang');
        }
        if ($request->routeIs('pengadaan.po.approve', 'pembelian.approve', 'pengadaan.penerimaan.store')) {
            $branch = DB::table('pembelian')->where('id_pembelian', $request->route('po') ?? $request->route('pembelian') ?? $request->input('id_pembelian'))->value('id_cabang_penerima');
        }
        $request->attributes->set('cabang_notifikasi', $branch);

        return $place ? $place.' | '.$message : $message;
    }
}
