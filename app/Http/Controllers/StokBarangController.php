<?php

namespace App\Http\Controllers;

use App\Models\KeputusanPemilik;

use App\Models\SuratJalan;
use App\Services\InventoryService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use App\Services\PengajuanKebutuhanService;

class StokBarangController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $kategoriId = $request->query('kategori');
        $branch = $request->user()->id_cabang;
        $lokasiFilter = $branch ?? $request->query('lokasi');
        $tab = $request->query('tab', 'semua');
        $review = $request->user()->role === 'pemilik' && in_array($tab, ['transfer', 'opname'], true);
        $subfilter = $request->query('filter');
        if (!SuratJalan::diizinkan() && !in_array($tab, ['semua', 'kritis'], true)) {
            $tab = 'semua';
        }

        $gudangPusat = InventoryService::getGudangPusat();

        // 1. Data Stok Barang
        $stokQuery = DB::table('barang as b')
            ->leftJoin('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->select(
                'b.id_barang',
                'b.barcode',
                'b.nama_barang',
                'b.merek',
                'b.tipe',
                'b.satuan',
                'b.is_active',
                'k.id_kategori',
                'k.nama_kategori',
                'b.stok_gudang',
                'b.stok_toko',
                'b.total_stok',
                'b.stok_minimum',
                DB::raw("CASE WHEN b.total_stok <= COALESCE(b.stok_minimum, 5) THEN 'Kritis' ELSE 'Aman' END AS status_stok")
            );

        if ($search) {
            $stokQuery->where(function ($q) use ($search) {
                $q->where('b.id_barang', 'like', "%{$search}%")
                  ->orWhere('b.barcode', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('b.merek', 'like', "%{$search}%")
                  ->orWhere('b.tipe', 'like', "%{$search}%");
            });
        }

        if ($kategoriId) {
            $stokQuery->where('b.id_kategori', $kategoriId);
        }

        $stok_barang = $stokQuery->orderBy('b.nama_barang')->get();

        // 2. Daftar Cabang & Lokasi Penyimpanan Aktif
        $daftarToko = DB::table('toko')->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko', 'asc')->get();

        $daftarLokasiPenyimpanan = DB::table('lokasi_penyimpanan as lp')
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->where('lp.is_active', 1)
            ->where('t.is_active', 1)
            ->select('lp.*', 't.nama_toko as nama_cabang', 't.is_pusat as cabang_is_pusat')
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderByRaw("CASE WHEN lp.kode_lokasi LIKE '%-GDG' THEN 0 ELSE 1 END")
            ->orderBy('lp.kode_lokasi')
            ->get();

        // 3. Stok Per Cabang & Persediaan Per Lokasi Penyimpanan & Batas Minimum Per Cabang
        $tokoTransfer = $daftarToko;
        if ($branch) {
            $daftarToko = $daftarToko->where('id_toko', $branch)->values();
        }
        $stokPerTokoRaw = DB::table('stok_per_toko')->get()->groupBy('id_barang');
        $persediaanLokasiRaw = DB::table('persediaan_lokasi as pl')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pl.id_lokasi')
            ->select('pl.*', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi')
            ->get()
            ->groupBy('id_barang');
        $batasMinRaw = DB::table('batas_minimum_stok')->get()->groupBy('id_barang');

        $stok_per_toko = $stok_barang->map(function ($item) use ($stokPerTokoRaw, $persediaanLokasiRaw, $batasMinRaw, $daftarToko, $gudangPusat) {
            $itemArray = (array) $item;
            $tokoStokMap = [];
            $records = $stokPerTokoRaw[$item->id_barang] ?? collect();
            foreach ($daftarToko as $toko) {
                $rec = $records->firstWhere('id_toko', $toko->id_toko);
                if ($rec) {
                    $tokoStokMap[$toko->id_toko] = (int) $rec->jumlah;
                } else {
                    $tokoStokMap[$toko->id_toko] = 0;
                }
            }

            $locRecords = $persediaanLokasiRaw[$item->id_barang] ?? collect();
            $lokasiDetail = $locRecords->map(fn ($r) => [
                'id_lokasi' => $r->id_lokasi,
                'id_cabang' => $r->id_cabang,
                'kode_lokasi' => $r->kode_lokasi,
                'nama_lokasi' => $r->nama_lokasi,
                'jumlah_stok' => (int) $r->jumlah_stok,
            ])->values();

            $minRecords = $batasMinRaw[$item->id_barang] ?? collect();
            $minPerCabang = [];
            foreach ($daftarToko as $toko) {
                $m = $minRecords->firstWhere('id_cabang', $toko->id_toko);
                $minPerCabang[$toko->id_toko] = $m ? (int) $m->jumlah_minimum : (int) ($item->stok_minimum ?? 5);
            }

            $itemArray['stok_per_lokasi'] = $tokoStokMap;
            $itemArray['persediaan_lokasi'] = $lokasiDetail;
            $itemArray['batas_minimum_cabang'] = $minPerCabang;
            if ($id = auth()->user()->id_cabang) {
                $qty = $tokoStokMap[$id] ?? 0;
                $itemArray['total_stok'] = $qty;
                $itemArray['stok_gudang'] = $id === $gudangPusat->id_toko ? $qty : 0;
                $itemArray['stok_toko'] = $qty - $itemArray['stok_gudang'];
                $itemArray['stok_minimum'] = $minPerCabang[$id];
                $itemArray['status_stok'] = $qty <= $minPerCabang[$id] ? 'Kritis' : 'Aman';
            }
            return $itemArray;
        });

        // 5. Riwayat Transfer Barang
        $transferQuery = DB::table('transfer_barang as t')->when($branch, fn ($q) => $q->where(fn ($w) => $w->where('t.id_cabang_asal', $branch)->orWhere('t.id_cabang_tujuan', $branch)))
            ->join('barang as b', 'b.id_barang', '=', 't.id_barang')
            ->leftJoin('lokasi_penyimpanan as la', 'la.id_lokasi', '=', 't.id_lokasi_asal')
            ->leftJoin('lokasi_penyimpanan as lt', 'lt.id_lokasi', '=', 't.id_lokasi_tujuan')
            ->select(
                't.*',
                'b.nama_barang',
                'b.satuan',
                'la.nama_lokasi as nama_lokasi_asal_fisik',
                'lt.nama_lokasi as nama_lokasi_tujuan_fisik'
            );

        if ($review) {
            $transferQuery->where(fn ($q) => $q->where('t.status', 'Diajukan')
                ->orWhere('t.status_selisih', 'menunggu_penyelesaian'));
        } elseif ($subfilter === 'pengiriman') {
            $transferQuery->where('t.status', 'Dalam Pengiriman');
        } elseif ($subfilter === 'selisih') {
            $transferQuery->where(function ($q) {
                $q->where('t.status', 'Diterima Berselisih')
                  ->orWhere('t.status_selisih', 'menunggu_penyelesaian')
                  ->orWhere('t.selisih', '>', 0);
            });
        }

        $transfer_list = $transferQuery->orderBy('t.created_at', 'desc')->when(!$review, fn ($q) => $q->limit(150))->get();

        foreach ($transfer_list as $transfer) {
            if (!in_array($transfer->status, ['Diajukan', 'Disetujui', 'Dalam Pengiriman'], true)) {
                continue;
            }
            [$asal, $tujuan] = $this->cabangPengiriman($transfer, $tokoTransfer);
            $stok = ($persediaanLokasiRaw->get($transfer->id_barang) ?? collect())->pluck('jumlah_stok', 'id_lokasi');
            $transfer->rak_asal = $daftarLokasiPenyimpanan->where('id_cabang', $asal)
                ->map(fn ($rak) => [
                    'id_lokasi' => $rak->id_lokasi,
                    'kode_lokasi' => $rak->kode_lokasi,
                    'jumlah_stok' => (int) ($stok[$rak->id_lokasi] ?? 0),
                ])->sortByDesc('jumlah_stok')->values();
            $transfer->rak_tujuan = $daftarLokasiPenyimpanan->where('id_cabang', $tujuan)
                ->when($transfer->jumlah_kirim > 0, fn ($rows) => $rows->where('id_lokasi', $transfer->id_lokasi_tujuan))
                ->pluck('kode_lokasi', 'id_lokasi');
        }

        // 6. Riwayat Stock Opname + Koreksi Persediaan
        $opname_list = DB::table('stock_opname as so')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('barang as b', 'b.id_barang', '=', 'so.id_barang')
            ->leftJoin('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'so.id_lokasi')
            ->leftJoin('koreksi_persediaan as kp', 'kp.id_opname', '=', 'so.id_opname')
            ->select(
                'so.*',
                'b.nama_barang',
                'b.satuan',
                'lp.id_cabang as id_cabang_fisik',
                'lp.nama_lokasi as nama_lokasi_fisik',
                'kp.id_koreksi',
                'kp.status as status_koreksi',
                'kp.waktu_penerapan'
            )
            ->orderBy('so.tanggal_opname', 'desc')
            ->when($review, fn ($q) => $q->where('so.status', 'Menunggu Konfirmasi')
                ->whereColumn('so.stok_fisik', '<>', 'so.stok_sistem'), fn ($q) => $q->limit(100))
            ->get()
            ->each(function ($row) {
                $row->status_tampilan = $this->statusOpname($row, $row->status_koreksi);
            });

        $kategoriList = DB::table('kategori')->orderBy('nama_kategori')->get();

        return Inertia::render('stok/index', [
            'terpenuhiTerakhir' => $tab === 'kritis' ? DB::table('pengajuan_kebutuhan')
                ->whereIn('id_pengajuan', DB::table('pengajuan_kebutuhan')
                    ->selectRaw('MAX(id_pengajuan)')
                    ->whereIn('id_cabang_pemohon', $daftarToko->pluck('id_toko'))
                    ->whereIn('id_barang', $stok_barang->pluck('id_barang'))
                    ->groupBy('id_cabang_pemohon', 'id_barang'))
                ->where('status', 'selesai')->get(['id_barang', 'id_cabang_pemohon', 'id_pengajuan']) : [],
            'pengajuanAktif' => $tab === 'kritis' ? PengajuanKebutuhanService::aktifUntukStok()
                ->whereIn('pk.id_cabang_pemohon', $daftarToko->pluck('id_toko'))
                ->whereIn('pk.id_barang', $stok_barang->pluck('id_barang'))
                ->orderByDesc('pk.created_at')
                ->get(['pk.id_cabang_pemohon', 'pk.id_barang', 'pk.id_pengajuan', 'pk.status', 'pk.id_pembelian', 'pk.id_transfer'])
                ->unique(fn ($row) => [$row->id_cabang_pemohon, $row->id_barang])->values() : [],
            'stok_barang' => $stok_per_toko,
            'userBranch' => $branch,
            'tokoTransfer' => SuratJalan::diizinkan() ? $tokoTransfer : [],
            'rakTransfer' => SuratJalan::diizinkan() ? $daftarLokasiPenyimpanan : [],
            'daftar_toko' => $daftarToko,
            'daftar_lokasi_penyimpanan' => $daftarLokasiPenyimpanan->when($branch, fn ($rows) => $rows->where('id_cabang', $branch))->values(),
            'transfer_list' => SuratJalan::diizinkan() ? $transfer_list : [],
            'distribusiKey' => (string) Str::uuid(),
            'distribusiList' => in_array($request->user()?->role, ['pemilik', 'admin', 'gudang'], true)
                ? DB::table('mutasi_stok as m')
                    ->join('barang as b', 'b.id_barang', 'm.id_barang')
                    ->where('m.jenis_mutasi', 'Distribusi Keluar')
                    ->when($branch, fn ($q) => $q->whereIn('m.id_lokasi_asal', DB::table('lokasi_penyimpanan')->select('id_lokasi')->where('id_cabang', $branch)))
                    ->select('m.rujukan_transaksi', 'm.created_at', 'b.nama_barang', 'b.satuan', 'm.lokasi_asal', 'm.lokasi_tujuan', 'm.jumlah')
                    ->latest('m.created_at')->limit(30)->get() : [],
            'pengiriman' => SuratJalan::diizinkan() ? SuratJalan::pengiriman($transfer_list->pluck('id_transfer')) : [],
            'sampahSurat' => SuratJalan::diizinkan() ? SuratJalan::sampah(true) : [],
            'opname_list' => SuratJalan::diizinkan() ? $opname_list : [],
            'kategori_list' => $kategoriList,
            'gudangPusat' => $gudangPusat,
            'userRole' => Auth::user()->role ?? 'gudang',
            'filters' => [
                'search' => $search,
                'kategori' => $kategoriId,
                'lokasi' => $lokasiFilter ?? 'semua',
                'tab' => $tab,
                'filter' => $subfilter,
            ],
        ]);
    }

    public function updateMinimum(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'id_cabang' => 'nullable|string|exists:toko,id_toko',
            'stok_minimum' => 'required|integer|min:0',
        ]);

        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        DB::transaction(function () use ($validated, $validUser) {
            if (!empty($validated['id_cabang'])) {
                $existing = DB::table('batas_minimum_stok')
                    ->where('id_barang', $validated['id_barang'])
                    ->where('id_cabang', $validated['id_cabang'])
                    ->first();

                if ($existing) {
                    DB::table('batas_minimum_stok')
                        ->where('id_batas_minimum', $existing->id_batas_minimum)
                        ->update([
                            'jumlah_minimum' => $validated['stok_minimum'],
                            'ditetapkan_oleh' => $validUser,
                            'waktu_penetapan' => now(),
                            'updated_at' => now(),
                        ]);
                } else {
                    DB::table('batas_minimum_stok')->insert([
                        'id_batas_minimum' => 'MIN-' . strtoupper(substr(md5($validated['id_barang'] . '|' . $validated['id_cabang']), 0, 12)),
                        'id_barang' => $validated['id_barang'],
                        'id_cabang' => $validated['id_cabang'],
                        'jumlah_minimum' => $validated['stok_minimum'],
                        'ditetapkan_oleh' => $validUser,
                        'waktu_penetapan' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

            } else {
                DB::table('barang')->where('id_barang', $validated['id_barang'])->update([
                    'stok_minimum' => $validated['stok_minimum'],
                ]);

                $tokos = DB::table('toko')->where('is_active', 1)->pluck('id_toko');
                foreach ($tokos as $idCabang) {
                    DB::table('batas_minimum_stok')->updateOrInsert(
                        ['id_barang' => $validated['id_barang'], 'id_cabang' => $idCabang],
                        [
                            'id_batas_minimum' => 'MIN-' . strtoupper(substr(md5($validated['id_barang'] . '|' . $idCabang), 0, 12)),
                            'jumlah_minimum' => $validated['stok_minimum'],
                            'ditetapkan_oleh' => $validUser,
                            'waktu_penetapan' => now(),
                            'updated_at' => now(),
                            'created_at' => now(),
                        ]
                    );
                }
            }
        });

        return redirect()->back()->with('success', 'Batas minimum stok berhasil diperbarui.');
    }

    public function distribusi(Request $request)
    {
        abort_unless(in_array($request->user()?->role, ['pemilik', 'admin', 'gudang'], true), 403);
        $data = $request->validate([
            'key' => 'required|uuid',
            'id_barang' => 'required|string|exists:barang,id_barang',
            'asal' => 'required|string|different:tujuan',
            'tujuan' => 'required|string',
            'jumlah' => 'required|integer|min:1',
        ]);
        $ref = 'DIS-'.$data['key'];

        DB::transaction(function () use ($data, $ref) {
            $racks = DB::table('lokasi_penyimpanan')->where('is_active', 1)
                ->whereIn('id_lokasi', [$data['asal'], $data['tujuan']])
                ->orderBy('id_lokasi')->lockForUpdate()->get()->keyBy('id_lokasi');
            $from = $racks->get($data['asal']);
            $to = $racks->get($data['tujuan']);
            if (!$from || !$to || $from->id_cabang !== $to->id_cabang
                || !DB::table('toko')->where('id_toko', $from->id_cabang)->where('is_active', 1)->exists()) {
                throw \Illuminate\Validation\ValidationException::withMessages(['tujuan' => 'Pilih dua lokasi aktif dalam cabang yang sama.']);
            }
            DB::table('barang')->where('id_barang', $data['id_barang'])->lockForUpdate()->firstOrFail();
            if (DB::table('mutasi_stok')->where('kunci_idempotensi', $ref.'-OUT')->lockForUpdate()->exists()) {
                throw \Illuminate\Validation\ValidationException::withMessages(['key' => 'Distribusi sudah diproses. Muat ulang halaman.']);
            }
            $qty = (int) $data['jumlah'];
            if ($qty > InventoryService::getStokByLokasiPenyimpanan($data['id_barang'], $from->id_lokasi, lock: true)) {
                throw \Illuminate\Validation\ValidationException::withMessages(['jumlah' => 'Stok lokasi asal tidak mencukupi.']);
            }
            foreach ([$from->id_lokasi => -$qty, $to->id_lokasi => $qty] as $location => $delta) {
                InventoryService::adjustStock(
                    idBarang: $data['id_barang'], idToko: $from->id_cabang, qtyDelta: $delta,
                    jenisMutasi: $delta < 0 ? 'Distribusi Keluar' : 'Distribusi Masuk',
                    rujukanTransaksi: $ref, keterangan: "Distribusi internal {$from->kode_lokasi} ke {$to->kode_lokasi}",
                    lokasiAsal: $from->kode_lokasi, lokasiTujuan: $to->kode_lokasi,
                    idLokasiPenyimpanan: $location, idLokasiAsal: $from->id_lokasi, idLokasiTujuan: $to->id_lokasi,
                    kunciIdempotensi: $ref.($delta < 0 ? '-OUT' : '-IN')
                );
            }
        }, 3);

        return back()->with('success', 'Distribusi internal berhasil dicatat.');
    }

    public function keputusanTransfer(Request $request, string $transfer)
    {
        abort_unless($request->user()->role === 'pemilik', 403);
        $data = $request->validate([
            'keputusan' => 'required|in:disetujui,ditolak',
            'catatan' => 'nullable|required_if:keputusan,ditolak|string|max:255',
        ]);
        DB::transaction(function () use ($transfer, $data, $request) {
            $row = DB::table('transfer_barang')->where('id_transfer', $transfer)->lockForUpdate()->firstOrFail();
            $approve = $data['keputusan'] === 'disetujui';
            if ($row->status !== 'Diajukan' || $row->jumlah_kirim > 0) {
                throw \Illuminate\Validation\ValidationException::withMessages(['transfer' => 'Transfer ini sudah diputuskan.']);
            }
            if ($approve && InventoryService::getStokLokasi($row->id_barang, $row->id_cabang_asal, lock: true) < $row->jumlah_minta) {
                throw \Illuminate\Validation\ValidationException::withMessages(['transfer' => 'Stok cabang asal tidak cukup untuk persetujuan.']);
            }
            $status = $approve ? 'Disetujui' : 'Ditolak';
            KeputusanPemilik::catat('transfer', $transfer, $data['keputusan'], $data['catatan'] ?? null);
            DB::table('transfer_barang')->where('id_transfer', $transfer)->update([
                'status' => $status,
                'jumlah_disetujui' => $approve ? $row->jumlah_minta : 0,
                'catatan' => trim($row->catatan."\n[$status oleh ".$request->user()->username.' '.now().'] '.($data['catatan'] ?? '')),
                'updated_at' => now(),
            ]);
        });
        return back()->with('success', 'Keputusan transfer tersimpan.');
    }

    public function transferRequest(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'lokasi_asal' => 'required|string',
            'lokasi_tujuan' => 'required|string|different:lokasi_asal',
            'id_lokasi_asal' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'id_lokasi_tujuan' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'id_baris_pengajuan' => 'nullable|string|exists:detail_pengajuan_kebutuhan,id_baris_pengajuan',
            'jumlah_minta' => 'required|integer|min:1',
            'catatan' => 'nullable|string|max:255',
        ]);

        $idCabangAsal = !empty($validated['id_lokasi_asal'])
            ? DB::table('lokasi_penyimpanan')->where('id_lokasi', $validated['id_lokasi_asal'])->value('id_cabang')
            : InventoryService::resolveIdToko($validated['lokasi_asal']);
        $idCabangTujuan = !empty($validated['id_lokasi_tujuan'])
            ? DB::table('lokasi_penyimpanan')->where('id_lokasi', $validated['id_lokasi_tujuan'])->value('id_cabang')
            : InventoryService::resolveIdToko($validated['lokasi_tujuan']);

        $idLokAsal = $validated['id_lokasi_asal'] ?? InventoryService::resolveDefaultLokasiPenyimpanan($idCabangAsal)?->id_lokasi;
        $idLokTujuan = $validated['id_lokasi_tujuan'] ?? InventoryService::resolveDefaultLokasiPenyimpanan($idCabangTujuan)?->id_lokasi;

        if ($idCabangAsal === $idCabangTujuan) {
            return redirect()->back()->with('error', 'Lokasi asal dan lokasi tujuan transfer tidak boleh sama.');
        }

        $prefix = 'TRF-' . date('Ymd');
        $lastTrf = DB::table('transfer_barang')->where('id_transfer', 'like', $prefix . '-%')->orderBy('id_transfer', 'desc')->first();
        $num = $lastTrf ? ((int) substr($lastTrf->id_transfer, -3) + 1) : 1;
        $idTransfer = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        DB::table('transfer_barang')->insert([
            'id_transfer' => $idTransfer,
            'nomor_transfer' => $idTransfer,
            'id_barang' => $validated['id_barang'],
            'id_baris_pengajuan' => $validated['id_baris_pengajuan'] ?? null,
            'id_cabang_asal' => $idCabangAsal,
            'id_cabang_tujuan' => $idCabangTujuan,
            'lokasi_asal' => DB::table('toko')->where('id_toko', $idCabangAsal)->value('nama_toko') ?? $validated['lokasi_asal'],
            'id_lokasi_asal' => $idLokAsal,
            'lokasi_tujuan' => DB::table('toko')->where('id_toko', $idCabangTujuan)->value('nama_toko') ?? $validated['lokasi_tujuan'],
            'id_lokasi_tujuan' => $idLokTujuan,
            'alasan' => $validated['catatan'] ?? null,
            'jumlah_minta' => $validated['jumlah_minta'],
            'jumlah_disetujui' => 0,
            'jumlah_kirim' => 0,
            'jumlah_terima' => 0,
            'jumlah_terima_layak' => 0,
            'jumlah_rusak' => 0,
            'jumlah_kurang' => 0,
            'selisih' => 0,
            'status' => 'Diajukan',
            'status_selisih' => 'tidak_ada',
            'catatan' => $validated['catatan'] ?? null,
            'id_pengguna' => $validUser,
            'waktu_permintaan' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $request->attributes->set('transfer_baru', $idTransfer);

        return redirect()->back()->with('success', "Permintaan transfer {$idTransfer} berhasil dibuat. Menunggu keputusan pemilik.");
    }

    private function cabangPengiriman(object $transfer, \Illuminate\Support\Collection $toko): array
    {
        $asal = $transfer->id_cabang_asal ?: $toko->firstWhere('nama_toko', $transfer->lokasi_asal)?->id_toko;
        $tujuan = $transfer->id_cabang_tujuan;
        // Form lama bisa menyimpan dua rak asal walau nama tujuan sudah benar.
        if (!$tujuan || ($asal === $tujuan && $transfer->status === 'Diajukan' && !$transfer->jumlah_kirim)) {
            $tujuan = $toko->firstWhere('nama_toko', $transfer->lokasi_tujuan)?->id_toko;
        }

        return [$asal, $tujuan !== $asal ? $tujuan : null];
    }

    public function kirimTransfer(Request $request, $idTransfer)
    {
        abort_unless(SuratJalan::diizinkan(), 403);
        $validated = $request->validate([
            'kurir' => 'required|string|max:120',
            'jumlah_kirim' => 'required|integer|min:1',
            'terkirim_sebelumnya' => 'sometimes|integer|min:0',
            'id_lokasi_asal' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'id_lokasi_tujuan' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'catatan' => 'nullable|string|max:255',
        ]);

        try {
            DB::transaction(function () use ($validated, $idTransfer) {
                $transfer = DB::table('transfer_barang')
                    ->where('id_transfer', $idTransfer)
                    ->lockForUpdate()
                    ->first();

                if (!$transfer) {
                    throw new Exception('Data transfer tidak ditemukan.');
                }

                $sebelumnya = (int) $transfer->jumlah_kirim;
                $jumlahKirim = (int) $validated['jumlah_kirim'];
                $total = $sebelumnya + $jumlahKirim;
                if (!in_array($transfer->status, ['Disetujui', 'Dalam Pengiriman'], true)
                    || $sebelumnya !== (int) ($validated['terkirim_sebelumnya'] ?? 0)
                    || $total > min($transfer->jumlah_minta, $transfer->jumlah_disetujui ?? $transfer->jumlah_minta)) {
                    throw new Exception('Jumlah atau status pengiriman berubah. Muat ulang detail transfer.');
                }

                $toko = DB::table('toko')->where('is_active', 1)->get()->keyBy('id_toko');
                [$idTokoAsal, $idTokoTujuan] = $this->cabangPengiriman($transfer, $toko);
                $idLokAsal = $validated['id_lokasi_asal'] ?? $transfer->id_lokasi_asal;
                $idLokTujuan = $validated['id_lokasi_tujuan'] ?? $transfer->id_lokasi_tujuan;
                $rak = DB::table('lokasi_penyimpanan')->where('is_active', 1)
                    ->whereIn('id_lokasi', [$idLokAsal, $idLokTujuan])->lockForUpdate()->pluck('id_cabang', 'id_lokasi');
                if (!isset($toko[$idTokoAsal], $toko[$idTokoTujuan])
                    || $rak->get($idLokAsal) !== $idTokoAsal || $rak->get($idLokTujuan) !== $idTokoTujuan
                    || ($sebelumnya > 0 && $idLokTujuan !== $transfer->id_lokasi_tujuan)) {
                    throw new Exception('Periksa rak asal dan tujuan sesuai cabang pada permintaan transfer.');
                }
                $transfer->id_cabang_asal = $idTokoAsal;
                $transfer->id_cabang_tujuan = $idTokoTujuan;
                $transfer->lokasi_asal = $toko[$idTokoAsal]->nama_toko;
                $transfer->lokasi_tujuan = $toko[$idTokoTujuan]->nama_toko;
                $userId = Auth::user()?->id_pengguna;
                $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

                $mutasi = InventoryService::adjustStock(
                    idBarang: $transfer->id_barang,
                    idToko: $idTokoAsal,
                    qtyDelta: -$jumlahKirim,
                    jenisMutasi: 'Transfer Keluar',
                    rujukanTransaksi: $transfer->id_transfer,
                    keterangan: "Pengiriman transfer {$transfer->id_transfer} ({$jumlahKirim} unit) menuju {$transfer->lokasi_tujuan}",
                    lokasiAsal: $transfer->lokasi_asal,
                    lokasiTujuan: "Transit ({$transfer->lokasi_tujuan})",
                    idPengguna: $validUser,
                    idLokasiPenyimpanan: $idLokAsal,
                    idLokasiAsal: $idLokAsal,
                    idTransfer: $transfer->id_transfer,
                    kunciIdempotensi: "TRF-KIRIM-{$transfer->id_transfer}-{$sebelumnya}"
                );

                SuratJalan::catatKirim($transfer, $mutasi['id_mutasi'], $validated['kurir'], $jumlahKirim);
                DB::table('transfer_barang')->where('id_transfer', $transfer->id_transfer)->update([
                    'id_cabang_asal' => $idTokoAsal,
                    'id_lokasi_asal' => $idLokAsal,
                    'id_cabang_tujuan' => $idTokoTujuan,
                    'id_lokasi_tujuan' => $idLokTujuan,
                    'lokasi_asal' => $transfer->lokasi_asal,
                    'lokasi_tujuan' => $transfer->lokasi_tujuan,
                    'jumlah_kirim' => $total,
                    'status' => 'Dalam Pengiriman',
                    'tanggal_kirim' => today(),
                    'waktu_kirim' => now(),
                    'id_petugas_pengirim' => $validUser,
                    'catatan' => !empty($validated['catatan']) ? ($transfer->catatan ? $transfer->catatan . ' | ' . $validated['catatan'] : $validated['catatan']) : $transfer->catatan,
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', "Transfer {$idTransfer} berhasil dikirim. Stok lokasi asal telah dipotong dan status berubah menjadi Dalam Pengiriman.");
        } catch (Exception $e) {
            return back()->withErrors(['pengiriman' => $e->getMessage()]);
        }
    }

    public function terimaTransfer(Request $request, $idTransfer)
    {
        try {
            DB::transaction(function () use ($request, $idTransfer) {
                $transfer = DB::table('transfer_barang')
                    ->where('id_transfer', $idTransfer)
                    ->lockForUpdate()
                    ->first();

                if (!$transfer) {
                    throw new Exception('Data transfer tidak ditemukan.');
                }

                if ($request->has('total_kirim') && $request->integer('total_kirim') !== (int) $transfer->jumlah_kirim) {
                    throw new Exception('Ada pengiriman baru. Buka ulang detail sebelum menerima barang.');
                }
                if ($transfer->status !== 'Dalam Pengiriman') {
                    throw new Exception('Hanya transfer dengan status Dalam Pengiriman yang dapat diterima. Transfer ini sudah diselesaikan.');
                }

                $validated = $request->validate([
                    'jumlah_terima_layak' => "required|integer|min:0|max:{$transfer->jumlah_kirim}",
                    'jumlah_rusak' => 'nullable|integer|min:0',
                    'jumlah_kurang' => 'nullable|integer|min:0',
                    'id_lokasi_tujuan' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
                    'catatan' => 'nullable|string|max:255',
                ]);

                $layak = (int) $validated['jumlah_terima_layak'];
                $rusak = (int) ($validated['jumlah_rusak'] ?? 0);
                $kurang = (int) ($validated['jumlah_kurang'] ?? 0);

                $totalPertanggungjawaban = $layak + $rusak + $kurang;
                if ($totalPertanggungjawaban > $transfer->jumlah_kirim) {
                    throw new Exception("Total pertanggungjawaban fisik ({$totalPertanggungjawaban}) melebihi jumlah yang dikirim ({$transfer->jumlah_kirim} unit).");
                }

                if ($totalPertanggungjawaban < $transfer->jumlah_kirim) {
                    $kurang += ($transfer->jumlah_kirim - $totalPertanggungjawaban);
                }

                $selisih = $transfer->jumlah_kirim - $layak;
                $hasSelisih = ($selisih > 0);

                $idTokoTujuan = $transfer->id_cabang_tujuan ?: InventoryService::resolveIdToko($transfer->lokasi_tujuan);
                $idLokTujuan = $validated['id_lokasi_tujuan'] ?? $transfer->id_lokasi_tujuan ?? InventoryService::resolveDefaultLokasiPenyimpanan($idTokoTujuan)?->id_lokasi;

                $userId = Auth::user()?->id_pengguna;
                $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

                if ($layak > 0) {
                    InventoryService::adjustStock(
                        idBarang: $transfer->id_barang,
                        idToko: $idTokoTujuan,
                        qtyDelta: $layak,
                        jenisMutasi: 'Transfer Masuk',
                        rujukanTransaksi: $transfer->id_transfer,
                        keterangan: "Penerimaan transfer {$transfer->id_transfer}. Layak: {$layak}" . ($hasSelisih ? " (Terdapat selisih: Rusak {$rusak}, Kurang {$kurang})" : ''),
                        lokasiAsal: $transfer->lokasi_asal,
                        lokasiTujuan: $transfer->lokasi_tujuan,
                        idPengguna: $validUser,
                        idLokasiPenyimpanan: $idLokTujuan,
                        idLokasiTujuan: $idLokTujuan,
                        idTransfer: $transfer->id_transfer,
                        kunciIdempotensi: "TRF-TERIMA-{$transfer->id_transfer}-{$idLokTujuan}"
                    );
                }

                $statusFinal = $hasSelisih ? 'Diterima Berselisih' : 'Selesai';
                $statusSelisih = $hasSelisih ? 'menunggu_penyelesaian' : 'tidak_ada';

                DB::table('transfer_barang')->where('id_transfer', $transfer->id_transfer)->update([
                    'id_cabang_tujuan' => $idTokoTujuan,
                    'id_lokasi_tujuan' => $idLokTujuan,
                    'jumlah_terima' => $layak,
                    'jumlah_terima_layak' => $layak,
                    'jumlah_rusak' => $rusak,
                    'jumlah_kurang' => $kurang,
                    'selisih' => $selisih,
                    'status' => $statusFinal,
                    'status_selisih' => $statusSelisih,
                    'tanggal_terima' => date('Y-m-d'),
                    'waktu_terima' => now(),
                    'id_petugas_penerima' => $validUser,
                    'catatan' => !empty($validated['catatan']) ? ($transfer->catatan ? $transfer->catatan . ' | [Penerimaan: ' . $validated['catatan'] . ']' : '[Penerimaan: ' . $validated['catatan'] . ']') : $transfer->catatan,
                    'updated_at' => now(),
                ]);

                // Cek pengajuan kebutuhan
                $pengajuan = DB::table('pengajuan_kebutuhan')
                    ->where('id_transfer', $transfer->id_transfer)
                    ->where('status', 'dalam pemenuhan')
                    ->first();

                if ($pengajuan && !$hasSelisih) {
                    $poSelesai = !$pengajuan->jumlah_pembelian;
                    if ($pengajuan->id_pembelian) {
                        $po = DB::table('pembelian')->where('id_pembelian', $pengajuan->id_pembelian)->first();
                        $poSelesai = $po && in_array($po->status, ['diterima']);
                    }
                    if ($poSelesai) {
                        DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->update([
                            'status' => 'selesai',
                            'updated_at' => now(),
                        ]);
                    }
                }
            });

            return redirect()->back()->with('success', "Konfirmasi penerimaan transfer {$idTransfer} berhasil disimpan.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function selesaikanSelisih(Request $request, $idTransfer)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang menyelesaikan tindak lanjut selisih transfer.');
        }

        $validated = $request->validate([
            'tindakan_penyelesaian' => 'required|string|max:255',
            'alasan' => 'required|string|max:255',
        ]);

        $transfer = DB::table('transfer_barang')->where('id_transfer', $idTransfer)->first();
        if (!$transfer) {
            return redirect()->back()->with('error', 'Data transfer tidak ditemukan.');
        }

        if ($transfer->status_selisih !== 'menunggu_penyelesaian') {
            return redirect()->back()->with('error', 'Transfer ini tidak dalam status menunggu penyelesaian selisih.');
        }

        $catatanPenyelesaian = "Tindak lanjut selisih: {$validated['tindakan_penyelesaian']}. Alasan: {$validated['alasan']}.";

        DB::transaction(function () use ($idTransfer, $validated, $catatanPenyelesaian, $user) {
            $changed = DB::table('transfer_barang')->where('id_transfer', $idTransfer)->where('status_selisih', 'menunggu_penyelesaian')->update([
                'status' => 'Selesai',
                'status_selisih' => 'selesai',
                'penyelesaian_selisih' => $catatanPenyelesaian,
                'catatan_keputusan' => $validated['alasan'],
                'diselesaikan_oleh' => $user->username ?? 'Pemilik Toko',
                'id_pemutus_selisih' => $user->id_pengguna ?? null,
                'tanggal_selesai_selisih' => now(),
                'updated_at' => now(),
            ]);
            if (!$changed) {
                throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Selisih sudah diselesaikan.']);
            }
            KeputusanPemilik::catat('selisih', $idTransfer, 'selesai', $catatanPenyelesaian);
        });

        return redirect()->back()->with('success', "Selisih transfer {$idTransfer} telah diselesaikan oleh Pemilik dan dinyatakan Selesai.");
    }

    private function statusOpname(object $opname, ?string $statusKoreksi): string
    {
        // Catatan lama dapat memiliki status opname tanpa baris koreksi.
        if ($opname->status === 'Ditolak' || $statusKoreksi === 'ditolak') {
            return 'Ditolak';
        }
        if ((int) $opname->stok_fisik === (int) $opname->stok_sistem) {
            return 'Sesuai';
        }
        if ($opname->status === 'Perlu Hitung Ulang') {
            return $opname->status;
        }

        return match ($statusKoreksi) {
            'diterapkan' => 'Disesuaikan',
            'menunggu_persetujuan' => 'Menunggu Persetujuan',
            null => $opname->status === 'Menunggu Konfirmasi' ? 'Menunggu Persetujuan' : $opname->status,
            default => ucfirst(str_replace('_', ' ', $statusKoreksi)),
        };
    }

    public function simpanOpname(Request $request)
    {
        abort_unless(in_array($request->user()?->role, ['pemilik', 'admin', 'gudang'], true), 403);

        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'lokasi' => 'required|string',
            'id_lokasi' => 'nullable|string|exists:lokasi_penyimpanan,id_lokasi',
            'periode' => ['required', 'regex:/^\d{4}-(?:(?:0[1-9]|1[0-2])(?:-\d{2})?|W(?:0[1-9]|[1-4]\d|5[0-3]))$/'],
            'hitung_ulang' => 'nullable|integer|min:0',
            'stok_fisik' => 'required|integer|min:0',
            'hasil_penelusuran' => 'nullable|string|max:500',
            'alasan' => 'required|string|max:255',
        ]);

        $barang = DB::table('barang')->where('id_barang', $validated['id_barang'])->first();
        $idLokasi = $validated['id_lokasi'] ?? null;
        $idToko = $idLokasi
            ? DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->value('id_cabang')
            : InventoryService::resolveIdToko($validated['lokasi']);

        if (!$idLokasi) {
            $idLokasi = InventoryService::resolveDefaultLokasiPenyimpanan($idToko)?->id_lokasi;
        }

        $stokSistem = $idLokasi
            ? InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $idLokasi)
            : InventoryService::getStokLokasi($barang->id_barang, $idToko);

        $stokFisik = (int) $validated['stok_fisik'];
        $selisih = $stokFisik - $stokSistem;
        if ($selisih < 0) {
            $request->validate(['hitung_ulang' => 'required|integer|same:stok_fisik', 'hasil_penelusuran' => 'required|string|max:500'], [
                'hitung_ulang.same' => 'Hitungan berbeda. Periksa kembali jumlah fisik.',
                'hitung_ulang.required' => 'Hitung ulang stok yang kurang.',
                'hasil_penelusuran.required' => 'Catat hasil penelusuran kekurangan.',
            ]);
        }

        $idOpname = substr('OPN-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);
        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        DB::transaction(function () use ($idOpname, $barang, $validated, $idLokasi, $stokSistem, $stokFisik, $selisih, $validUser) {
            DB::table('stock_opname')->insert([
                'id_opname' => $idOpname,
                'nomor_opname' => $idOpname,
                'id_barang' => $barang->id_barang,
                'lokasi' => $validated['lokasi'],
                'id_lokasi' => $idLokasi,
                'periode' => $validated['periode'] ?? date('Y-m'),
                'stok_sistem' => $stokSistem,
                'stok_fisik' => $stokFisik,
                'selisih' => $selisih,
                'hasil_penelusuran' => $validated['hasil_penelusuran'] ?? null,
                'alasan' => $validated['alasan'],
                'status' => $selisih === 0 ? 'Sesuai' : 'Menunggu Konfirmasi',
                'id_petugas' => $validUser,
                'tanggal_opname' => now(),
                'waktu_hitung' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            if ($selisih !== 0) {
                DB::table('koreksi_persediaan')->insert([
                    'id_koreksi' => substr('KOR-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30),
                    'id_opname' => $idOpname,
                    'jumlah_koreksi' => $selisih,
                    'alasan' => $validated['alasan'],
                    'status' => 'menunggu_persetujuan',
                    'id_pengaju' => $validUser,
                    'waktu_pengajuan' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        if ($selisih === 0) {
            return redirect()->back()->with('success', "Stock opname {$idOpname} dicatat. Stok fisik sesuai dengan stok sistem.");
        }

        return redirect()->back()->with('success', "Penghitungan fisik stock opname {$idOpname} berhasil dicatat (Acuan Sistem: {$stokSistem}, Fisik: {$stokFisik}, Selisih: {$selisih}). Menunggu persetujuan koreksi oleh Pemilik.");
    }

    public function konfirmasiOpname(Request $request, $idOpname)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang mengonfirmasi koreksi stock opname.');
        }

        $validated = $request->validate([
            'keputusan' => 'required|in:setujui,tolak',
            'catatan' => 'nullable|string|max:255',
        ]);

        try {
            DB::transaction(function () use ($idOpname, $validated, $user) {
                $opname = DB::table('stock_opname')
                    ->where('id_opname', $idOpname)
                    ->lockForUpdate()
                    ->first();

                if (!$opname) {
                    throw new Exception('Data stock opname tidak ditemukan.');
                }

                $koreksi = DB::table('koreksi_persediaan')->where('id_opname', $idOpname)->lockForUpdate()->first();
                if ($this->statusOpname($opname, $koreksi?->status) !== 'Menunggu Persetujuan') {
                    throw new Exception('Tidak ada koreksi yang menunggu persetujuan untuk stock opname ini.');
                }

                if ($validated['keputusan'] === 'tolak') {
                    KeputusanPemilik::catat('opname', $idOpname, 'ditolak', $validated['catatan'] ?? null);
                    DB::table('stock_opname')->where('id_opname', $idOpname)->update([
                        'status' => 'Ditolak',
                        'dikonfirmasi_oleh' => $user->username ?? 'Pemilik Toko',
                        'tanggal_konfirmasi' => now(),
                        'alasan' => $opname->alasan . ' [DITOLAK: ' . ($validated['catatan'] ?? 'Koreksi ditolak') . ']',
                        'updated_at' => now(),
                    ]);

                    if ($koreksi) {
                        DB::table('koreksi_persediaan')->where('id_koreksi', $koreksi->id_koreksi)->update([
                            'status' => 'ditolak',
                            'catatan_keputusan' => $validated['catatan'] ?? 'Koreksi ditolak',
                            'id_pemutus' => $user->id_pengguna ?? null,
                            'waktu_keputusan' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                    return;
                }

                $idToko = $opname->id_lokasi
                    ? DB::table('lokasi_penyimpanan')->where('id_lokasi', $opname->id_lokasi)->value('id_cabang')
                    : InventoryService::resolveIdToko($opname->lokasi);
                $idLokasi = $opname->id_lokasi ?? InventoryService::resolveDefaultLokasiPenyimpanan($idToko)?->id_lokasi;

                $currentStock = $idLokasi
                    ? InventoryService::getStokByLokasiPenyimpanan($opname->id_barang, $idLokasi, lock: true)
                    : InventoryService::getStokLokasi($opname->id_barang, $idToko, lock: true);

                $tglOpname = Carbon::parse($opname->waktu_hitung ?? $opname->tanggal_opname);
                $hasInterveningMutasi = DB::table('mutasi_stok')
                    ->where('id_barang', $opname->id_barang)
                    ->when($idLokasi, fn ($q) => $q->where(function ($locations) use ($idLokasi) {
                        $locations->where('id_lokasi_asal', $idLokasi)
                            ->orWhere('id_lokasi_tujuan', $idLokasi)
                            ->orWhere(fn ($legacy) => $legacy->whereNull('id_lokasi_asal')->whereNull('id_lokasi_tujuan'));
                    }))
                    ->where(function ($q) use ($tglOpname) {
                        $q->where('created_at', '>', $tglOpname)
                          ->orWhere('tanggal_mutasi', '>', $tglOpname->format('Y-m-d'));
                    })
                    ->exists();

                if ($hasInterveningMutasi || $currentStock !== (int) $opname->stok_sistem) {
                    DB::table('stock_opname')->where('id_opname', $idOpname)->update([
                        'status' => 'Perlu Hitung Ulang',
                        'updated_at' => now(),
                    ]);

                    throw new Exception("Peringatan: Terdapat mutasi/pergerakan stok setelah acuan penghitungan dibuat ({$tglOpname->format('d/m/Y H:i')}). Stok sistem saat ini ({$currentStock}) berbeda dari acuan awal ({$opname->stok_sistem}). Mohon lakukan pemeriksaan dan penghitungan ulang fisik sebelum koreksi disetujui.");
                }

                $selisih = (int) $opname->selisih;
                $idKoreksi = $koreksi?->id_koreksi;

                if ($selisih !== 0) {
                    if (!$idKoreksi) {
                        $idKoreksi = substr('KOR-' . date('YmdHis') . '-' . strtoupper(Str::random(3)), 0, 30);
                        DB::table('koreksi_persediaan')->insert([
                            'id_koreksi' => $idKoreksi,
                            'id_opname' => $opname->id_opname,
                            'jumlah_koreksi' => $selisih,
                            'alasan' => $opname->alasan,
                            'status' => 'diterapkan',
                            'catatan_keputusan' => $validated['catatan'] ?? null,
                            'id_pengaju' => $opname->id_petugas,
                            'id_pemutus' => $user->id_pengguna ?? null,
                            'waktu_pengajuan' => $opname->waktu_hitung ?? $opname->tanggal_opname,
                            'waktu_keputusan' => now(),
                            'waktu_penerapan' => now(),
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    } else {
                        DB::table('koreksi_persediaan')->where('id_koreksi', $idKoreksi)->update([
                            'status' => 'diterapkan',
                            'catatan_keputusan' => $validated['catatan'] ?? null,
                            'id_pemutus' => $user->id_pengguna ?? null,
                            'waktu_keputusan' => now(),
                            'waktu_penerapan' => now(),
                            'updated_at' => now(),
                        ]);
                    }

                    InventoryService::adjustStock(
                        idBarang: $opname->id_barang,
                        idToko: $idToko,
                        qtyDelta: $selisih,
                        jenisMutasi: 'Koreksi Opname',
                        rujukanTransaksi: $opname->id_opname,
                        keterangan: "[Koreksi Opname {$opname->id_opname}] Stok sistem disesuaikan ke fisik ({$opname->stok_fisik}). Alasan: {$opname->alasan}" . (!empty($validated['catatan']) ? " | ACC: {$validated['catatan']}" : ''),
                        lokasiAsal: $selisih < 0 ? $opname->lokasi : 'Penyesuaian Fisik',
                        lokasiTujuan: $selisih > 0 ? $opname->lokasi : 'Selisih Opname',
                        idPengguna: $user->id_pengguna ?? null,
                        allowNegative: false,
                        idLokasiPenyimpanan: $idLokasi,
                        idKoreksi: $idKoreksi,
                        kunciIdempotensi: "OPN-KOREKSI-{$idKoreksi}"
                    );
                }

                KeputusanPemilik::catat('opname', $idOpname, 'disetujui', $validated['catatan'] ?? null);
                DB::table('stock_opname')->where('id_opname', $opname->id_opname)->update([
                    'status' => 'Disesuaikan',
                    'dikonfirmasi_oleh' => $user->username ?? 'Pemilik Toko',
                    'tanggal_konfirmasi' => now(),
                    'updated_at' => now(),
                ]);
            });

            if ($validated['keputusan'] === 'tolak') {
                return redirect()->back()->with('success', "Koreksi stock opname {$idOpname} telah ditolak.");
            }

            return redirect()->back()->with('success', "Konfirmasi koreksi opname {$idOpname} berhasil. Stok sistem telah disesuaikan dan riwayat mutasi baru tersimpan.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
