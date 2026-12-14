<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PelangganController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');

        $query = DB::table('pelanggan as p')
            ->select(
                'p.id_pelanggan',
                'p.nama_pelanggan',
                'p.no_hp',
                'p.email',
                'p.alamat',
                DB::raw('(SELECT COUNT(*) FROM perangkat_pelanggan pp WHERE pp.id_pelanggan = p.id_pelanggan) as total_perangkat'),
                DB::raw('(SELECT COUNT(*) FROM servis s WHERE s.id_pelanggan = p.id_pelanggan) as total_servis'),
                DB::raw('(SELECT COUNT(*) FROM penjualan pj WHERE pj.id_pelanggan = p.id_pelanggan) as total_transaksi')
            );

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('p.nama_pelanggan', 'like', "%{$search}%")
                  ->orWhere('p.id_pelanggan', 'like', "%{$search}%")
                  ->orWhere('p.no_hp', 'like', "%{$search}%")
                  ->orWhere('p.email', 'like', "%{$search}%");
            });
        }

        $pelanggan = $query->orderBy('p.nama_pelanggan')->get();

        $perangkats = DB::table('perangkat_pelanggan')
            ->orderBy('created_at', 'desc')
            ->get()
            ->groupBy('id_pelanggan');

        $pelangganWithPerangkat = $pelanggan->map(function ($p) use ($perangkats) {
            $p->perangkats = $perangkats[$p->id_pelanggan] ?? [];
            return $p;
        });

        return Inertia::render('pelanggan/index', [
            'pelanggan' => $pelangganWithPerangkat,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_pelanggan' => 'required|string|max:100',
            'no_hp' => 'nullable|string|max:15',
            'email' => 'nullable|email|max:100',
            'alamat' => 'nullable|string',
        ]);

        $idPelanggan = 'PLG-' . strtoupper(Str::random(6));

        DB::table('pelanggan')->insert([
            'id_pelanggan' => $idPelanggan,
            'nama_pelanggan' => $validated['nama_pelanggan'],
            'no_hp' => $validated['no_hp'] ?? null,
            'email' => $validated['email'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
        ]);

        return redirect()->back()->with('success', "Pelanggan {$validated['nama_pelanggan']} berhasil ditambahkan.");
    }

    public function update(Request $request, $idPelanggan)
    {
        $pelanggan = DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->first();
        if (!$pelanggan) {
            return redirect()->back()->with('error', 'Data pelanggan tidak ditemukan.');
        }

        $validated = $request->validate([
            'nama_pelanggan' => 'required|string|max:100',
            'no_hp' => 'nullable|string|max:15',
            'email' => 'nullable|email|max:100',
            'alamat' => 'nullable|string',
        ]);

        DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->update([
            'nama_pelanggan' => $validated['nama_pelanggan'],
            'no_hp' => $validated['no_hp'] ?? null,
            'email' => $validated['email'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Data pelanggan berhasil diperbarui.');
    }

    public function destroy($idPelanggan)
    {
        $hasRel = DB::table('servis')->where('id_pelanggan', $idPelanggan)->exists()
            || DB::table('penjualan')->where('id_pelanggan', $idPelanggan)->exists()
            || DB::table('perangkat_pelanggan')->where('id_pelanggan', $idPelanggan)->exists();

        if ($hasRel) {
            return redirect()->back()->with('error', 'Pelanggan tidak dapat dihapus karena memiliki riwayat perangkat, servis, atau transaksi.');
        }

        DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->delete();
        return redirect()->back()->with('success', 'Data pelanggan berhasil dihapus.');
    }

    public function storePerangkat(Request $request, $idPelanggan)
    {
        if (!DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->exists()) {
            return redirect()->back()->with('error', 'Pelanggan tidak ditemukan.');
        }

        $validated = $request->validate([
            'jenis_perangkat' => 'required|string|max:60',
            'merek' => 'nullable|string|max:60',
            'tipe' => 'nullable|string|max:80',
            'nomor_seri' => 'nullable|string|max:80',
        ]);

        $idPerangkat = 'DEV-' . date('Ymd') . '-' . strtoupper(Str::random(4));

        DB::table('perangkat_pelanggan')->insert([
            'id_perangkat' => substr($idPerangkat, 0, 30),
            'id_pelanggan' => $idPelanggan,
            'jenis_perangkat' => $validated['jenis_perangkat'],
            'merek' => $validated['merek'] ?? null,
            'tipe' => $validated['tipe'] ?? null,
            'nomor_seri' => $validated['nomor_seri'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Perangkat pelanggan berhasil didaftarkan.');
    }

    public function destroyPerangkat($idPerangkat)
    {
        if (DB::table('servis')->where('id_perangkat', $idPerangkat)->exists()) {
            return redirect()->back()->with('error', 'Perangkat tidak dapat dihapus karena sudah memiliki riwayat servis.');
        }

        DB::table('perangkat_pelanggan')->where('id_perangkat', $idPerangkat)->delete();
        return redirect()->back()->with('success', 'Perangkat pelanggan berhasil dihapus.');
    }
}
