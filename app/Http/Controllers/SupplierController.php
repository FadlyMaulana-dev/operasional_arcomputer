<?php

namespace App\Http\Controllers;

use App\Models\Supplier;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SupplierController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        $query = DB::table('supplier as s')
            ->select(
                's.id_supplier',
                's.nama_supplier',
                's.is_active',
                's.alamat',
                's.no_hp',
                DB::raw('(SELECT COUNT(*) FROM pembelian p WHERE p.id_supplier = s.id_supplier) as total_transaksi'),
                DB::raw('(SELECT COALESCE(SUM(p.total_pembelian), 0) FROM pembelian p WHERE p.id_supplier = s.id_supplier) as total_nominal_pembelian'),
                DB::raw('(SELECT MAX(p.tanggal_pembelian) FROM pembelian p WHERE p.id_supplier = s.id_supplier) as pembelian_terakhir')
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('s.nama_supplier', 'like', "%{$search}%")
                  ->orWhere('s.id_supplier', 'like', "%{$search}%")
                  ->orWhere('s.no_hp', 'like', "%{$search}%")
                  ->orWhere('s.alamat', 'like', "%{$search}%");
            });
        }

        $supplier = $query->orderBy('s.nama_supplier')->get();

        // Riwayat pembelian per supplier (5 pembelian terbaru)
        $riwayatPembelian = DB::table('pembelian as p')
            ->join('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->select('p.id_pembelian', 'p.id_supplier', 'p.tanggal_pembelian', 'p.total_pembelian', 'p.status')
            ->orderBy('p.tanggal_pembelian', 'desc')
            ->limit(50)
            ->get()
            ->groupBy('id_supplier');

        $supplierWithRiwayat = $supplier->map(function ($s) use ($riwayatPembelian) {
            $s->riwayat = $riwayatPembelian[$s->id_supplier] ?? [];
            return $s;
        });

        return Inertia::render('supplier/index', [
            'supplier' => $supplierWithRiwayat,
            'filters' => ['search' => $search]
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_supplier' => 'nullable|string|max:25|unique:supplier,id_supplier',
            'nama_supplier' => 'required|string|max:100',
            'no_hp' => 'nullable|string|max:20',
            'alamat' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $idSupplier = $validated['id_supplier'];
        if (!$idSupplier) {
            $last = DB::table('supplier')->where('id_supplier', 'like', 'SUP-%')->orderBy('id_supplier', 'desc')->first();
            if ($last) {
                $num = (int) substr($last->id_supplier, 4) + 1;
                $idSupplier = 'SUP-' . str_pad($num, 3, '0', STR_PAD_LEFT);
            } else {
                $idSupplier = 'SUP-001';
            }
        }

        DB::table('supplier')->insert([
            'id_supplier' => $idSupplier,
            'nama_supplier' => $validated['nama_supplier'],
            'is_active' => $request->has('is_active') ? (bool)$request->is_active : true,
            'no_hp' => $validated['no_hp'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Supplier berhasil ditambahkan.');
    }

    public function update(Request $request, $supplier)
    {
        $validated = $request->validate([
            'nama_supplier' => 'required|string|max:100',
            'no_hp' => 'nullable|string|max:20',
            'alamat' => 'nullable|string',
            'is_active' => 'required|boolean',
        ]);

        DB::table('supplier')->where('id_supplier', $supplier)->update([
            'nama_supplier' => $validated['nama_supplier'],
            'is_active' => $validated['is_active'],
            'no_hp' => $validated['no_hp'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Data supplier berhasil diperbarui.');
    }

    public function toggleActive($supplier)
    {
        $sup = DB::table('supplier')->where('id_supplier', $supplier)->first();
        if (!$sup) {
            return redirect()->back()->with('error', 'Supplier tidak ditemukan.');
        }

        DB::table('supplier')->where('id_supplier', $supplier)->update([
            'is_active' => !$sup->is_active
        ]);

        return redirect()->back()->with('success', 'Status aktif supplier berhasil diperbarui.');
    }

    public function destroy($supplier)
    {
        $hasPembelian = DB::table('pembelian')->where('id_supplier', $supplier)->exists();
        if ($hasPembelian) {
            DB::table('supplier')->where('id_supplier', $supplier)->update(['is_active' => 0]);
            return redirect()->back()->with('success', 'Supplier memiliki riwayat transaksi, sehingga statusnya dinonaktifkan.');
        }

        DB::table('supplier')->where('id_supplier', $supplier)->delete();
        return redirect()->back()->with('success', 'Supplier berhasil dihapus.');
    }
}
