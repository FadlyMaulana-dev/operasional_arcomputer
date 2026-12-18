<?php

namespace App\Http\Controllers;

use App\Services\InventoryService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PenjualanController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $servisSearch = $request->query('servis_search');
        $tab = $request->query('tab', 'transaksi');

        $query = DB::table('penjualan as p')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('p.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 'p.id_pelanggan')
            ->leftJoin('toko as t', 't.id_toko', '=', 'p.id_cabang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', DB::raw('COALESCE(p.id_kasir, p.id_pengguna)'))
            ->leftJoin('ketentuan_diskon as kd', 'kd.id_diskon', '=', 'p.id_diskon')
            ->select(
                'p.*',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                't.nama_toko as nama_cabang',
                't.alamat as alamat_cabang',
                'u.username as nama_kasir',
                'kd.nama_diskon',
                'kd.jenis_diskon',
                'kd.nilai_diskon'
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('p.id_penjualan', 'like', "%{$search}%")
                  ->orWhere('p.nomor_transaksi', 'like', "%{$search}%")
                  ->orWhere('pl.nama_pelanggan', 'like', "%{$search}%")
                  ->orWhere('p.metode_pembayaran', 'like', "%{$search}%");
            });
        }

        $penjualan = $query->orderBy('p.tanggal_penjualan', 'DESC')
            ->orderBy('p.id_penjualan', 'DESC')
            ->get();

        $penjualanIds = $penjualan->pluck('id_penjualan');
        $detailsMap = DB::table('detail_penjualan as dp')
            ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
            ->leftJoin('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'dp.id_lokasi_asal')
            ->whereIn('dp.id_penjualan', $penjualanIds)
            ->select(
                'dp.*',
                'b.nama_barang',
                'b.barcode',
                'b.satuan',
                'lp.nama_lokasi as nama_lokasi_asal'
            )
            ->get()
            ->groupBy('id_penjualan');

        $penjualanWithDetail = $penjualan->map(function ($p) use ($detailsMap) {
            $p->items = $detailsMap[$p->id_penjualan] ?? [];
            return $p;
        });

        $diskonList = DB::table('ketentuan_diskon')
            ->orderBy('is_active', 'desc')
            ->orderBy('nama_diskon')
            ->get();

        $cabangList = DB::table('toko')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('id_toko', $id))->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko')->get();
        $lokasiPenyimpananList = DB::table('lokasi_penyimpanan as lp')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->where('lp.is_active', 1)
            ->select('lp.id_lokasi', 'lp.id_cabang', 'lp.kode_lokasi', 'lp.nama_lokasi', 't.nama_toko as nama_cabang')
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderBy('lp.nama_lokasi')
            ->get();

        $persediaanRows = DB::table('persediaan_lokasi as pl')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('lokasi_penyimpanan as lp', 'lp.id_lokasi', '=', 'pl.id_lokasi')
            ->select('pl.id_barang', 'pl.id_lokasi', 'lp.id_cabang', 'pl.jumlah_stok')
            ->get();

        $persediaanMap = $persediaanRows->groupBy('id_barang')
            ->map(fn ($rows) => $rows->pluck('jumlah_stok', 'id_lokasi'));

        $stokCabangMap = $persediaanRows->groupBy('id_barang')
            ->map(fn ($rows) => $rows->groupBy('id_cabang')->map(fn ($cRows) => (int) $cRows->sum('jumlah_stok')));

        $barangs = DB::table('barang')
            ->where('is_active', 1)
            ->select('id_barang', 'barcode', 'nama_barang', 'merek', 'tipe', 'satuan', 'harga_jual', 'total_stok')
            ->orderBy('nama_barang')
            ->get()
            ->map(function ($b) use ($persediaanMap, $stokCabangMap) {
                $b->stok_per_lokasi = $persediaanMap[$b->id_barang] ?? [];
                $b->total_stok = collect($b->stok_per_lokasi)->sum();
                $b->stok_per_cabang = $stokCabangMap[$b->id_barang] ?? [];
                return $b;
            });

        $pelanggans = DB::table('pelanggan')->orderBy('nama_pelanggan')->get();

        // FR-PJL-06: Daftar Tagihan Servis & Servis siap verifikasi/pembayaran di Kasir
        $tagihanServisQuery = DB::table('servis as s')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('s.id_cabang', $id))
            ->leftJoin('pelanggan as pl', 'pl.id_pelanggan', '=', 's.id_pelanggan')
            ->leftJoin('perangkat_pelanggan as pp', 'pp.id_perangkat', '=', 's.id_perangkat')
            ->leftJoin('toko as t', 't.id_toko', '=', 's.id_cabang')
            ->leftJoin('tagihan_servis as ts', 'ts.id_servis', '=', 's.id_servis')
            ->leftJoin('pembayaran_servis as ps', 'ps.id_tagihan_servis', '=', 'ts.id_tagihan_servis')
            ->select(
                's.id_servis',
                's.nomor_servis',
                's.tanggal_servis',
                's.status_servis',
                's.biaya_jasa as estimasi_jasa_awal',
                'pl.nama_pelanggan',
                'pl.no_hp as no_hp_pelanggan',
                'pp.jenis_perangkat',
                'pp.merek as merek_perangkat',
                'pp.tipe as tipe_perangkat',
                't.nama_toko as nama_cabang',
                'ts.id_tagihan_servis',
                'ts.biaya_jasa',
                'ts.biaya_sparepart',
                'ts.total_tagihan',
                'ts.status_tagihan',
                'ts.waktu_konfirmasi_biaya',
                'ps.id_pembayaran_servis',
                'ps.nomor_bukti',
                'ps.metode_pembayaran as metode_bayar_servis',
                'ps.nominal_pembayaran',
                'ps.jumlah_diterima as diterima_bayar_servis',
                'ps.kembalian as kembalian_bayar_servis',
                'ps.waktu_bayar'
            )
            ->where(function ($q) {
                $q->whereNotNull('ts.id_tagihan_servis')
                  ->orWhereIn('s.status_servis', ['Selesai Dikerjakan', 'Selesai', 'Siap Diserahkan']);
            });

        if ($servisSearch) {
            $tagihanServisQuery->where(function ($q) use ($servisSearch) {
                $q->where('s.id_servis', 'like', "%{$servisSearch}%")
                  ->orWhere('s.nomor_servis', 'like', "%{$servisSearch}%")
                  ->orWhere('pl.nama_pelanggan', 'like', "%{$servisSearch}%");
            });
        }

        $tagihanServisList = $tagihanServisQuery
            ->orderByRaw("CASE WHEN ts.status_tagihan = 'belum_dibayar' THEN 0 WHEN ts.id_tagihan_servis IS NULL THEN 1 ELSE 2 END")
            ->orderBy('s.tanggal_servis', 'desc')
            ->get();

        return Inertia::render('penjualan/index', [
            'penjualan' => $penjualanWithDetail,
            'diskonList' => $diskonList,
            'cabangList' => $cabangList,
            'lokasiPenyimpananList' => $lokasiPenyimpananList,
            'barangs' => $barangs,
            'pelanggans' => $pelanggans,
            'tagihanServisList' => $tagihanServisList,
            'userRole' => Auth::user()->role ?? 'penjualan',
            'filters' => [
                'search' => $search,
                'servis_search' => $servisSearch,
                'tab' => $tab,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_cabang' => 'required|string|exists:toko,id_toko',
            'id_pelanggan' => 'nullable|string|exists:pelanggan,id_pelanggan',
            'id_diskon' => 'nullable|string|exists:ketentuan_diskon,id_diskon',
            'metode_pembayaran' => 'required|string|max:30',
            'jumlah_diterima' => 'required|numeric|min:0',
            'items' => 'required|array|min:1',
            'items.*.id_barang' => 'required|string|exists:barang,id_barang',
            'items.*.id_lokasi_asal' => 'required|string|exists:lokasi_penyimpanan,id_lokasi',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_satuan' => 'nullable|numeric|min:0',
        ]);

        try {
            $idPenjualan = DB::transaction(function () use ($validated) {
                $user = Auth::user();
                $validUser = ($user && DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists()) ? $user->id_pengguna : null;

                $prefix = 'TRX-' . date('Ymd');
                $lastTrx = DB::table('penjualan')->where('id_penjualan', 'like', $prefix . '-%')->orderBy('id_penjualan', 'desc')->first();
                $num = $lastTrx ? ((int) substr($lastTrx->id_penjualan, -3) + 1) : 1;
                $idPenjualan = substr($prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT), 0, 25);

                $totalSebelumDiskon = 0;
                $preparedItems = [];

                // Agregasi kebutuhan stok per (id_barang, id_lokasi_asal) untuk cek ulang stok akurat jika ada baris sama
                $requestedPerLoc = [];

                foreach ($validated['items'] as $idx => $item) {
                    $lokasi = DB::table('lokasi_penyimpanan')->where('id_lokasi', $item['id_lokasi_asal'])->first();
                    if (!$lokasi || $lokasi->id_cabang !== $validated['id_cabang']) {
                        throw new \DomainException("Lokasi penyimpanan {$item['id_lokasi_asal']} tidak berada pada cabang yang dipilih.");
                    }

                    $barang = DB::table('barang')->where('id_barang', $item['id_barang'])->lockForUpdate()->first();
                    if (!$barang) {
                        throw new \DomainException("Barang {$item['id_barang']} tidak ditemukan.");
                    }

                    $qty = (int) $item['jumlah'];
                    $key = $barang->id_barang . '|' . $lokasi->id_lokasi;
                    $requestedPerLoc[$key] = ($requestedPerLoc[$key] ?? 0) + $qty;

                    $stokLokasi = InventoryService::getStokByLokasiPenyimpanan($barang->id_barang, $lokasi->id_lokasi, lock: true);
                    if ($requestedPerLoc[$key] > $stokLokasi) {
                        throw new \DomainException("Stok {$barang->nama_barang} di {$lokasi->nama_lokasi} tidak mencukupi (Tersedia: {$stokLokasi}, diminta: {$requestedPerLoc[$key]}).");
                    }

                    $harga = (float) $barang->harga_jual;
                    if (isset($item['harga_satuan']) && (float) $item['harga_satuan'] !== $harga) {
                        throw new \DomainException('Harga jual berubah. Muat ulang untuk menggunakan harga resmi.');
                    }
                    $subtotal = $harga * $qty;
                    $totalSebelumDiskon += $subtotal;

                    $preparedItems[] = [
                        'id_detail' => substr($idPenjualan . '-D' . str_pad($idx + 1, 2, '0', STR_PAD_LEFT), 0, 25),
                        'id_barang' => $barang->id_barang,
                        'nama_barang' => $barang->nama_barang,
                        'id_lokasi_asal' => $lokasi->id_lokasi,
                        'jumlah' => $qty,
                        'harga' => $harga,
                        'subtotal' => $subtotal,
                    ];
                }

                $nominalDiskon = 0;
                $idDiskon = !empty($validated['id_diskon']) ? $validated['id_diskon'] : null;
                if ($idDiskon) {
                    $diskon = DB::table('ketentuan_diskon')->where('id_diskon', $idDiskon)->where('is_active', 1)->first();
                    if (!$diskon) {
                        throw new \DomainException('Ketentuan diskon yang dipilih tidak aktif atau tidak ditemukan.');
                    }
                    if ($diskon->jenis_diskon === 'persentase') {
                        $nominalDiskon = round($totalSebelumDiskon * ((float) $diskon->nilai_diskon / 100), 2);
                    } else {
                        $nominalDiskon = (float) $diskon->nilai_diskon;
                    }
                    $nominalDiskon = min($totalSebelumDiskon, max(0, $nominalDiskon));
                }

                $totalBayar = max(0, $totalSebelumDiskon - $nominalDiskon);
                $jumlahDiterima = (float) $validated['jumlah_diterima'];

                if ($jumlahDiterima < $totalBayar) {
                    throw new \DomainException('Jumlah pembayaran yang diterima kurang dari total tagihan (Rp ' . number_format($totalBayar, 0, ',', '.') . ').');
                }

                $kembalian = $jumlahDiterima - $totalBayar;

                DB::table('penjualan')->insert([
                    'id_penjualan' => $idPenjualan,
                    'nomor_transaksi' => $idPenjualan,
                    'id_cabang' => $validated['id_cabang'],
                    'id_pelanggan' => !empty($validated['id_pelanggan']) ? $validated['id_pelanggan'] : null,
                    'id_pengguna' => $validUser,
                    'id_kasir' => $validUser,
                    'id_diskon' => $idDiskon,
                    'tanggal_penjualan' => date('Y-m-d'),
                    'total_sebelum_diskon' => $totalSebelumDiskon,
                    'nominal_diskon' => $nominalDiskon,
                    'total_bayar' => $totalBayar,
                    'metode_pembayaran' => $validated['metode_pembayaran'],
                    'jumlah_diterima' => $jumlahDiterima,
                    'kembalian' => $kembalian,
                    'status_pembayaran' => 'lunas',
                    'status_transaksi' => 'selesai',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                foreach ($preparedItems as $pItem) {
                    DB::table('detail_penjualan')->insert([
                        'id_detail_penjualan' => $pItem['id_detail'],
                        'id_penjualan' => $idPenjualan,
                        'id_barang' => $pItem['id_barang'],
                        'id_lokasi_asal' => $pItem['id_lokasi_asal'],
                        'jumlah' => $pItem['jumlah'],
                        'harga' => $pItem['harga'],
                        'subtotal' => $pItem['subtotal'],
                    ]);

                    InventoryService::adjustStock(
                        idBarang: $pItem['id_barang'],
                        idToko: $validated['id_cabang'],
                        qtyDelta: -$pItem['jumlah'],
                        jenisMutasi: 'Penjualan',
                        rujukanTransaksi: $idPenjualan,
                        keterangan: "Penjualan {$idPenjualan} ({$pItem['nama_barang']} x {$pItem['jumlah']})",
                        idPengguna: $validUser,
                        allowNegative: false,
                        idLokasiPenyimpanan: $pItem['id_lokasi_asal'],
                        idLokasiAsal: $pItem['id_lokasi_asal'],
                        idDetailPenjualan: $pItem['id_detail'],
                        kunciIdempotensi: "SLS-{$pItem['id_detail']}-{$pItem['id_lokasi_asal']}"
                    );
                }

                return $idPenjualan;
            });

            return redirect()->back()->with('success', "Transaksi penjualan {$idPenjualan} berhasil disimpan dan stok telah diperbarui.");
        } catch (\DomainException $e) {
            return back()->withErrors(['transaksi' => $e->getMessage()]);
        } catch (Exception $e) {
            report($e);
            return back()->withErrors(['transaksi' => 'Transaksi gagal disimpan. Periksa kembali data penjualan.']);
        }
    }

    /**
     * FR-PJL-03: Tambah ketentuan diskon hanya oleh Pemilik.
     */
    public function storeDiskon(Request $request)
    {
        $user = Auth::user();
        if (!$user || !in_array($user->role, ['pemilik', 'admin'], true)) {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang menambah atau mengubah ketentuan diskon.');
        }

        $validated = $request->validate([
            'nama_diskon' => 'required|string|max:100',
            'jenis_diskon' => 'required|in:persentase,nominal',
            'nilai_diskon' => 'required|numeric|min:0',
        ]);

        if ($validated['jenis_diskon'] === 'persentase' && $validated['nilai_diskon'] > 100) {
            return redirect()->back()->with('error', 'Persentase diskon tidak boleh lebih dari 100%.');
        }

        $validUser = DB::table('pengguna')->where('id_pengguna', $user->id_pengguna)->exists() ? $user->id_pengguna : null;

        DB::table('ketentuan_diskon')->insert([
            'id_diskon' => 'DSC-' . strtoupper(Str::random(6)),
            'nama_diskon' => $validated['nama_diskon'],
            'jenis_diskon' => $validated['jenis_diskon'],
            'nilai_diskon' => $validated['nilai_diskon'],
            'is_active' => true,
            'ditetapkan_oleh' => $validUser,
            'waktu_penetapan' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Ketentuan diskon baru berhasil ditambahkan.');
    }

    /**
     * FR-PJL-03: Ubah status aktif diskon hanya oleh Pemilik.
     */
    public function toggleDiskon($idDiskon)
    {
        $user = Auth::user();
        if (!$user || !in_array($user->role, ['pemilik', 'admin'], true)) {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang mengubah status ketentuan diskon.');
        }

        $diskon = DB::table('ketentuan_diskon')->where('id_diskon', $idDiskon)->first();
        if (!$diskon) {
            return redirect()->back()->with('error', 'Ketentuan diskon tidak ditemukan.');
        }

        DB::table('ketentuan_diskon')->where('id_diskon', $idDiskon)->update([
            'is_active' => !$diskon->is_active,
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Status ketentuan diskon berhasil diubah.');
    }
}
