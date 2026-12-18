<?php

namespace App\Http\Controllers;

use App\Models\Barang;
use App\Models\Kategori;
use App\Models\MutasiStok;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use App\Services\InventoryService;

class BarangController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $kategoriId = $request->query('kategori');
        $statusActive = $request->query('status_active'); // 'semua', 'aktif', 'nonaktif'

        $query = DB::table('barang as b')
            ->leftJoin('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->select(
                'b.id_barang',
                'b.barcode',
                'b.nama_barang',
                'b.is_active',
                'b.merek',
                'b.tipe',
                'b.satuan',
                'b.spesifikasi',
                'k.id_kategori',
                'k.nama_kategori',
                'b.harga_beli',
                'b.harga_jual',
                'b.stok_gudang',
                'b.stok_toko',
                'b.total_stok',
                'b.stok_minimum',
                DB::raw("CASE WHEN b.total_stok <= COALESCE(b.stok_minimum, 5) THEN 'Stok Menipis' ELSE 'Aman' END AS status_stok")
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('b.id_barang', 'like', "%{$search}%")
                  ->orWhere('b.barcode', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('b.merek', 'like', "%{$search}%")
                  ->orWhere('b.tipe', 'like', "%{$search}%");
            });
        }

        if ($kategoriId) {
            $query->where('b.id_kategori', $kategoriId);
        }

        if ($statusActive === 'aktif') {
            $query->where('b.is_active', 1);
        } elseif ($statusActive === 'nonaktif') {
            $query->where('b.is_active', 0);
        }

        $barangs = $query->orderBy('b.nama_barang')->get();
        if ($id = $request->user()->id_cabang) {
            $stocks = DB::table('stok_per_toko')->where('id_toko', $id)->pluck('jumlah', 'id_barang');
            $minima = DB::table('batas_minimum_stok')->where('id_cabang', $id)->pluck('jumlah_minimum', 'id_barang');
            $pusat = $id === InventoryService::getGudangPusat()->id_toko;
            foreach ($barangs as $item) {
                $item->total_stok = (int) ($stocks[$item->id_barang] ?? 0);
                $item->stok_gudang = $pusat ? $item->total_stok : 0;
                $item->stok_toko = $pusat ? 0 : $item->total_stok;
                $item->stok_minimum = $minima[$item->id_barang] ?? $item->stok_minimum;
                $item->status_stok = $item->total_stok <= ($item->stok_minimum ?? 5) ? 'Stok Menipis' : 'Aman';
            }
        }
        $kategoriList = DB::table('kategori')->orderBy('nama_kategori')->get();

        return Inertia::render('barang/index', [
            'userBranch' => $request->user()->id_cabang,
            'barangs' => $barangs,
            'kategoriList' => $kategoriList,
            'filters' => [
                'search' => $search,
                'kategori' => $kategoriId,
                'status_active' => $statusActive ?? 'semua',
            ]
        ]);
    }

    private function barcode(string $id, ?string $input, bool $editing = false): string
    {
        $code = $input ?? $id;
        if (!preg_match('/^[\x20-\x7E]{1,50}$/D', $code)) {
            throw ValidationException::withMessages(['barcode' => 'Gunakan huruf Latin, angka atau simbol ASCII untuk Code 128.']);
        }

        // Kasir menerima ID dan barcode di kolom pencarian yang sama.
        $others = DB::table('barang')->when($editing, fn ($q) => $q->where('id_barang', '<>', $id));
        foreach (array_unique(['barcode' => $code, 'id_barang' => $id]) as $field => $value) {
            if ((clone $others)->where(function ($q) use ($value) {
                $q->whereRaw('LOWER(barcode) = LOWER(?)', [$value])
                    ->orWhereRaw('LOWER(id_barang) = LOWER(?)', [$value]);
            })->exists()) {
                throw ValidationException::withMessages([$field => "Kode $value sudah digunakan barang lain. Gunakan kode lain."]);
            }
        }

        return $code;
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|max:25|unique:barang,id_barang',
            'barcode' => 'nullable|string|max:50',
            'nama_barang' => 'required|string|max:100',
            'id_kategori' => 'nullable|string|max:25|exists:kategori,id_kategori',
            'merek' => 'nullable|string|max:50',
            'tipe' => 'nullable|string|max:50',
            'satuan' => 'nullable|string|max:30',
            'spesifikasi' => 'nullable|string',
            'harga_beli' => 'required|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'stok_gudang' => 'nullable|integer|min:0',
            'stok_minimum' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $validated['barcode'] = $this->barcode($validated['id_barang'], $validated['barcode'] ?? null);
        $stokGudang = (int) ($validated['stok_gudang'] ?? 0);
        $stokToko = 0;
        $totalStok = $stokGudang + $stokToko;
        $stokMin = in_array($request->user()->role, ['pemilik', 'admin'], true) ? (int) ($validated['stok_minimum'] ?? 5) : 5;

        DB::transaction(function () use ($validated, $stokGudang, $stokToko, $totalStok, $stokMin, $request) {
            DB::table('barang')->insert([
                'id_barang' => $validated['id_barang'],
                'barcode' => $validated['barcode'] ?? null,
                'nama_barang' => $validated['nama_barang'],
                'is_active' => $request->has('is_active') ? (bool)$request->is_active : true,
                'id_kategori' => $validated['id_kategori'] ?? null,
                'merek' => $validated['merek'] ?? null,
                'tipe' => $validated['tipe'] ?? null,
                'satuan' => $validated['satuan'] ?? 'Pcs',
                'spesifikasi' => $validated['spesifikasi'] ?? null,
                'harga_beli' => $validated['harga_beli'],
                'harga_jual' => $validated['harga_jual'],
                'stok_gudang' => $stokGudang,
                'stok_toko' => $stokToko,
                'total_stok' => $totalStok,
                'stok_minimum' => $stokMin
            ]);

            if ($stokGudang > 0) {
                InventoryService::adjustStock(
                    idBarang: $validated['id_barang'],
                    idToko: $request->user()->id_cabang ?? InventoryService::getGudangPusat()->id_toko,
                    qtyDelta: $stokGudang,
                    jenisMutasi: 'Masuk',
                    rujukanTransaksi: 'INIT-'.$validated['id_barang'],
                    keterangan: 'Stok awal pendaftaran barang',
                    lokasiAsal: 'Saldo Awal'
                );
            }
        });

        return redirect()->back()->with('success', 'Barang baru berhasil ditambahkan.');
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'barcode' => 'nullable|string|max:50',
            'nama_barang' => 'required|string|max:100',
            'id_kategori' => 'nullable|string|max:25|exists:kategori,id_kategori',
            'merek' => 'nullable|string|max:50',
            'tipe' => 'nullable|string|max:50',
            'satuan' => 'nullable|string|max:30',
            'spesifikasi' => 'nullable|string',
            'harga_beli' => 'required|numeric|min:0',
            'harga_jual' => 'required|numeric|min:0',
            'stok_minimum' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $current = DB::table('barang')->where('id_barang', $id)->firstOrFail();
        $input = $request->has('barcode') ? ($validated['barcode'] ?? null) : $current->barcode;
        DB::table('barang')->where('id_barang', $id)->update([
            'barcode' => $this->barcode($current->id_barang, $input, true),
            'nama_barang' => $validated['nama_barang'],
            'id_kategori' => $validated['id_kategori'] ?? null,
            'merek' => $validated['merek'] ?? null,
            'tipe' => $validated['tipe'] ?? null,
            'satuan' => $validated['satuan'] ?? 'Pcs',
            'spesifikasi' => $validated['spesifikasi'] ?? null,
            'harga_beli' => $validated['harga_beli'],
                'harga_jual' => $validated['harga_jual'],
            ...(in_array($request->user()->role, ['pemilik', 'admin'], true) ? ['stok_minimum' => $validated['stok_minimum'] ?? 5] : []),
            'is_active' => $request->has('is_active') ? (bool)$request->is_active : true,
        ]);

        return redirect()->back()->with('success', 'Data barang berhasil diperbarui.');
    }

    public function toggleActive($id)
    {
        $barang = DB::table('barang')->where('id_barang', $id)->first();
        if (!$barang) {
            return redirect()->back()->with('error', 'Barang tidak ditemukan.');
        }

        DB::table('barang')->where('id_barang', $id)->update([
            'is_active' => !$barang->is_active
        ]);

        $status = !$barang->is_active ? 'diaktifkan' : 'dinonaktifkan';
        return redirect()->back()->with('success', "Barang {$barang->nama_barang} berhasil {$status}.");
    }

    public function destroy($id)
    {
        $hasPenjualan = DB::table('detail_penjualan')->where('id_barang', $id)->exists();
        $hasPembelian = DB::table('detail_pembelian')->where('id_barang', $id)->exists();
        $hasMutasi = DB::table('mutasi_stok')->where('id_barang', $id)->exists();
        $hasTransfer = DB::table('transfer_barang')->where('id_barang', $id)->exists();
        $hasOpname = DB::table('stock_opname')->where('id_barang', $id)->exists();

        // Aturan: Barang yang sudah digunakan dalam transaksi dinonaktifkan tanpa menghapus riwayatnya
        if ($hasPenjualan || $hasPembelian || $hasMutasi || $hasTransfer || $hasOpname) {
            DB::table('barang')->where('id_barang', $id)->update(['is_active' => 0]);
            return redirect()->back()->with('success', 'Barang memiliki riwayat transaksi/mutasi, sehingga statusnya otomatis dinonaktifkan tanpa menghapus data riwayat transaksi.');
        }

        DB::table('barang')->where('id_barang', $id)->delete();
        return redirect()->back()->with('success', 'Barang berhasil dihapus secara permanen.');
    }
}
