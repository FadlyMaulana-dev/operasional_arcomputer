<?php

namespace App\Http\Controllers;

use App\Models\KeputusanPemilik;

use App\Models\SuratJalan;
use App\Services\InventoryService;
use App\Services\PengajuanKebutuhanService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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
        $canReview = $userRole === 'pemilik';
        $canBuy = in_array($userRole, ['pemilik', 'admin', 'gudang'], true);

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

        // Pilihan gabungan PO tetap lengkap saat daftar pengajuan difilter.
        $pilihanPo = $canBuy && !$canReview ? (clone $pengajuanQuery)
            ->join('detail_pengajuan_kebutuhan as d', 'd.id_pengajuan', '=', 'pk.id_pengajuan')
            ->whereNull('pk.id_pembelian')->where('pk.status', 'dalam pemenuhan')
            ->whereIn('d.status_keputusan', ['disetujui', 'sebagian'])->where('d.jumlah_untuk_pembelian', '>', 0)
            ->select('pk.id_pengajuan', 'pk.id_cabang_pemohon', 'd.id_barang', 'd.id_baris_pengajuan',
                'd.jumlah_untuk_pembelian as jumlah_pembelian', 'b.nama_barang', 'b.harga_beli')
            ->orderByDesc('pk.id_pengajuan')->get() : [];

        if ($search) {
            $pengajuanQuery->where(function ($q) use ($search) {
                $q->where('pk.id_pengajuan', 'like', "%{$search}%")
                  ->orWhere('pk.nomor_pengajuan', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('pk.lokasi_pemohon', 'like', "%{$search}%");
            });
        }
        if ($canReview && in_array($activeTab, ['pengajuan', 'persetujuan'], true)) {
            $pengajuanQuery->whereIn('pk.status', ['diajukan', 'diperiksa']);
        }
        $rawPengajuan = $pengajuanQuery->orderBy('pk.created_at', 'desc')->get();

        $pengajuanIds = $rawPengajuan->pluck('id_pengajuan');
        $detailPengajuanMap = DB::table('detail_pengajuan_kebutuhan as dpk')
            ->join('barang as b', 'b.id_barang', '=', 'dpk.id_barang')
            ->whereIn('dpk.id_pengajuan', $pengajuanIds)
            ->select('dpk.*', 'b.nama_barang', 'b.satuan')
            ->get()
            ->groupBy('id_pengajuan');

        $daftarPengajuan = $rawPengajuan->map(function ($p) use ($gudangPusat, $detailPengajuanMap) {
            $stokPusat = DB::table('stok_per_toko')
                ->where('id_barang', $p->id_barang)
                ->where('id_toko', $gudangPusat->id_toko)
                ->value('jumlah');

            $p->satu_cabang = $p->id_cabang_pemohon === $gudangPusat->id_toko;
            $p->stok_pusat_tersedia = (int) ($stokPusat ?? 0);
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
                's.email as email_supplier',
                'p.id_cabang_penerima',
                'tc.nama_toko as nama_cabang_penerima',
                'p.id_pengguna',
                'u.username as diajukan_oleh',
                'p.total_pembelian',
                'p.status',
                'p.status_pesanan',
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
            $po->ada_foto_bukti = Storage::disk('local')->exists(self::pathBukti($po->id_pembelian));
            $po->bisa_pesan = self::bisaPesan($po);
            $po->bisa_terima = self::bisaTerima($po);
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
            ->select('lp.id_lokasi', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi', 't.nama_toko as nama_cabang')
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderByRaw("CASE WHEN lp.kode_lokasi LIKE '%-GDG' THEN 0 ELSE 1 END")
            ->orderBy('lp.created_at')
            ->get();

        return Inertia::render('pembelian/index', [
            'daftarPengajuan' => $daftarPengajuan,
            'daftarPo' => $poWithItems,
            'pilihanPo' => $pilihanPo,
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
        // Pertahankan permintaan lama yang hanya mengirim satu barang.
        if (!$request->has('items')) {
            $request->merge(['items' => [$request->only('id_barang', 'jumlah')]]);
        }
        $validated = $request->validate([
            'items' => 'required|array|list|min:1',
            'items.*.id_barang' => 'required|string|distinct:strict|exists:barang,id_barang',
            'items.*.jumlah' => 'required|integer|min:1',
            'lokasi_pemohon' => 'required|string|max:50',
            'id_cabang_pemohon' => 'nullable|string|exists:toko,id_toko',
            'alasan' => 'required|string|max:255',
            'status' => 'nullable|in:draf,diajukan',
            'dari_stok' => 'sometimes|boolean',
        ]);

        $initialStatus = $validated['status'] ?? 'diajukan';
        $items = $validated['items'];
        unset($validated['items']);
        $ids = DB::transaction(function () use ($items, $validated) {
            if (!empty($validated['dari_stok'])) {
                abort_if(auth()->user()->role === 'pemilik', 403);
                $cabang = $validated['id_cabang_pemohon'] ?? null;
                $toko = DB::table('toko')->where('id_toko', $cabang)->where('is_active', 1)->lockForUpdate()->first();
                if (!$toko || $toko->nama_toko !== $validated['lokasi_pemohon']) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['lokasi_pemohon' => 'Periksa kembali cabang pemohon.']);
                }
                if (PengajuanKebutuhanService::aktifUntukStok()->where('pk.id_cabang_pemohon', $cabang)
                    ->whereIn('pk.id_barang', array_column($items, 'id_barang'))->exists()) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Pengajuan masih aktif. Muat ulang halaman untuk melihat status terbaru.']);
                }
            }
            $ids = [];
            foreach ($items as $item) {
                $ids[] = PengajuanKebutuhanService::buat($validated + $item)[0];
            }

            return $ids;
        });
        $idPengajuan = implode(', ', $ids);

        $msg = $initialStatus === 'draf'
            ? "Pengajuan kebutuhan {$idPengajuan} disimpan sebagai draf."
            : "Pengajuan kebutuhan {$idPengajuan} berhasil diajukan untuk pemeriksaan pemilik.";

        return redirect()->back()->with('success', $msg);
    }

    public function riwayat(Request $request)
    {
        $data = $request->validate([
            'barang' => 'required|exists:barang,id_barang',
            'cabang' => 'required|exists:toko,id_toko',
            'awal' => 'required|date_format:Y-m-d',
            'akhir' => 'required|date_format:Y-m-d|after_or_equal:awal',
        ]);
        $cabang = $data['cabang'];
        abort_unless(in_array($request->user()->role, ['pemilik', 'admin'], true) || $request->user()->id_cabang === $cabang, 403);
        $barang = $data['barang'];
        $sales = DB::table('detail_penjualan as d')->join('penjualan as p', 'p.id_penjualan', '=', 'd.id_penjualan')
            ->where('p.id_cabang', $cabang)->where('d.id_barang', $barang)->where('p.status_transaksi', 'selesai')
            ->whereBetween('p.tanggal_penjualan', [$data['awal'], $data['akhir']])->sum('d.jumlah');
        $service = DB::table('mutasi_stok as m')->join('lokasi_penyimpanan as l', 'l.id_lokasi', '=', 'm.id_lokasi_asal')
            ->where('l.id_cabang', $cabang)->where('m.id_barang', $barang)->where('m.jenis_mutasi', 'Pemakaian Sparepart')
            ->whereBetween('m.tanggal_mutasi', [$data['awal'], $data['akhir']])->sum('m.jumlah');
        $pending = DB::table('detail_pembelian as d')->join('pembelian as p', 'p.id_pembelian', '=', 'd.id_pembelian')
            ->where('p.id_cabang_penerima', $cabang)->where('d.id_barang', $barang)
            ->whereIn('p.status', ['disetujui', 'diterima_sebagian'])
            ->selectRaw('COALESCE(SUM(d.jumlah - COALESCE((SELECT SUM(r.jumlah_layak) FROM penerimaan_barang r WHERE r.id_detail_pembelian = d.id_detail_pembelian),0)),0) as sisa')->first();
        return response()->json([
            'stok' => InventoryService::getStokLokasi($barang, $cabang),
            'minimum' => DB::table('batas_minimum_stok')->where('id_cabang', $cabang)->where('id_barang', $barang)->value('jumlah_minimum')
                ?? DB::table('barang')->where('id_barang', $barang)->value('stok_minimum') ?? 5,
            'terjual' => (int) $sales, 'dipakai' => abs((int) $service), 'tertunda' => (int) $pending->sisa,
        ]);
    }

    public function revisiPengajuan(Request $request, string $pengajuan)
    {
        $input = $request->validate(['jumlah' => 'required|integer|min:1', 'alasan' => 'required|string|max:255']);
        DB::transaction(function () use ($request, $pengajuan, $input) {
            $row = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan)->lockForUpdate()->firstOrFail();
            abort_unless($row->id_pengaju === $request->user()->id_pengguna && $row->id_cabang_pemohon === ($request->user()->id_cabang ?? $row->id_cabang_pemohon), 403);
            if (!in_array($row->status, ['draf', 'revisi'])) {
                throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Pengajuan tidak lagi dalam tahap revisi.']);
            }
            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan)->update($input + [
                'status' => 'diajukan', 'versi_pengajuan' => $row->versi_pengajuan + 1,
                'hasil_pemeriksaan' => trim($row->hasil_pemeriksaan."\nVersi {$row->versi_pengajuan} • {$row->jumlah} unit • {$row->alasan}"),
                'waktu_pengajuan' => now(), 'tanggal_pengajuan' => today(), 'updated_at' => now(),
            ]);
            DB::table('detail_pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan)->update([
                'jumlah_diminta' => $input['jumlah'], 'alasan' => $input['alasan'], 'status_keputusan' => 'menunggu', 'updated_at' => now(),
            ]);
        });
        return back()->with('success', 'Pengajuan dikirim ke pemilik.');
    }

    public function periksaPengajuan(Request $request, $idPengajuan)
    {
        $user = Auth::user();
        abort_unless($user?->role === 'pemilik', 403);

        $pengajuan = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->first();
        if (!$pengajuan) {
            return redirect()->back()->with('error', 'Data pengajuan kebutuhan tidak ditemukan.');
        }

        $validated = $request->validate([
            'tindakan' => 'required|in:alokasi,tolak,revisi',
            'jumlah_transfer' => 'nullable|integer|min:0',
            'jumlah_pembelian' => 'nullable|integer|min:0',
            'catatan' => 'nullable|required_unless:tindakan,alokasi|string|max:255',
        ]);
        if (!in_array($pengajuan->status, ['diajukan', 'diperiksa'])) {
            return back()->withErrors(['status' => 'Pengajuan tidak menunggu pemeriksaan.']);
        }
        if ($validated['tindakan'] === 'revisi') {
            $ok = DB::transaction(function () use ($idPengajuan, $pengajuan, $validated, $user) {
                $changed = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)
                    ->where('status', $pengajuan->status)->where('versi_pengajuan', $pengajuan->versi_pengajuan)
                    ->update(['status' => 'revisi', 'hasil_pemeriksaan' => trim($pengajuan->hasil_pemeriksaan."\n".now()." {$user->username} meminta revisi: ".$validated['catatan']), 'updated_at' => now()]);
                if ($changed) {
                    KeputusanPemilik::catat('pengajuan', $idPengajuan, 'revisi', $validated['catatan']);
                }

                return $changed;
            });
            return $ok ? back()->with('success', 'Revisi diminta.') : back()->withErrors(['status' => 'Status berubah.']);
        }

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
                $row = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->lockForUpdate()->firstOrFail();
                if (!in_array($row->status, ['diajukan', 'diperiksa'])) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Pengajuan sudah diproses.']);
                }
                KeputusanPemilik::catat('pengajuan', $idPengajuan, 'ditolak', $validated['catatan']);
                DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->update([
                    'status' => 'ditolak',
                    'hasil_pemeriksaan' => trim($row->hasil_pemeriksaan."\nDitolak: ".$validated['catatan']),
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

        if ($transferQty + $pembelianQty < 1 || $transferQty + $pembelianQty > $pengajuan->jumlah) {
            return back()->withErrors(['jumlah' => 'Alokasi harus positif dan tidak boleh melebihi pengajuan.']);
        }

        if ($transferQty > 0 && ($pengajuan->id_cabang_pemohon ?: InventoryService::resolveIdToko($pengajuan->lokasi_pemohon)) === $gudangPusat->id_toko) {
            return back()->with('error', 'Gunakan distribusi internal untuk perpindahan dalam satu cabang.');
        }
        if ($transferQty > $stokPusat) {
            return redirect()->back()->with('error', "Jumlah transfer yang dialokasikan ({$transferQty}) melebihi stok tersedia di {$gudangPusat->nama_toko} ({$stokPusat} unit).");
        }

        DB::transaction(function () use ($pengajuan, $barisPengajuan, $gudangPusat, $transferQty, $pembelianQty, $validated, $validUser) {
            $current = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->lockForUpdate()->firstOrFail();
            if ($current->status !== $pengajuan->status || $current->versi_pengajuan !== $pengajuan->versi_pengajuan) {
                throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Pengajuan berubah. Muat ulang halaman.']);
            }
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
                    'status' => 'Disetujui',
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
                $keteranganHasil[] = "Disetujui untuk PO: {$pembelianQty} unit";
            }
            if (!empty($validated['catatan'])) {
                $keteranganHasil[] = $validated['catatan'];
            }

            $keputusan = $transferQty + $pembelianQty < $pengajuan->jumlah ? 'sebagian' : 'disetujui';
            KeputusanPemilik::catat('pengajuan', $pengajuan->id_pengajuan, $keputusan, implode(' & ', $keteranganHasil));
            DB::table('detail_pengajuan_kebutuhan')->where('id_baris_pengajuan', $barisPengajuan->id_baris_pengajuan)->update([
                'jumlah_disetujui' => $transferQty + $pembelianQty,
                'jumlah_untuk_transfer' => $transferQty,
                'jumlah_untuk_pembelian' => $pembelianQty,
                'status_keputusan' => $keputusan,
                'catatan_keputusan' => implode(' & ', $keteranganHasil),
                'id_pemutus' => $validUser,
                'waktu_keputusan' => now(),
                'updated_at' => now(),
            ]);

            if ($idTransfer) {
                DB::table('kebutuhan_sparepart_servis')
                    ->where('id_baris_pengajuan', $barisPengajuan->id_baris_pengajuan)
                    ->whereNull('id_transfer')->update(['id_transfer' => $idTransfer, 'updated_at' => now()]);
            }

            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->update([
                'status' => 'dalam pemenuhan',
                'jumlah_transfer' => $transferQty,
                'jumlah_pembelian' => $pembelianQty,
                'id_transfer' => $idTransfer,
                'id_pembelian' => $idPo,
                'tindakan_arah' => ($transferQty > 0 && $pembelianQty > 0) ? 'kombinasi' : ($transferQty > 0 ? 'transfer' : 'pembelian'),
                'hasil_pemeriksaan' => trim($pengajuan->hasil_pemeriksaan."\n".implode(' & ', $keteranganHasil)),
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

        if ($po->status !== 'menunggu_persetujuan') {
            return redirect()->back()->with('error', 'Pembelian yang sudah dalam proses penerimaan tidak dapat diubah status persetujuannya.');
        }

        DB::transaction(function () use ($idPembelian, $validated, $po) {
            $changed = DB::table('pembelian')->where('id_pembelian', $idPembelian)->where('status', 'menunggu_persetujuan')->update([
                'status' => $validated['status'],
                'status_pesanan' => $validated['status'],
                'catatan' => !empty($validated['catatan']) ? ($po->catatan ? $po->catatan . ' | [ACC Pemilik: ' . $validated['catatan'] . ']' : '[ACC Pemilik: ' . $validated['catatan'] . ']') : $po->catatan,
            ]);
            if (!$changed) {
                throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'PO sudah diputuskan.']);
            }
            KeputusanPemilik::catat('pembelian', $idPembelian, $validated['status'], $validated['catatan'] ?? null);
        });

        $label = $validated['status'] === 'disetujui' ? 'disetujui' : 'ditolak';
        return redirect()->back()->with('success', "Usulan Pembelian {$idPembelian} telah {$label} oleh Pemilik.");
    }

    private static function bisaPesan(object $po): bool
    {
        return in_array($po->status, ['draf', 'disetujui'], true)
            && in_array($po->status_pesanan, [null, '', 'draf', 'disetujui'], true);
    }

    private static function bisaTerima(object $po): bool
    {
        return $po->status === 'diterima_sebagian'
            || ($po->status === 'disetujui' && $po->status_pesanan === 'dipesan');
    }

    private static function pathBukti(string $id): string
    {
        return 'bukti-pesanan/'.hash('sha256', $id);
    }

    private function cekAksesPesanan(Request $request, object $row): void
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['pemilik', 'admin'], true)
            || ($user->role === 'gudang' && $user->id_cabang && $row->id_cabang_penerima === $user->id_cabang), 403);
    }

    public function buktiPesanan(Request $request, string $po)
    {
        $row = DB::table('pembelian')->where('id_pembelian', $po)->firstOrFail();
        $this->cekAksesPesanan($request, $row);
        $path = self::pathBukti($row->id_pembelian);
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, 'bukti-pesanan', [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function terbit(Request $request, string $po)
    {
        $request->mergeIfMissing(['tanggal_pesan' => today()->toDateString()]);
        $data = $request->validate([
            'tanggal_pesan' => 'required|date_format:Y-m-d|before_or_equal:today',
            'estimasi' => 'nullable|date_format:Y-m-d|after_or_equal:tanggal_pesan',
            'referensi' => 'nullable|string|max:150',
            'foto_bukti' => 'nullable|file|max:5120|image|mimes:jpg,jpeg,png,webp',
        ], [
            'foto_bukti.max' => 'Ukuran foto maksimal 5 MB.',
            'foto_bukti.image' => 'Pilih foto JPG, PNG, atau WebP.',
            'foto_bukti.mimes' => 'Pilih foto JPG, PNG, atau WebP.',
        ]);

        return DB::transaction(function () use ($request, $po, $data) {
            $row = DB::table('pembelian')->where('id_pembelian', $po)->lockForUpdate()->firstOrFail();
            $user = $request->user();
            $this->cekAksesPesanan($request, $row);
            if (!self::bisaPesan($row)) {
                return back()->withErrors(['po' => 'PO belum disetujui atau sudah diproses.']);
            }
            if (!DB::table('supplier')->where('id_supplier', $row->id_supplier)->where('is_active', 1)->exists()) {
                return back()->withErrors(['supplier' => 'Supplier sudah tidak aktif.']);
            }

            $tanggal = $data['tanggal_pesan'];
            $catatan = array_filter([
                $row->catatan,
                "Dipesan tanggal {$tanggal} (konfirmasi oleh {$user->username})",
                !empty($data['estimasi']) ? 'Estimasi tiba ' . $data['estimasi'] : null,
                !empty($data['referensi']) ? 'Referensi bukti ' . $data['referensi'] : null,
            ], fn ($line) => $line !== null && $line !== '');
            DB::table('pembelian')->where('id_pembelian', $po)->update([
                'status' => 'disetujui',
                'status_pesanan' => 'dipesan',
                'tanggal_pembelian' => $tanggal,
                'catatan' => implode("\n", $catatan),
            ]);

            if (isset($data['foto_bukti'])) {
                $path = self::pathBukti($row->id_pembelian);
                if (!Storage::disk('local')->putFileAs(dirname($path), $data['foto_bukti'], basename($path))) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'foto_bukti' => 'Foto gagal disimpan. Silakan coba lagi.',
                    ]);
                }
            }

            return back()->with('success', 'Pemesanan dikonfirmasi. Catat penerimaan saat barang tiba.');
        });
    }

    public function buatPo(Request $request)
    {
        $validated = $request->validate([
            'id_supplier' => ['required', 'string', \Illuminate\Validation\Rule::exists('supplier', 'id_supplier')->where('is_active', 1)],
            'id_cabang_penerima' => 'nullable|string|exists:toko,id_toko',
            'tanggal_pembelian' => 'required|date',
            'catatan' => 'nullable|string|max:255',
            'items' => 'required|array|list|min:1',
            'items.*.id_barang' => 'required|string|distinct:strict|exists:barang,id_barang',
            'items.*.id_baris_pengajuan' => 'required|string|distinct:strict|exists:detail_pengajuan_kebutuhan,id_baris_pengajuan',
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

        $initialStatus = 'draf';

        DB::transaction(function () use ($idPo, $validated, $validUser, $idCabangPenerima, $totalPembelian, $initialStatus) {
            $ids = [];
            foreach (collect($validated['items'])->sortBy('id_baris_pengajuan') as $item) {
                $line = DB::table('detail_pengajuan_kebutuhan')->where('id_baris_pengajuan', $item['id_baris_pengajuan'])->lockForUpdate()->firstOrFail();
                $req = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $line->id_pengajuan)->lockForUpdate()->firstOrFail();
                if ($req->id_cabang_pemohon !== $idCabangPenerima || $req->id_pembelian || $req->status !== 'dalam pemenuhan'
                    || !in_array($line->status_keputusan, ['disetujui', 'sebagian'], true) || $line->id_barang !== $item['id_barang']
                    || (int) $line->jumlah_untuk_pembelian !== (int) $item['jumlah']) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['items' => 'Gunakan jumlah pembelian dari persetujuan yang belum dipesan pada cabang ini.']);
                }
                $ids[] = $req->id_pengajuan;
            }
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
                'catatan' => '[Pengajuan '.implode(', ', $ids).'] '.($validated['catatan'] ?? ''),
            ]);

            DB::table('pengajuan_kebutuhan')->whereIn('id_pengajuan', $ids)->update(['id_pembelian' => $idPo, 'updated_at' => now()]);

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

        $msg = "Draf PO {$idPo} tersimpan. Konfirmasi setelah memesan ke supplier.";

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
            'penempatan' => 'sometimes|array',
            'penempatan.*.id_lokasi' => 'required|string|distinct',
            'penempatan.*.jumlah' => 'required|integer|min:1',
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

                if (!self::bisaTerima($po)) {
                    throw new Exception('Konfirmasi pemesanan ke supplier sebelum mencatat penerimaan barang.');
                }

                $detailQuery = DB::table('detail_pembelian')->where('id_pembelian', $po->id_pembelian);
                if (!empty($validated['id_detail_pembelian'])) {
                    $detailQuery->where('id_detail_pembelian', $validated['id_detail_pembelian']);
                } else {
                    $detailQuery->where('id_barang', $validated['id_barang']);
                }
                $detailPo = $detailQuery->first();

                if (!$detailPo || $detailPo->id_barang !== $validated['id_barang']) {
                    throw new Exception('Barang tidak terdapat dalam rincian PO ini.');
                }

                $sudahDiterimaLayak = (int) DB::table('penerimaan_barang')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('id_barang', $detailPo->id_barang)
                    ->sum(DB::raw('COALESCE(jumlah_layak, jumlah_diterima)'));

                $sisaPesanan = $detailPo->jumlah - $sudahDiterimaLayak;

                if ($jumlahDatang > $sisaPesanan) {
                    throw new Exception('Jumlah datang melebihi sisa pesanan.');
                }
                if ($jumlahLayak > $sisaPesanan) {
                    throw new Exception("Jumlah layak ({$jumlahLayak}) melebihi sisa pesanan yang belum dipenuhi ({$sisaPesanan} unit).");
                }

                $idTokoPenerimaan = $po->id_cabang_penerima ?: InventoryService::resolveIdToko($validated['lokasi_penerimaan']);
                $gudang = InventoryService::resolveDefaultLokasiPenyimpanan($idTokoPenerimaan);
                if (!$gudang || !$gudang->is_active || !str_starts_with($gudang->jenis_lokasi, 'Gudang')
                    || (!empty($validated['id_lokasi_penyimpanan']) && $validated['id_lokasi_penyimpanan'] !== $gudang->id_lokasi)) {
                    throw new Exception('Penerimaan harus masuk ke gudang aktif cabang pada PO.');
                }
                $alokasi = $validated['penempatan'] ?? [];
                if ($alokasi && array_sum(array_column($alokasi, 'jumlah')) !== $jumlahLayak) {
                    throw new Exception('Total penempatan harus sama dengan jumlah layak.');
                }
                if (!$alokasi) {
                    $alokasi[] = ['id_lokasi' => $gudang->id_lokasi, 'jumlah' => $jumlahLayak];
                }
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

                    foreach ($alokasi as $rak) {
                        $idLokasiPenyimpanan = $rak['id_lokasi'];
                        if (!DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasiPenyimpanan)
                            ->where('id_cabang', $idTokoPenerimaan)->where('is_active', 1)->lockForUpdate()->first()) {
                            throw new Exception('Lokasi penempatan harus aktif di cabang penerima.');
                        }
                        InventoryService::adjustStock(
                            idBarang: $detailPo->id_barang,
                            idToko: $idTokoPenerimaan,
                            qtyDelta: (int) $rak['jumlah'],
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
                    }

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

                if (!$semuaLengkap) {
                    return;
                }
                $pengajuanList = DB::table('pengajuan_kebutuhan')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('status', 'dalam pemenuhan')
                    ->get();

                foreach ($pengajuanList as $pengajuanTerkait) {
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
