<?php

namespace App\Http\Controllers;

use App\Models\Kategori;
use Illuminate\Validation\Rule;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class KategoriController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        $query = DB::table('kategori as k')
            ->select(
                'k.id_kategori',
                'k.nama_kategori',
                'k.deskripsi',
                DB::raw('COUNT(b.id_barang) AS jumlah_barang')
            )
            ->leftJoin('barang as b', 'b.id_kategori', '=', 'k.id_kategori');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('k.nama_kategori', 'like', "%{$search}%")
                  ->orWhere('k.id_kategori', 'like', "%{$search}%")
                  ->orWhere('k.deskripsi', 'like', "%{$search}%");
            });
        }

        $kategori = $query->groupBy('k.id_kategori', 'k.nama_kategori', 'k.deskripsi')
            ->orderBy('k.nama_kategori')
            ->get();

        return Inertia::render('kategori/index', [
            'kategori' => $kategori,
            'filters' => [
                'search' => $search
            ]
        ]);
    }

    private function validateKategori(Request $request, ?Kategori $kategori = null): array
    {
        $nama = Rule::unique('kategori', 'nama_kategori');
        if ($kategori) {
            $nama->ignore($kategori);
        }

        return $request->validate([
            'id_kategori' => $kategori ? 'exclude' : 'nullable|string|max:25|unique:kategori,id_kategori',
            'nama_kategori' => ['required', 'string', 'max:50', $nama],
            'deskripsi' => 'nullable|string|max:255',
        ], [
            'id_kategori.unique' => 'ID kategori sudah digunakan. Masukkan ID lain.',
            'nama_kategori.unique' => 'Nama kategori sudah ada. Gunakan nama lain.',
            'nama_kategori.required' => 'Nama kategori wajib diisi.',
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateKategori($request);
        $id = $validated['id_kategori'] ?? null;
        if (!$id) {
            $last = DB::table('kategori')->where('id_kategori', 'like', 'KAT-%')->orderBy('id_kategori', 'desc')->first();
            if ($last) {
                $num = (int) substr($last->id_kategori, 4) + 1;
                $id = 'KAT-' . str_pad($num, 3, '0', STR_PAD_LEFT);
            } else {
                $id = 'KAT-001';
            }
        }

        DB::table('kategori')->insert([
            'id_kategori' => $id,
            'nama_kategori' => $validated['nama_kategori'],
            'deskripsi' => $validated['deskripsi'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Kategori baru berhasil ditambahkan.');
    }

    public function update(Request $request, $id)
    {
        $validated = $this->validateKategori($request, Kategori::findOrFail($id));

        DB::table('kategori')->where('id_kategori', $id)->update([
            'nama_kategori' => $validated['nama_kategori'],
            'deskripsi' => $validated['deskripsi'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Kategori berhasil diperbarui.');
    }

    public function destroy($id)
    {
        $hasBarang = DB::table('barang')->where('id_kategori', $id)->exists();
        if ($hasBarang) {
            return redirect()->back()->with('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh produk/barang.');
        }

        DB::table('kategori')->where('id_kategori', $id)->delete();
        return redirect()->back()->with('success', 'Kategori berhasil dihapus.');
    }
}
