<?php

namespace App\Http\Controllers;

use App\Http\Requests\PelangganRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PelangganController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $branch = $request->user()->id_cabang;

        $query = DB::table('pelanggan as p')
            ->select(
                'p.id_pelanggan',
                'p.nama_pelanggan',
                'p.no_hp',
                'p.email',
                'p.alamat',
                DB::raw('(SELECT COUNT(*) FROM perangkat_pelanggan pp WHERE pp.id_pelanggan = p.id_pelanggan) as total_perangkat'),
            )
            ->selectSub(DB::table('servis')->selectRaw('COUNT(*)')->whereColumn('id_pelanggan', 'p.id_pelanggan')
                ->when($branch, fn ($q) => $q->where('id_cabang', $branch)), 'total_servis')
            ->selectSub(DB::table('penjualan')->selectRaw('COUNT(*)')->whereColumn('id_pelanggan', 'p.id_pelanggan')
                ->when($branch, fn ($q) => $q->where('id_cabang', $branch)), 'total_transaksi');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('p.nama_pelanggan', 'like', "%{$search}%")
                  ->orWhere('p.id_pelanggan', 'like', "%{$search}%")
                  ->orWhere('p.no_hp', 'like', "%{$search}%")
                  ->orWhere('p.email', 'like', "%{$search}%");
                $number = PelangganRequest::phone($search);
                if (ctype_digit($number) && strlen($number) >= 4) {
                    $suffix = str_starts_with($number, '08') ? substr($number, 1) : $number;
                    $q->orWhereRaw("REPLACE(REPLACE(p.no_hp, ' ', ''), '-', '') LIKE ?", ["%{$suffix}%"]);
                }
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

    public function show(Request $request, string $pelanggan)
    {
        $branch = $request->user()->id_cabang;
        $profile = DB::table('pelanggan')->where('id_pelanggan', $pelanggan)->firstOrFail();
        $devices = DB::table('perangkat_pelanggan')->where('id_pelanggan', $pelanggan)
            ->get(['id_perangkat', 'jenis_perangkat', 'merek', 'tipe', 'nomor_seri']);
        $sales = DB::table('penjualan as p')->leftJoin('toko as t', 't.id_toko', 'p.id_cabang')
            ->where('p.id_pelanggan', $pelanggan)
            ->when($branch, fn ($q) => $q->where('p.id_cabang', $branch))
            ->orderByDesc('p.tanggal_penjualan')
            ->get(['p.id_penjualan', 'p.nomor_transaksi', 'p.tanggal_penjualan', 'p.total_bayar',
                'p.status_transaksi', 'p.status_pembayaran', 't.nama_toko']);
        $items = DB::table('detail_penjualan as d')->leftJoin('barang as b', 'b.id_barang', 'd.id_barang')
            ->whereIn('d.id_penjualan', $sales->pluck('id_penjualan'))
            ->get(['d.id_penjualan', 'd.id_barang', 'b.nama_barang', 'd.jumlah'])->groupBy('id_penjualan');
        foreach ($sales as $sale) {
            $sale->items = $items->get($sale->id_penjualan, []);
        }
        $services = DB::table('servis as s')->leftJoin('toko as t', 't.id_toko', 's.id_cabang')
            ->where('s.id_pelanggan', $pelanggan)
            ->when($branch, fn ($q) => $q->where('s.id_cabang', $branch))
            ->select(['s.id_servis', 's.nomor_servis', 's.id_perangkat', 's.tanggal_servis',
                's.keluhan', 's.status_servis', 't.nama_toko'])
            ->selectSub(DB::table('tagihan_servis')->select('total_tagihan')
                ->whereColumn('id_servis', 's.id_servis')->latest()->limit(1), 'total_tagihan')
            ->orderByDesc('s.tanggal_servis')->get();

        return Inertia::render('pelanggan/show', compact('profile', 'devices', 'sales', 'services') + [
            'canOpenService' => $request->user()->role !== 'penjualan',
            'branchOnly' => (bool) $branch,
        ]);
    }

    public function store(PelangganRequest $request)
    {
        $validated = $request->validated();

        $idPelanggan = 'PLG-' . strtoupper(Str::random(6));

        DB::table('pelanggan')->insert([
            'id_pelanggan' => $idPelanggan,
            'nama_pelanggan' => $validated['nama_pelanggan'],
            'no_hp' => $validated['no_hp'] ?? null,
            'email' => $validated['email'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
        ]);

        return redirect('/pelanggan')->with('success', "Pelanggan {$validated['nama_pelanggan']} berhasil ditambahkan.");
    }

    public function update(PelangganRequest $request, $idPelanggan)
    {
        $pelanggan = DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->first();
        if (!$pelanggan) {
            return redirect()->back()->with('error', 'Data pelanggan tidak ditemukan.');
        }

        $validated = $request->validated();

        DB::table('pelanggan')->where('id_pelanggan', $idPelanggan)->update([
            'nama_pelanggan' => $validated['nama_pelanggan'],
            ...$request->safe()->only(['no_hp', 'email', 'alamat']),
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
