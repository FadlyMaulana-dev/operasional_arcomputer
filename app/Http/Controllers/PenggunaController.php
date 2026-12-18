<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PenggunaController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $roleFilter = $request->query('role', 'semua');

        $query = DB::table('pengguna')
            ->select('id_pengguna', 'username', 'role', 'id_cabang');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('username', 'like', "%{$search}%")
                  ->orWhere('id_pengguna', 'like', "%{$search}%")
                  ->orWhere('role', 'like', "%{$search}%");
            });
        }

        if ($roleFilter && $roleFilter !== 'semua') {
            $query->where('role', $roleFilter);
        }

        $penggunaList = $query->orderBy('id_pengguna')->get();

        return Inertia::render('pengguna/index', [
            'cabangList' => DB::table('toko')->where('is_active', 1)->pluck('nama_toko', 'id_toko'),
            'penggunaList' => $penggunaList,
            'userRole' => Auth::user()->role ?? 'gudang',
            'currentUserId' => Auth::user()->id_pengguna ?? null,
            'filters' => [
                'search' => $search,
                'role' => $roleFilter,
            ],
        ]);
    }

    public function store(Request $request)
    {
        abort_unless(in_array(Auth::user()?->role, ['pemilik', 'admin'], true), 403);

        abort_if(Auth::user()->role === 'admin' && $request->input('role') === 'pemilik', 403);
        $validated = $request->validate([
            'username' => 'required|string|max:50|unique:pengguna,username',
            'password' => 'required|string|min:6',
            'role' => 'required|in:pemilik,admin,gudang,penjualan,service',
            'id_cabang' => 'exclude_if:role,pemilik,admin|required|string|exists:toko,id_toko,is_active,1',
        ]);

        $last = DB::table('pengguna')->orderBy('id_pengguna', 'desc')->value('id_pengguna');
        $num = 1;
        if ($last && preg_match('/(\d+)$/', $last, $m)) {
            $num = ((int) $m[1]) + 1;
        }
        $idPengguna = 'USR-' . str_pad((string) $num, 3, '0', STR_PAD_LEFT);
        if (DB::table('pengguna')->where('id_pengguna', $idPengguna)->exists()) {
            $idPengguna = 'USR-' . strtoupper(Str::random(5));
        }

        DB::table('pengguna')->insert([
            'id_pengguna' => $idPengguna,
            'username' => strtolower(trim($validated['username'])),
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'id_cabang' => $validated['id_cabang'] ?? null,
        ]);

        return redirect()->back()->with('success', "Pengguna {$validated['username']} berhasil ditambahkan.");
    }

    public function update(Request $request, $idPengguna)
    {
        abort_unless(in_array(Auth::user()?->role, ['pemilik', 'admin'], true), 403);

        $pengguna = DB::table('pengguna')->where('id_pengguna', $idPengguna)->first();
        abort_if(Auth::user()->role === 'admin' && $pengguna?->role === 'pemilik', 403);
        if (!$pengguna) {
            return redirect()->back()->with('error', 'Data pengguna tidak ditemukan.');
        }

        abort_if(Auth::user()->role === 'admin' && $request->input('role') === 'pemilik', 403);
        $validated = $request->validate([
            'username' => "required|string|max:50|unique:pengguna,username,{$idPengguna},id_pengguna",
            'role' => 'required|in:pemilik,admin,gudang,penjualan,service',
            'id_cabang' => 'exclude_if:role,pemilik,admin|required|string|exists:toko,id_toko,is_active,1',
            'password' => 'nullable|string|min:6',
        ]);

        if (Auth::id() === $idPengguna && $validated['role'] !== Auth::user()->role) {
            return back()->withErrors(['role' => 'Peran akun sendiri tidak dapat diubah.']);
        }
        $update = [
            'username' => strtolower(trim($validated['username'])),
            'role' => $validated['role'],
            'id_cabang' => $validated['id_cabang'] ?? null,
        ];
        if (!empty($validated['password'])) {
            $update['password'] = Hash::make($validated['password']);
        }

        DB::transaction(function () use ($idPengguna, $pengguna, $update) {
            if ($pengguna->id_cabang !== $update['id_cabang'] || $pengguna->role !== $update['role']) {
                DB::table('notifikasi_operasional')->where('id_pengguna', $idPengguna)->delete();
            }
            DB::table('pengguna')->where('id_pengguna', $idPengguna)->update($update);
        });

        return redirect()->back()->with('success', "Akun {$validated['username']} berhasil diperbarui.");
    }

    public function destroy($idPengguna)
    {
        abort_unless(in_array(Auth::user()?->role, ['pemilik', 'admin'], true), 403);

        if (Auth::user()?->id_pengguna === $idPengguna) {
            return redirect()->back()->with('error', 'Tidak dapat menghapus akun yang sedang digunakan.');
        }

        $target = DB::table('pengguna')->where('id_pengguna', $idPengguna)->first();
        abort_if(Auth::user()->role === 'admin' && $target?->role === 'pemilik', 403);
        if (!$target) {
            return redirect()->back()->with('error', 'Pengguna tidak ditemukan.');
        }

        if ($target->role === 'pemilik' && DB::table('pengguna')->where('role', 'pemilik')->count() <= 1) {
            return redirect()->back()->with('error', 'Minimal harus ada 1 akun Pemilik aktif.');
        }

        DB::table('pengguna')->where('id_pengguna', $idPengguna)->delete();
        return redirect()->back()->with('success', "Akun {$target->username} berhasil dihapus.");
    }
}
