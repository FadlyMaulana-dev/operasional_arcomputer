<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class LokasiController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        $query = DB::table('toko as t')
            ->select(
                't.id_toko',
                't.nama_toko',
                't.jenis_lokasi',
                't.is_pusat',
                't.alamat',
                't.is_active',
                DB::raw('(SELECT COUNT(DISTINCT s.id_barang) FROM stok_per_toko s WHERE s.id_toko = t.id_toko AND s.jumlah > 0) as total_item_stok'),
                DB::raw('(SELECT COALESCE(SUM(s.jumlah), 0) FROM stok_per_toko s WHERE s.id_toko = t.id_toko) as total_unit_stok')
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('t.nama_toko', 'like', "%{$search}%")
                  ->orWhere('t.id_toko', 'like', "%{$search}%")
                  ->orWhere('t.jenis_lokasi', 'like', "%{$search}%")
                  ->orWhere('t.alamat', 'like', "%{$search}%");
            });
        }

        $lokasiList = $query->orderBy('t.is_pusat', 'desc')->orderBy('t.nama_toko', 'asc')->get();

        return Inertia::render('lokasi/index', [
            'lokasiList' => $lokasiList,
            'userRole' => Auth::user()->role ?? 'gudang',
            'filters' => [
                'search' => $search
            ]
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_toko' => 'required|string|max:25|unique:toko,id_toko',
            'nama_toko' => 'required|string|max:50',
            'jenis_lokasi' => 'required|string|max:30',
            'is_pusat' => 'nullable|boolean',
            'alamat' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $isPusat = (bool)($validated['is_pusat'] ?? false);

        DB::transaction(function () use ($validated, $isPusat, $request) {
            if ($isPusat) {
                DB::table('toko')->update(['is_pusat' => false]);
            }

            DB::table('toko')->insert([
                'id_toko' => strtoupper(trim($validated['id_toko'])),
                'nama_toko' => $validated['nama_toko'],
                'jenis_lokasi' => $validated['jenis_lokasi'],
                'is_pusat' => $isPusat,
                'alamat' => $validated['alamat'] ?? null,
                'is_active' => $request->has('is_active') ? (bool)$request->is_active : true,
            ]);
        });

        return redirect()->back()->with('success', 'Lokasi penyimpanan berhasil ditambahkan.');
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'nama_toko' => 'required|string|max:50',
            'jenis_lokasi' => 'required|string|max:30',
            'is_pusat' => 'nullable|boolean',
            'alamat' => 'nullable|string',
            'is_active' => 'required|boolean',
        ]);

        $isPusat = (bool)($validated['is_pusat'] ?? false);

        DB::transaction(function () use ($id, $validated, $isPusat) {
            if ($isPusat) {
                DB::table('toko')->where('id_toko', '!=', $id)->update(['is_pusat' => false]);
            }

            DB::table('toko')->where('id_toko', $id)->update([
                'nama_toko' => $validated['nama_toko'],
                'jenis_lokasi' => $validated['jenis_lokasi'],
                'is_pusat' => $isPusat,
                'alamat' => $validated['alamat'] ?? null,
                'is_active' => $validated['is_active'],
            ]);
        });

        return redirect()->back()->with('success', 'Data lokasi penyimpanan berhasil diperbarui.');
    }

    /**
     * Menetapkan lokasi ini sebagai Gudang Pusat / Sumber Utama
     */
    public function setPusat($id)
    {
        $toko = DB::table('toko')->where('id_toko', $id)->first();
        if (!$toko) {
            return redirect()->back()->with('error', 'Lokasi tidak ditemukan.');
        }

        DB::transaction(function () use ($id) {
            DB::table('toko')->update(['is_pusat' => false]);
            DB::table('toko')->where('id_toko', $id)->update([
                'is_pusat' => true,
                'is_active' => true
            ]);
        });

        return redirect()->back()->with('success', "Lokasi {$toko->nama_toko} berhasil ditetapkan sebagai Gudang Pusat.");
    }

    public function toggleActive($id)
    {
        $lokasi = DB::table('toko')->where('id_toko', $id)->first();
        if (!$lokasi) {
            return redirect()->back()->with('error', 'Lokasi tidak ditemukan.');
        }

        if ($lokasi->is_pusat && $lokasi->is_active) {
            return redirect()->back()->with('error', 'Gudang Pusat tidak dapat dinonaktifkan. Tetapkan lokasi lain sebagai pusat terlebih dahulu.');
        }

        DB::table('toko')->where('id_toko', $id)->update([
            'is_active' => !$lokasi->is_active
        ]);

        return redirect()->back()->with('success', 'Status aktif lokasi berhasil diubah.');
    }
}
