<?php

namespace App\Http\Controllers;

use App\Models\SuratJalan;
use App\Services\InventoryService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PengadaanController extends Controller
{
    public function index(Request $request)
    {
        $activeTab = $request->query('tab', 'pengajuan');
        $search = $request->query('search');
        $user = Auth::user();
        $userRole = $user->role ?? 'gudang';
        $canReview = $userRole === 'pemilik' || ($userRole === 'gudang' && DB::table('toko')->where('id_toko', $user->id_cabang)->value('is_pusat'));
        $canBuy = in_array($userRole, ['pemilik', 'gudang'], true);

        $gudangPusat = InventoryService::getGudangPusat();

        // 1. Data Pengajuan Kebutuhan Barang (+ detail baris pengajuan)
        $pengajuanQuery = DB::table('pengajuan_kebutuhan as pk')->when($canReview ? null : $user->id_cabang, fn ($q, $id) => $q->where('pk.id_cabang_pemohon', $id))
            ->join('barang as b', 'b.id_barang', '=', 'pk.id_barang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'pk.id_pengguna')
            ->leftJoin('toko as t', 't.id_toko', '=', 'pk.id_cabang_pemohon')
            ->select(
                'pk.*',
                'b.nama_barang',
                'b.merek',
                'b.satuan',
                'b.harga_beli',
                'b.stok_minimum',
                DB::raw($canReview ? 'b.total_stok' : 'NULL as total_stok'),
                'u.username as nama_pemohon',
                't.nama_toko as nama_cabang_pemohon'
            );

        if ($search) {
            $pengajuanQuery->where(function ($q) use ($search) {
                $q->where('pk.id_pengajuan', 'like', "%{$search}%")
                  ->orWhere('pk.nomor_pengajuan', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('pk.lokasi_pemohon', 'like', "%{$search}%");
            });
        }
        $rawPengajuan = $pengajuanQuery->orderBy('pk.created_at', 'desc')->get();

        $pengajuanIds = $rawPengajuan->pluck('id_pengajuan');
        $detailPengajuanMap = DB::table('detail_pengajuan_kebutuhan as dpk')
            ->join('barang as b', 'b.id_barang', '=', 'dpk.id_barang')
            ->whereIn('dpk.id_pengajuan', $pengajuanIds)
            ->select('dpk.*', 'b.nama_barang', 'b.satuan')
            ->get()
            ->groupBy('id_pengajuan');

        $daftarPengajuan = $rawPengajuan->map(function ($p) use ($gudangPusat, $detailPengajuanMap, $canReview) {
            $stokPusat = DB::table('stok_per_toko')
                ->where('id_barang', $p->id_barang)
                ->where('id_toko', $gudangPusat->id_toko)
                ->value('jumlah');

            $p->satu_cabang = $p->id_cabang_pemohon === $gudangPusat->id_toko;
            $p->stok_pusat_tersedia = $canReview ? (int) ($stokPusat ?? 0) : null;
            $p->nama_gudang_pusat = $gudangPusat->nama_toko;
            $p->details = $detailPengajuanMap[$p->id_pengajuan] ?? [];
            return $p;
        });

        // 2. Data PO (Pembelian) & Usulan Persetujuan
        $poQuery = DB::table('pembelian as p')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('p.id_cabang_penerima', $id))->when(!$canBuy, fn ($q) => $q->whereRaw('1=0'))
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'p.id_pengguna')
            ->leftJoin('toko as tc', 'tc.id_toko', '=', 'p.id_cabang_penerima')
            ->select(
                'p.id_pembelian',
                'p.nomor_pesanan',
                'p.tanggal_pembelian',
                'p.id_supplier',
                's.nama_supplier',
                's.no_hp as no_hp_supplier',
                'p.id_cabang_penerima',
                'tc.nama_toko as nama_cabang_penerima',
                'p.id_pengguna',
                'u.username as diajukan_oleh',
                'p.total_pembelian',
                'p.status',
                'p.catatan'
            );

        if ($search) {
            $poQuery->where(function ($q) use ($search) {
                $q->where('p.id_pembelian', 'like', "%{$search}%")
                  ->orWhere('p.nomor_pesanan', 'like', "%{$search}%")
                  ->orWhere('s.nama_supplier', 'like', "%{$search}%");
            });
        }

        $daftarPo = $poQuery->orderBy('p.tanggal_pembelian', 'desc')->orderBy('p.id_pembelian', 'desc')->get();
        $poIds = $daftarPo->pluck('id_pembelian');

        $poDetails = DB::table('detail_pembelian as dp')
            ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
            ->whereIn('dp.id_pembelian', $poIds)
            ->select('dp.*', 'b.nama_barang', 'b.satuan')
            ->get();

        $penerimaanAgg = DB::table('penerimaan_barang')
            ->whereIn('id_pembelian', $poIds)
            ->select(
                'id_pembelian',
                'id_barang',
                DB::raw('SUM(COALESCE(jumlah_layak, jumlah_diterima)) as total_diterima_layak'),
                DB::raw('SUM(COALESCE(jumlah_ditolak, 0)) as total_ditolak')
            )
            ->groupBy('id_pembelian', 'id_barang')
            ->get();

        $poWithItems = $daftarPo->map(function ($po) use ($poDetails, $penerimaanAgg) {
            $items = $poDetails->where('id_pembelian', $po->id_pembelian)->values();
            $itemsEnhanced = $items->map(function ($item) use ($po, $penerimaanAgg) {
                $rec = $penerimaanAgg->first(function ($r) use ($po, $item) {
                    return $r->id_pembelian === $po->id_pembelian && $r->id_barang === $item->id_barang;
                });
                $item->total_diterima_layak = $rec ? (int) $rec->total_diterima_layak : 0;
                $item->total_ditolak = $rec ? (int) $rec->total_ditolak : 0;
                $item->sisa_belum_diterima = max(0, $item->jumlah - $item->total_diterima_layak);
                return $item;
            });
            $po->items = $itemsEnhanced;
            $po->semua_diterima = $itemsEnhanced->isNotEmpty() && $itemsEnhanced->every(fn ($i) => $i->sisa_belum_diterima === 0);
            return $po;
        });

        // 3. Riwayat Penerimaan Barang Fisik
        $riwayatPenerimaan = DB::table('penerimaan_barang as pb')->when(!$canBuy, fn ($q) => $q->whereRaw('1=0'))
            ->when($user->id_cabang, fn ($q, $id) => $q->whereIn('pb.id_pembelian', DB::table('pembelian')->select('id_pembelian')->where('id_cabang_penerima', $id)))
            ->join('barang as b', 'b.id_barang', '=', 'pb.id_barang')
            ->leftJoin('pembelian as p', 'p.id_pembelian', '=', 'pb.id_pembelian')
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->select('pb.*', 'b.nama_barang', 'b.satuan', 's.nama_supplier', 'p.nomor_pesanan')
            ->when($activeTab === 'penerimaan' && $search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('pb.id_pembelian', 'like', "%{$search}%")
                        ->orWhere('p.nomor_pesanan', 'like', "%{$search}%")
                        ->orWhere('pb.id_penerimaan', 'like', "%{$search}%")
                        ->orWhere('s.nama_supplier', 'like', "%{$search}%");
                });
            })
            ->orderBy('pb.created_at', 'desc')
            ->limit(100)
            ->get();

        $suppliers = DB::table('supplier')->where('is_active', 1)->select('id_supplier', 'nama_supplier')->orderBy('nama_supplier')->get();
        $barangs = DB::table('barang')->where('is_active', 1)->select('id_barang', 'nama_barang', 'satuan', 'harga_beli', 'stok_minimum')->orderBy('nama_barang')->get();
        $lokasiList = DB::table('toko')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('id_toko', $id))->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko', 'asc')->get();
        $lokasiPenyimpananList = DB::table('lokasi_penyimpanan as lp')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->where('lp.is_active', 1)
            ->where('t.is_active', 1)
            ->where('lp.jenis_lokasi', 'like', 'Gudang%')
            ->select('lp.id_lokasi', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi', 't.nama_toko as nama_cabang')
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderByRaw("CASE WHEN lp.kode_lokasi LIKE '%-GDG' THEN 0 ELSE 1 END")
            ->orderBy('lp.created_at')
            ->get();

        return Inertia::render('pembelian/index', [
            'daftarPengajuan' => $daftarPengajuan,
            'daftarPo' => $poWithItems,
            'riwayatPenerimaan' => $riwayatPenerimaan,
            'suratSupplier' => SuratJalan::diizinkan() ? SuratJalan::withTrashed()
                ->whereIn('id_penerimaan', $riwayatPenerimaan->pluck('id_penerimaan'))
                ->get(['id', 'nomor', 'id_penerimaan', 'nama_file', 'deleted_at'])->keyBy('id_penerimaan') : [],
            'sampahSurat' => SuratJalan::diizinkan() ? SuratJalan::sampah(false) : [],
            'suppliers' => $suppliers,
            'barangs' => $barangs,
            'lokasiList' => $lokasiList,
            'lokasiPenyimpananList' => $lokasiPenyimpananList,
            'gudangPusat' => $gudangPusat,
            'canReview' => $canReview,
            'userRole' => $userRole,
            'filters' => [
                'tab' => $activeTab,
                'search' => $search,
            ],
        ]);
    }

    public function simpanPengajuan(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'jumlah' => 'required|integer|min:1',
            'lokasi_pemohon' => 'required|string|max:50',
            'id_cabang_pemohon' => 'nullable|string|exists:toko,id_toko',
            'alasan' => 'required|string|max:255',
            'status' => 'nullable|in:draf,diajukan',
        ]);

        $prefix = 'REQ-' . date('Ymd');
        $lastReq = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', 'like', $prefix . '-%')->orderBy('id_pengajuan', 'desc')->first();
        $num = $lastReq ? ((int) substr($lastReq->id_pengajuan, -3) + 1) : 1;
        $idPengajuan = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $initialStatus = $validated['status'] ?? 'diajukan';
        $idCabangPemohon = $validated['id_cabang_pemohon'] ?? InventoryService::resolveIdToko($validated['lokasi_pemohon']);
        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        DB::transaction(function () use ($idPengajuan, $validated, $initialStatus, $idCabangPemohon, $validUser) {
            DB::table('pengajuan_kebutuhan')->insert([
                'id_pengajuan' => $idPengajuan,
                'nomor_pengajuan' => $idPengajuan,
                'versi_pengajuan' => 1,
                'id_barang' => $validated['id_barang'],
                'jumlah' => $validated['jumlah'],
                'jumlah_transfer' => 0,
                'jumlah_pembelian' => 0,
                'lokasi_pemohon' => $validated['lokasi_pemohon'],
                'id_cabang_pemohon' => $idCabangPemohon,
                'alasan' => $validated['alasan'],
                'id_pengguna' => $validUser,
                'id_pengaju' => $validUser,
                'tanggal_pengajuan' => date('Y-m-d'),
                'waktu_pengajuan' => now(),
                'status' => $initialStatus,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('detail_pengajuan_kebutuhan')->insert([
                'id_baris_pengajuan' => substr('DPG-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                'id_pengajuan' => $idPengajuan,
                'id_barang' => $validated['id_barang'],
                'jumlah_diminta' => $validated['jumlah'],
                'alasan' => $validated['alasan'],
                'jumlah_disetujui' => 0,
                'jumlah_untuk_pembelian' => 0,
                'jumlah_untuk_transfer' => 0,
                'status_keputusan' => 'menunggu',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        $msg = $initialStatus === 'draf'
            ? "Pengajuan kebutuhan {$idPengajuan} disimpan sebagai draf."
            : "Pengajuan kebutuhan {$idPengajuan} berhasil diajukan untuk pemeriksaan gudang pusat.";

        return redirect()->back()->with('success', $msg);
    }

    public function periksaPengajuan(Request $request, $idPengajuan)
    {
        $user = Auth::user();
        if (!$user || !in_array($user->role, ['gudang', 'pemilik'], true)) {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Staf Gudang atau Pemilik yang berwenang memeriksa pengajuan kebutuhan.');
        }

        $pengajuan = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->first();
        if (!$pengajuan) {
            return redirect()->back()->with('error', 'Data pengajuan kebutuhan tidak ditemukan.');
        }

        if (in_array($pengajuan->status, ['dalam pemenuhan', 'selesai'])) {
            return redirect()->back()->with('error', 'Pengajuan ini sudah dalam proses pemenuhan atau telah selesai.');
        }

        $validated = $request->validate([
            'tindakan' => 'required|in:alokasi,tolak',
            'jumlah_transfer' => 'nullable|integer|min:0',
            'jumlah_pembelian' => 'nullable|integer|min:0',
            'id_supplier' => 'nullable|required_if:tindakan,alokasi|string|exists:supplier,id_supplier',
            'harga_satuan' => 'nullable|required_if:tindakan,alokasi|numeric|min:0',
            'catatan' => 'nullable|string|max:255',
        ]);

        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        $barisPengajuan = DB::table('detail_pengajuan_kebutuhan')
            ->where('id_pengajuan', $idPengajuan)
            ->first();

        if (!$barisPengajuan) {
            $barisId = substr('DPG-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);
            DB::table('detail_pengajuan_kebutuhan')->insert([
                'id_baris_pengajuan' => $barisId,
                'id_pengajuan' => $idPengajuan,
                'id_barang' => $pengajuan->id_barang,
                'jumlah_diminta' => $pengajuan->jumlah,
                'alasan' => $pengajuan->alasan,
                'status_keputusan' => 'menunggu',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $barisPengajuan = DB::table('detail_pengajuan_kebutuhan')->where('id_baris_pengajuan', $barisId)->first();
        }

        if ($validated['tindakan'] === 'tolak') {
            DB::transaction(function () use ($idPengajuan, $validated, $barisPengajuan, $validUser) {
                DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->update([
                    'status' => 'selesai',
                    'hasil_pemeriksaan' => 'Pengajuan ditolak saat pemeriksaan. Alasan: ' . ($validated['catatan'] ?? 'Kebutuhan ditolak.'),
                    'tindakan_arah' => 'tolak',
                    'updated_at' => now(),
                ]);

                DB::table('detail_pengajuan_kebutuhan')->where('id_baris_pengajuan', $barisPengajuan->id_baris_pengajuan)->update([
                    'status_keputusan' => 'ditolak',
                    'catatan_keputusan' => $validated['catatan'] ?? 'Kebutuhan ditolak.',
                    'id_pemutus' => $validUser,
                    'waktu_keputusan' => now(),
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', "Pengajuan kebutuhan {$idPengajuan} telah ditolak.");
        }

        $gudangPusat = InventoryService::getGudangPusat();
        $stokPusat = (int) (DB::table('stok_per_toko')
            ->where('id_barang', $pengajuan->id_barang)
            ->where('id_toko', $gudangPusat->id_toko)
            ->value('jumlah') ?? 0);

        $transferQty = (int) ($validated['jumlah_transfer'] ?? 0);
        $pembelianQty = (int) ($validated['jumlah_pembelian'] ?? 0);

        if ($transferQty + $pembelianQty < $pengajuan->jumlah) {
            return redirect()->back()->with('error', "Total alokasi transfer ({$transferQty}) dan pembelian ({$pembelianQty}) belum memenuhi total kebutuhan ({$pengajuan->jumlah} unit).");
        }

        if ($transferQty > 0 && ($pengajuan->id_cabang_pemohon ?: InventoryService::resolveIdToko($pengajuan->lokasi_pemohon)) === $gudangPusat->id_toko) {
            return back()->with('error', 'Gunakan distribusi internal untuk perpindahan dalam satu cabang.');
        }
        if ($transferQty > $stokPusat) {
            return redirect()->back()->with('error', "Jumlah transfer yang dialokasikan ({$transferQty}) melebihi stok tersedia di {$gudangPusat->nama_toko} ({$stokPusat} unit).");
        }

        DB::transaction(function () use ($pengajuan, $barisPengajuan, $gudangPusat, $transferQty, $pembelianQty, $validated, $validUser) {
            $idTransfer = null;
            $idPo = null;
            $keteranganHasil = [];

            $idCabangPemohon = $pengajuan->id_cabang_pemohon ?: InventoryService::resolveIdToko($pengajuan->lokasi_pemohon);
            $lokPusat = InventoryService::resolveDefaultLokasiPenyimpanan($gudangPusat->id_toko);
            $lokPemohon = InventoryService::resolveDefaultLokasiPenyimpanan($idCabangPemohon);

            if ($transferQty > 0) {
                $prefixTrf = 'TRF-' . date('Ymd');
                $lastTrf = DB::table('transfer_barang')->where('id_transfer', 'like', $prefixTrf . '-%')->orderBy('id_transfer', 'desc')->first();
                $numTrf = $lastTrf ? ((int) substr($lastTrf->id_transfer, -3) + 1) : 1;
                $idTransfer = $prefixTrf . '-' . str_pad($numTrf, 3, '0', STR_PAD_LEFT);

                DB::table('transfer_barang')->insert([
                    'id_transfer' => $idTransfer,
                    'nomor_transfer' => $idTransfer,
                    'id_barang' => $pengajuan->id_barang,
                    'id_baris_pengajuan' => $barisPengajuan->id_baris_pengajuan,
                    'id_cabang_asal' => $gudangPusat->id_toko,
                    'id_cabang_tujuan' => $idCabangPemohon,
                    'lokasi_asal' => $gudangPusat->nama_toko,
                    'id_lokasi_asal' => $lokPusat?->id_lokasi,
                    'lokasi_tujuan' => $pengajuan->lokasi_pemohon,
                    'id_lokasi_tujuan' => $lokPemohon?->id_lokasi,
                    'alasan' => $pengajuan->alasan,
                    'jumlah_minta' => $transferQty,
                    'jumlah_disetujui' => $transferQty,
                    'jumlah_kirim' => 0,
                    'jumlah_terima' => 0,
                    'selisih' => 0,
                    'status' => 'Diajukan',
                    'status_selisih' => 'tidak_ada',
                    'catatan' => "Dialokasikan dari pengajuan kebutuhan {$pengajuan->id_pengajuan}: " . ($validated['catatan'] ?? $pengajuan->alasan),
                    'id_pengguna' => $validUser,
                    'waktu_permintaan' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $keteranganHasil[] = "Transfer {$transferQty} unit dari {$gudangPusat->nama_toko} ({$idTransfer})";
            }

            if ($pembelianQty > 0) {
                $prefixPo = 'PO-' . date('Ymd');
                $lastPo = DB::table('pembelian')->where('id_pembelian', 'like', $prefixPo . '-%')->orderBy('id_pembelian', 'desc')->first();
                $numPo = $lastPo ? ((int) substr($lastPo->id_pembelian, -3) + 1) : 1;
                $idPo = $prefixPo . '-' . str_pad($numPo, 3, '0', STR_PAD_LEFT);

                $harga = (float) $validated['harga_satuan'];
                $total = $harga * $pembelianQty;

                DB::table('pembelian')->insert([
                    'id_pembelian' => $idPo,
                    'nomor_pesanan' => $idPo,
                    'id_supplier' => $validated['id_supplier'],
                    'id_cabang_penerima' => $gudangPusat->id_toko,
                    'id_pengguna' => $validUser,
                    'id_petugas' => $validUser,
                    'tanggal_pembelian' => date('Y-m-d'),
                    'total_pembelian' => $total,
                    'status' => 'menunggu_persetujuan',
                    'status_pesanan' => 'menunggu_persetujuan',
                    'catatan' => "[Pengajuan {$pengajuan->id_pengajuan} untuk {$pengajuan->lokasi_pemohon}] " . ($validated['catatan'] ?? $pengajuan->alasan),
                ]);

                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => substr($idPo . '-D01', 0, 25),
                    'id_pembelian' => $idPo,
                    'id_barang' => $pengajuan->id_barang,
                    'id_baris_pengajuan' => $barisPengajuan->id_baris_pengajuan,
                    'jumlah' => $pembelianQty,
                    'harga_beli' => $harga,
                    'subtotal' => $total,
                ]);

                $keteranganHasil[] = "Usulan Pembelian {$pembelianQty} unit ke supplier ({$idPo}) menunggu persetujuan Pemilik";
            }

            DB::table('detail_pengajuan_kebutuhan')->where('id_baris_pengajuan', $barisPengajuan->id_baris_pengajuan)->update([
                'jumlah_disetujui' => $transferQty + $pembelianQty,
                'jumlah_untuk_transfer' => $transferQty,
                'jumlah_untuk_pembelian' => $pembelianQty,
                'status_keputusan' => 'disetujui',
                'catatan_keputusan' => implode(' & ', $keteranganHasil),
                'id_pemutus' => $validUser,
                'waktu_keputusan' => now(),
                'updated_at' => now(),
            ]);

            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->update([
                'status' => 'dalam pemenuhan',
                'jumlah_transfer' => $transferQty,
                'jumlah_pembelian' => $pembelianQty,
                'id_transfer' => $idTransfer,
                'id_pembelian' => $idPo,
                'tindakan_arah' => ($transferQty > 0 && $pembelianQty > 0) ? 'kombinasi' : ($transferQty > 0 ? 'transfer' : 'pembelian'),
                'hasil_pemeriksaan' => implode(' & ', $keteranganHasil),
                'updated_at' => now(),
            ]);
        });

        return redirect()->back()->with('success', "Pemeriksaan pengajuan {$idPengajuan} berhasil diproses. Status beralih ke 'dalam pemenuhan'.");
    }

    public function approve(Request $request, $idPembelian)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang memberikan keputusan persetujuan pembelian.');
        }

        $validated = $request->validate([
            'status' => 'required|in:disetujui,ditolak',
            'catatan' => 'nullable|string|max:255',
        ]);

        $po = DB::table('pembelian')->where('id_pembelian', $idPembelian)->first();
        if (!$po) {
            return redirect()->back()->with('error', 'Data pembelian tidak ditemukan.');
        }

        if (in_array($po->status, ['diterima', 'diterima_sebagian'])) {
            return redirect()->back()->with('error', 'Pembelian yang sudah dalam proses penerimaan tidak dapat diubah status persetujuannya.');
        }

        DB::table('pembelian')->where('id_pembelian', $idPembelian)->update([
            'status' => $validated['status'],
            'status_pesanan' => $validated['status'],
            'catatan' => !empty($validated['catatan']) ? ($po->catatan ? $po->catatan . ' | [ACC Pemilik: ' . $validated['catatan'] . ']' : '[ACC Pemilik: ' . $validated['catatan'] . ']') : $po->catatan,
        ]);

        $label = $validated['status'] === 'disetujui' ? 'disetujui' : 'ditolak';
        return redirect()->back()->with('success', "Usulan Pembelian {$idPembelian} telah {$label} oleh Pemilik.");
    }

    public function buatPo(Request $request)
    {
        $validated = $request->validate([
            'id_supplier' => 'required|string|exists:supplier,id_supplier',
            'id_cabang_penerima' => 'nullable|string|exists:toko,id_toko',
            'tanggal_pembelian' => 'required|date',
            'catatan' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.id_barang' => 'required|string|exists:barang,id_barang',
            'items.*.id_baris_pengajuan' => 'nullable|string|exists:detail_pengajuan_kebutuhan,id_baris_pengajuan',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_beli' => 'required|numeric|min:0',
        ]);

        $user = Auth::user();
        $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;
        $gudangPusat = InventoryService::getGudangPusat();
        $idCabangPenerima = $validated['id_cabang_penerima'] ?? $gudangPusat->id_toko;

        $prefix = 'PO-' . date('Ymd');
        $lastPo = DB::table('pembelian')->where('id_pembelian', 'like', $prefix . '-%')->orderBy('id_pembelian', 'desc')->first();
        $num = $lastPo ? ((int) substr($lastPo->id_pembelian, -3) + 1) : 1;
        $idPo = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $totalPembelian = 0;
        foreach ($validated['items'] as $item) {
            $totalPembelian += ($item['jumlah'] * $item['harga_beli']);
        }

        $initialStatus = ($user && $user->role === 'pemilik') ? 'disetujui' : 'menunggu_persetujuan';

        DB::transaction(function () use ($idPo, $validated, $validUser, $idCabangPenerima, $totalPembelian, $initialStatus) {
            DB::table('pembelian')->insert([
                'id_pembelian' => $idPo,
                'nomor_pesanan' => $idPo,
                'id_supplier' => $validated['id_supplier'],
                'id_cabang_penerima' => $idCabangPenerima,
                'id_pengguna' => $validUser,
                'id_petugas' => $validUser,
                'tanggal_pembelian' => $validated['tanggal_pembelian'],
                'total_pembelian' => $totalPembelian,
                'status' => $initialStatus,
                'status_pesanan' => $initialStatus,
                'catatan' => $validated['catatan'] ?? null,
            ]);

            $index = 1;
            foreach ($validated['items'] as $item) {
                $detailId = substr($idPo . '-D' . str_pad($index++, 2, '0', STR_PAD_LEFT), 0, 25);
                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => $detailId,
                    'id_pembelian' => $idPo,
                    'id_barang' => $item['id_barang'],
                    'id_baris_pengajuan' => $item['id_baris_pengajuan'] ?? null,
                    'jumlah' => $item['jumlah'],
                    'harga_beli' => $item['harga_beli'],
                    'subtotal' => $item['jumlah'] * $item['harga_beli'],
                ]);
            }
        });

        $msg = $initialStatus === 'disetujui'
            ? "Pesanan Pembelian {$idPo} berhasil diterbitkan (Status: Disetujui Pemilik)."
            : "Usulan Pembelian {$idPo} berhasil diajukan dan menunggu keputusan persetujuan Pemilik.";

        return redirect()->back()->with('success', $msg);
    }

    public function simpanPenerimaan(Request $request)
    {
        $validated = $request->validate([
            'id_pembelian' => 'required|string|exists:pembelian,id_pembelian',
            'id_barang' => 'required|string|exists:barang,id_barang',
            'id_detail_pembelian' => 'nullable|string|exists:detail_pembelian,id_detail_pembelian',
            'jumlah_datang' => 'required|integer|min:1',
            'jumlah_layak' => 'required|integer|min:0',
            'jumlah_ditolak' => 'nullable|integer|min:0',
            'kondisi_barang' => 'required|string|max:50',
            'lokasi_penerimaan' => 'required|string|max:50',
            'id_lokasi_penyimpanan' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'catatan' => 'nullable|string|max:255',
        ]);

        $jumlahDatang = (int) $validated['jumlah_datang'];
        $jumlahLayak = (int) $validated['jumlah_layak'];
        $jumlahDitolak = (int) ($validated['jumlah_ditolak'] ?? 0);

        if ($jumlahLayak + $jumlahDitolak !== $jumlahDatang) {
            return redirect()->back()->with('error', "Total barang layak ({$jumlahLayak}) dan ditolak ({$jumlahDitolak}) harus sama dengan jumlah barang yang datang ({$jumlahDatang}).");
        }

        try {
            DB::transaction(function () use ($validated, $jumlahDatang, $jumlahLayak, $jumlahDitolak) {
                $po = DB::table('pembelian')
                    ->where('id_pembelian', $validated['id_pembelian'])
                    ->lockForUpdate()
                    ->first();

                if (!$po) {
                    throw new Exception('Data PO tidak ditemukan.');
                }

                if (!in_array($po->status, ['disetujui', 'diterima_sebagian'])) {
                    throw new Exception('Hanya PO dengan status Disetujui Pemilik yang dapat diproses penerimaan barangnya.');
                }

                $detailQuery = DB::table('detail_pembelian')->where('id_pembelian', $po->id_pembelian);
                if (!empty($validated['id_detail_pembelian'])) {
                    $detailQuery->where('id_detail_pembelian', $validated['id_detail_pembelian']);
                } else {
                    $detailQuery->where('id_barang', $validated['id_barang']);
                }
                $detailPo = $detailQuery->first();

                if (!$detailPo) {
                    throw new Exception('Barang tidak terdapat dalam rincian PO ini.');
                }

                $sudahDiterimaLayak = (int) DB::table('penerimaan_barang')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('id_barang', $detailPo->id_barang)
                    ->sum(DB::raw('COALESCE(jumlah_layak, jumlah_diterima)'));

                $sisaPesanan = $detailPo->jumlah - $sudahDiterimaLayak;

                if ($jumlahLayak > $sisaPesanan) {
                    throw new Exception("Jumlah layak ({$jumlahLayak}) melebihi sisa pesanan yang belum dipenuhi ({$sisaPesanan} unit).");
                }

                $idTokoPenerimaan = $po->id_cabang_penerima ?: InventoryService::resolveIdToko($validated['lokasi_penerimaan']);
                $gudang = InventoryService::resolveDefaultLokasiPenyimpanan($idTokoPenerimaan);
                if (!$gudang || !$gudang->is_active || !str_starts_with($gudang->jenis_lokasi, 'Gudang')
                    || (!empty($validated['id_lokasi_penyimpanan']) && $validated['id_lokasi_penyimpanan'] !== $gudang->id_lokasi)) {
                    throw new Exception('Penerimaan harus masuk ke gudang aktif cabang pada PO.');
                }
                $idLokasiPenyimpanan = $gudang->id_lokasi;
                $validated['lokasi_penerimaan'] = DB::table('toko')->where('id_toko', $idTokoPenerimaan)->value('nama_toko');

                $prefix = 'RCV-' . date('Ymd');
                $lastRcv = DB::table('penerimaan_barang')->where('id_penerimaan', 'like', $prefix . '-%')->orderBy('id_penerimaan', 'desc')->first();
                $num = $lastRcv ? ((int) substr($lastRcv->id_penerimaan, -3) + 1) : 1;
                $idPenerimaan = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                DB::table('penerimaan_barang')->insert([
                    'id_penerimaan' => $idPenerimaan,
                    'id_detail_pembelian' => $detailPo->id_detail_pembelian,
                    'id_pembelian' => $po->id_pembelian,
                    'id_barang' => $detailPo->id_barang,
                    'jumlah_dipesan' => $detailPo->jumlah,
                    'jumlah_diterima' => $jumlahDatang,
                    'jumlah_layak' => $jumlahLayak,
                    'jumlah_ditolak' => $jumlahDitolak,
                    'kondisi_barang' => $validated['kondisi_barang'],
                    'lokasi_penerimaan' => $validated['lokasi_penerimaan'],
                    'catatan' => $validated['catatan'] ?? null,
                    'catatan_pemeriksaan' => $validated['catatan'] ?? null,
                    'diterima_oleh' => $user->username ?? 'Staf Gudang',
                    'id_petugas' => $validUser,
                    'tanggal_terima' => date('Y-m-d'),
                    'waktu_terima' => now(),
                    'waktu_konfirmasi' => now(),
                    'status_penerimaan' => 'dikonfirmasi',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if ($jumlahLayak > 0) {
                    $supplierName = DB::table('supplier')->where('id_supplier', $po->id_supplier)->value('nama_supplier') ?? 'Supplier';

                    InventoryService::adjustStock(
                        idBarang: $detailPo->id_barang,
                        idToko: $idTokoPenerimaan,
                        qtyDelta: $jumlahLayak,
                        jenisMutasi: 'Penerimaan Supplier',
                        rujukanTransaksi: $po->id_pembelian,
                        keterangan: "Penerimaan PO {$po->id_pembelian} ({$idPenerimaan}). Layak: {$jumlahLayak}, Ditolak: {$jumlahDitolak}. Kondisi: {$validated['kondisi_barang']}",
                        lokasiAsal: $supplierName,
                        lokasiTujuan: $validated['lokasi_penerimaan'],
                        idPengguna: $validUser,
                        idLokasiPenyimpanan: $idLokasiPenyimpanan,
                        idPenerimaan: $idPenerimaan,
                        kunciIdempotensi: "RCV-{$idPenerimaan}-" . ($idLokasiPenyimpanan ?? $idTokoPenerimaan)
                    );

                    DB::table('barang')->where('id_barang', $detailPo->id_barang)->update([
                        'harga_beli' => $detailPo->harga_beli,
                    ]);
                }

                $allDetails = DB::table('detail_pembelian')->where('id_pembelian', $po->id_pembelian)->get();
                $semuaLengkap = true;

                foreach ($allDetails as $d) {
                    $diterimaItem = (int) DB::table('penerimaan_barang')
                        ->where('id_pembelian', $po->id_pembelian)
                        ->where('id_barang', $d->id_barang)
                        ->sum(DB::raw('COALESCE(jumlah_layak, jumlah_diterima)'));

                    if ($diterimaItem < $d->jumlah) {
                        $semuaLengkap = false;
                        break;
                    }
                }

                $newPoStatus = $semuaLengkap ? 'diterima' : 'diterima_sebagian';
                DB::table('pembelian')->where('id_pembelian', $po->id_pembelian)->update([
                    'status' => $newPoStatus,
                    'status_pesanan' => $newPoStatus,
                ]);

                $pengajuanTerkait = DB::table('pengajuan_kebutuhan')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('status', 'dalam pemenuhan')
                    ->first();

                if ($pengajuanTerkait && $newPoStatus === 'diterima') {
                    $transferSelesai = true;
                    if ($pengajuanTerkait->id_transfer) {
                        $trf = DB::table('transfer_barang')->where('id_transfer', $pengajuanTerkait->id_transfer)->first();
                        $transferSelesai = $trf && in_array($trf->status, ['Diterima Lengkap', 'Selesai']);
                    }

                    if ($transferSelesai) {
                        DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuanTerkait->id_pengajuan)->update([
                            'status' => 'selesai',
                            'updated_at' => now(),
                        ]);
                    }
                }
            });

            return redirect()->back()->with('success', "Penerimaan barang PO {$validated['id_pembelian']} berhasil dicatat. Stok bertambah {$jumlahLayak} unit kondisi layak. Barang ditolak: {$jumlahDitolak} unit.");
        } catch (Exception $e) {
            return back()->withErrors(['penerimaan' => $e->getMessage()]);
        }
    }
}
