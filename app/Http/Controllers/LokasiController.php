<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class LokasiController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        $query = DB::table('toko as t')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('t.id_toko', $id))
            ->select(
                't.id_toko',
                't.kode_cabang',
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
                  ->orWhere('t.kode_cabang', 'like', "%{$search}%")
                  ->orWhere('t.jenis_lokasi', 'like', "%{$search}%")
                  ->orWhere('t.alamat', 'like', "%{$search}%");
            });
        }

        $lokasiList = $query->orderBy('t.is_pusat', 'desc')->orderBy('t.nama_toko', 'asc')->get();

        $penyimpananList = DB::table('lokasi_penyimpanan as lp')->when(auth()->user()->id_cabang, fn ($q, $id) => $q->where('lp.id_cabang', $id))
            ->join('toko as t', 't.id_toko', '=', 'lp.id_cabang')
            ->select(
                'lp.*',
                't.nama_toko as nama_cabang',
                't.is_pusat as cabang_is_pusat',
                DB::raw('(SELECT COALESCE(SUM(pl.jumlah_stok), 0) FROM persediaan_lokasi pl WHERE pl.id_lokasi = lp.id_lokasi) as total_unit_stok'),
                DB::raw('(SELECT COUNT(DISTINCT pl.id_barang) FROM persediaan_lokasi pl WHERE pl.id_lokasi = lp.id_lokasi AND pl.jumlah_stok > 0) as total_item_stok')
            )
            ->orderBy('t.is_pusat', 'desc')
            ->orderBy('t.nama_toko')
            ->orderBy('lp.kode_lokasi')
            ->get();

        return Inertia::render('lokasi/index', [
            'lokasiList' => $lokasiList,
            'penyimpananList' => $penyimpananList,
            'userRole' => Auth::user()->role ?? 'gudang',
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_toko' => 'required|string|max:25|unique:toko,id_toko',
            'kode_cabang' => 'nullable|string|max:30|unique:toko,kode_cabang',
            'nama_toko' => 'required|string|max:50',
            'jenis_lokasi' => 'required|string|max:30',
            'is_pusat' => 'nullable|boolean',
            'alamat' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $isPusat = (bool) ($validated['is_pusat'] ?? false);
        $idToko = strtoupper(trim($validated['id_toko']));
        $kodeCabang = strtoupper(trim($validated['kode_cabang'] ?? $idToko));

        DB::transaction(function () use ($validated, $isPusat, $idToko, $kodeCabang, $request) {
            if ($isPusat) {
                DB::table('toko')->update(['is_pusat' => false]);
            }

            $isActive = $request->has('is_active') ? (bool) $request->is_active : true;

            DB::table('toko')->insert([
                'id_toko' => $idToko,
                'kode_cabang' => $kodeCabang,
                'nama_toko' => $validated['nama_toko'],
                'jenis_lokasi' => $validated['jenis_lokasi'],
                'is_pusat' => $isPusat,
                'alamat' => $validated['alamat'] ?? null,
                'is_active' => $isActive,
            ]);

            // Otomatis buat lokasi penyimpanan default untuk cabang baru
            $idLokasi = 'LOC-' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $idToko), 0, 15)) . '-01';
            if (!DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->exists()) {
                DB::table('lokasi_penyimpanan')->insert([
                    'id_lokasi' => $idLokasi,
                    'id_cabang' => $idToko,
                    'kode_lokasi' => $isPusat ? 'GDG-UTAMA' : 'RAK-TOKO',
                    'nama_lokasi' => ($isPusat ? 'Gudang Utama ' : 'Area Toko ') . $validated['nama_toko'],
                    'jenis_lokasi' => $isPusat ? 'Gudang Utama' : 'Etalase & Rak Toko',
                    'area_rak' => 'Rak Utama',
                    'is_active' => $isActive,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        return redirect()->back()->with('success', 'Cabang & lokasi penyimpanan awal berhasil ditambahkan.');
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'kode_cabang' => "nullable|string|max:30|unique:toko,kode_cabang,{$id},id_toko",
            'nama_toko' => 'required|string|max:50',
            'jenis_lokasi' => 'required|string|max:30',
            'is_pusat' => 'nullable|boolean',
            'alamat' => 'nullable|string',
            'is_active' => 'required|boolean',
        ]);

        $isPusat = (bool) ($validated['is_pusat'] ?? false);

        DB::transaction(function () use ($id, $validated, $isPusat) {
            if ($isPusat) {
                DB::table('toko')->where('id_toko', '!=', $id)->update(['is_pusat' => false]);
            }

            $updateData = [
                'nama_toko' => $validated['nama_toko'],
                'jenis_lokasi' => $validated['jenis_lokasi'],
                'is_pusat' => $isPusat,
                'alamat' => $validated['alamat'] ?? null,
                'is_active' => $validated['is_active'],
            ];
            if (!empty($validated['kode_cabang'])) {
                $updateData['kode_cabang'] = strtoupper(trim($validated['kode_cabang']));
            }

            DB::table('toko')->where('id_toko', $id)->update($updateData);
        });

        return redirect()->back()->with('success', 'Data cabang berhasil diperbarui.');
    }

    public function setPusat($id)
    {
        $toko = DB::table('toko')->where('id_toko', $id)->first();
        if (!$toko) {
            return redirect()->back()->with('error', 'Cabang tidak ditemukan.');
        }

        DB::transaction(function () use ($id) {
            DB::table('toko')->update(['is_pusat' => false]);
            DB::table('toko')->where('id_toko', $id)->update([
                'is_pusat' => true,
                'is_active' => true,
            ]);
        });

        return redirect()->back()->with('success', "Cabang {$toko->nama_toko} berhasil ditetapkan sebagai Gudang Pusat.");
    }

    public function toggleActive($id)
    {
        $lokasi = DB::table('toko')->where('id_toko', $id)->first();
        if (!$lokasi) {
            return redirect()->back()->with('error', 'Cabang tidak ditemukan.');
        }

        if ($lokasi->is_pusat && $lokasi->is_active) {
            return redirect()->back()->with('error', 'Gudang Pusat tidak dapat dinonaktifkan. Tetapkan cabang lain sebagai pusat terlebih dahulu.');
        }

        DB::table('toko')->where('id_toko', $id)->update([
            'is_active' => !$lokasi->is_active,
        ]);

        return redirect()->back()->with('success', 'Status aktif cabang berhasil diubah.');
    }

    /**
     * Kelola Lokasi Penyimpanan (Gudang / Rak / Etalase) dalam suatu Cabang
     */
    public function storePenyimpanan(Request $request)
    {
        $validated = $request->validate([
            'id_cabang' => 'required|string|exists:toko,id_toko',
            'kode_lokasi' => 'required|string|max:30',
            'nama_lokasi' => 'required|string|max:100',
            'jenis_lokasi' => 'required|string|max:40',
            'area_rak' => 'nullable|string|max:80',
            'is_active' => 'nullable|boolean',
        ]);

        $kode = strtoupper(trim($validated['kode_lokasi']));
        $exists = DB::table('lokasi_penyimpanan')
            ->where('id_cabang', $validated['id_cabang'])
            ->where('kode_lokasi', $kode)
            ->exists();

        if ($exists) {
            return redirect()->back()->with('error', "Kode lokasi {$kode} sudah digunakan di cabang tersebut.");
        }

        $idLokasi = 'LOC-' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $validated['id_cabang'] . $kode), 0, 18)) . '-' . rand(10, 99);

        DB::table('lokasi_penyimpanan')->insert([
            'id_lokasi' => substr($idLokasi, 0, 30),
            'id_cabang' => $validated['id_cabang'],
            'kode_lokasi' => $kode,
            'nama_lokasi' => $validated['nama_lokasi'],
            'jenis_lokasi' => $validated['jenis_lokasi'],
            'area_rak' => $validated['area_rak'] ?? null,
            'is_active' => $request->has('is_active') ? (bool) $request->is_active : true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Lokasi penyimpanan baru berhasil ditambahkan.');
    }

    public function updatePenyimpanan(Request $request, $idLokasi)
    {
        $lokasi = DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->first();
        if (!$lokasi) {
            return redirect()->back()->with('error', 'Lokasi penyimpanan tidak ditemukan.');
        }

        $validated = $request->validate([
            'kode_lokasi' => 'required|string|max:30',
            'nama_lokasi' => 'required|string|max:100',
            'jenis_lokasi' => 'required|string|max:40',
            'area_rak' => 'nullable|string|max:80',
            'is_active' => 'required|boolean',
        ]);

        if (!$validated['is_active'] && DB::table('persediaan_lokasi')->where('id_lokasi', $idLokasi)->where('jumlah_stok', '>', 0)->exists()) {
            return back()->withErrors(['is_active' => 'Pindahkan stok sebelum menonaktifkan lokasi.']);
        }
        $kode = strtoupper(trim($validated['kode_lokasi']));
        $dup = DB::table('lokasi_penyimpanan')
            ->where('id_cabang', $lokasi->id_cabang)
            ->where('kode_lokasi', $kode)
            ->where('id_lokasi', '!=', $idLokasi)
            ->exists();

        if ($dup) {
            return redirect()->back()->with('error', "Kode lokasi {$kode} sudah digunakan di cabang ini.");
        }

        DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->update([
            'kode_lokasi' => $kode,
            'nama_lokasi' => $validated['nama_lokasi'],
            'jenis_lokasi' => $validated['jenis_lokasi'],
            'area_rak' => $validated['area_rak'] ?? null,
            'is_active' => $validated['is_active'],
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Lokasi penyimpanan berhasil diperbarui.');
    }

    public function togglePenyimpanan($idLokasi)
    {
        $lokasi = DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->first();
        if (!$lokasi) {
            return redirect()->back()->with('error', 'Lokasi penyimpanan tidak ditemukan.');
        }

        if ($lokasi->is_active && DB::table('persediaan_lokasi')->where('id_lokasi', $idLokasi)->where('jumlah_stok', '>', 0)->exists()) {
            return back()->withErrors(['is_active' => 'Pindahkan stok sebelum menonaktifkan lokasi.']);
        }
        DB::table('lokasi_penyimpanan')->where('id_lokasi', $idLokasi)->update([
            'is_active' => !$lokasi->is_active,
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Status lokasi penyimpanan berhasil diubah.');
    }
}
