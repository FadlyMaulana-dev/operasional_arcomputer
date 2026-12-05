<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class PembelianController extends Controller
{
    public function index(Request $request)
    {
        $statusFilter = $request->query('status');
        $search = $request->query('search');

        $query = DB::table('pembelian as p')
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'p.id_pengguna')
            ->select(
                'p.id_pembelian',
                'p.tanggal_pembelian',
                'p.id_supplier',
                's.nama_supplier',
                'p.id_pengguna',
                'u.username as diajukan_oleh',
                'p.total_pembelian',
                'p.status',
                'p.catatan'
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('p.id_pembelian', 'like', "%{$search}%")
                  ->orWhere('s.nama_supplier', 'like', "%{$search}%")
                  ->orWhere('u.username', 'like', "%{$search}%");
            });
        }

        if ($statusFilter && $statusFilter !== 'semua') {
            $query->where('p.status', $statusFilter);
        }

        $pembelian = $query->orderBy('p.tanggal_pembelian', 'DESC')
            ->orderBy('p.id_pembelian', 'DESC')
            ->get();

        // Ambil detail items untuk setiap pembelian
        $pembelianIds = $pembelian->pluck('id_pembelian');
        $detailItems = DB::table('detail_pembelian as dp')
            ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
            ->whereIn('dp.id_pembelian', $pembelianIds)
            ->select('dp.id_pembelian', 'dp.id_barang', 'b.nama_barang', 'dp.jumlah', 'dp.harga_beli', 'dp.subtotal')
            ->get()
            ->groupBy('id_pembelian');

        $pembelianWithDetail = $pembelian->map(function ($p) use ($detailItems) {
            $p->items = $detailItems[$p->id_pembelian] ?? [];
            return $p;
        });

        // Supplier list and Barang list for form modal
        $suppliers = DB::table('supplier')->select('id_supplier', 'nama_supplier')->orderBy('nama_supplier')->get();
        $barangs = DB::table('barang')
            ->select('id_barang', 'nama_barang', 'harga_beli', 'stok_gudang', 'stok_minimum')
            ->orderBy('nama_barang')
            ->get();

        return Inertia::render('pembelian/index', [
            'pembelian' => $pembelianWithDetail,
            'suppliers' => $suppliers,
            'barangs' => $barangs,
            'userRole' => Auth::user()->role ?? 'pemilik',
            'filters' => [
                'status' => $statusFilter ?? 'semua',
                'search' => $search
            ]
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_supplier' => 'required|string|exists:supplier,id_supplier',
            'tanggal_pembelian' => 'required|date',
            'catatan' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.id_barang' => 'required|string|exists:barang,id_barang',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_beli' => 'required|numeric|min:0',
        ]);

        $user = Auth::user();
        $idPengguna = $user ? $user->id_pengguna : 'USR-001';

        // Auto ID Pembelian: PO-YYYYMMDD-XXX
        $todayPrefix = 'PO-' . date('Ymd');
        $lastPo = DB::table('pembelian')->where('id_pembelian', 'like', $todayPrefix . '-%')->orderBy('id_pembelian', 'desc')->first();
        if ($lastPo) {
            $lastNum = (int) substr($lastPo->id_pembelian, -3);
            $poId = $todayPrefix . '-' . str_pad($lastNum + 1, 3, '0', STR_PAD_LEFT);
        } else {
            $poId = $todayPrefix . '-001';
        }

        $totalPembelian = 0;
        foreach ($validated['items'] as $item) {
            $totalPembelian += ($item['jumlah'] * $item['harga_beli']);
        }

        // Jika diajukan oleh pemilik, bisa langsung disetujui, jika diajukan staf gudang statusnya menunggu_persetujuan
        $initialStatus = ($user && $user->role === 'pemilik') ? 'disetujui' : 'menunggu_persetujuan';

        DB::transaction(function () use ($poId, $validated, $idPengguna, $totalPembelian, $initialStatus) {
            DB::table('pembelian')->insert([
                'id_pembelian' => $poId,
                'id_supplier' => $validated['id_supplier'],
                'id_pengguna' => $idPengguna,
                'tanggal_pembelian' => $validated['tanggal_pembelian'],
                'total_pembelian' => $totalPembelian,
                'status' => $initialStatus,
                'catatan' => $validated['catatan'] ?? null,
            ]);

            $index = 1;
            foreach ($validated['items'] as $item) {
                $detailId = substr($poId . '-D' . str_pad($index++, 2, '0', STR_PAD_LEFT), 0, 25);
                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => $detailId,
                    'id_pembelian' => $poId,
                    'id_barang' => $item['id_barang'],
                    'jumlah' => $item['jumlah'],
                    'harga_beli' => $item['harga_beli'],
                    'subtotal' => $item['jumlah'] * $item['harga_beli']
                ]);
            }
        });

        $msg = $initialStatus === 'disetujui'
            ? 'Pengadaan barang berhasil dibuat dengan status disetujui.'
            : 'Usulan pembelian barang berhasil diajukan dan menunggu persetujuan pemilik.';

        return redirect()->back()->with('success', $msg);
    }

    public function approve(Request $request, $pembelian)
    {
        $user = Auth::user();
        if ($user && $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Hanya Pemilik yang berwenang memberikan persetujuan pembelian.');
        }

        $validated = $request->validate([
            'status' => 'required|in:disetujui,ditolak',
            'catatan' => 'nullable|string|max:255'
        ]);

        $po = DB::table('pembelian')->where('id_pembelian', $pembelian)->first();
        if (!$po) {
            return redirect()->back()->with('error', 'Data pembelian tidak ditemukan.');
        }

        if ($po->status === 'diterima') {
            return redirect()->back()->with('error', 'Pembelian sudah selesai dan tidak dapat diubah status persetujuannya.');
        }

        DB::table('pembelian')->where('id_pembelian', $pembelian)->update([
            'status' => $validated['status'],
            'catatan' => $validated['catatan'] ? ($po->catatan ? $po->catatan . ' | ' . $validated['catatan'] : $validated['catatan']) : $po->catatan
        ]);

        $statusLabel = $validated['status'] === 'disetujui' ? 'disetujui' : 'ditolak';
        return redirect()->back()->with('success', "Pengajuan pembelian {$pembelian} telah {$statusLabel}.");
    }

    public function receive(Request $request, $pembelian)
    {
        $po = DB::table('pembelian')->where('id_pembelian', $pembelian)->first();
        if (!$po) {
            return redirect()->back()->with('error', 'Data pembelian tidak ditemukan.');
        }

        if ($po->status !== 'disetujui') {
            return redirect()->back()->with('error', 'Hanya pembelian berstatus disetujui yang dapat diterima.');
        }

        $supplier = DB::table('supplier')->where('id_supplier', $po->id_supplier)->first();
        $supplierName = $supplier ? $supplier->nama_supplier : 'Supplier';

        $items = DB::table('detail_pembelian')->where('id_pembelian', $pembelian)->get();

        DB::transaction(function () use ($pembelian, $items, $supplierName) {
            foreach ($items as $item) {
                // 1. Tambah stok gudang
                DB::table('barang')->where('id_barang', $item->id_barang)->increment('stok_gudang', $item->jumlah);

                // 2. Sinkronkan total stok
                $b = DB::table('barang')->where('id_barang', $item->id_barang)->first();
                DB::table('barang')->where('id_barang', $item->id_barang)->update([
                    'total_stok' => $b->stok_gudang + $b->stok_toko,
                    'harga_beli' => $item->harga_beli // update harga beli terkini
                ]);

                // 3. Catat ke mutasi stok
                $idMutasi = 'RCV-' . date('YmdHis') . '-' . strtoupper(Str::random(3));
                DB::table('mutasi_stok')->insert([
                    'id_mutasi' => substr($idMutasi, 0, 25),
                    'id_barang' => $item->id_barang,
                    'tanggal_mutasi' => date('Y-m-d'),
                    'jenis_mutasi' => 'Masuk',
                    'jumlah' => $item->jumlah,
                    'lokasi_asal' => $supplierName,
                    'lokasi_tujuan' => 'Gudang Utama',
                    'keterangan' => "Penerimaan fisik barang PO {$pembelian}"
                ]);
            }

            // 4. Ubah status pembelian menjadi 'diterima'
            DB::table('pembelian')->where('id_pembelian', $pembelian)->update([
                'status' => 'diterima'
            ]);
        });

        return redirect()->back()->with('success', "Penerimaan barang PO {$pembelian} berhasil dikonfirmasi. Stok gudang otomatis bertambah.");
    }
}
