<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotifikasiController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate(['limit' => 'sometimes|integer|min:1|max:100']);
        $query = DB::table('notifikasi_operasional')->where('id_pengguna', $request->user()->id_pengguna);
        $limit = $data['limit'] ?? 15;
        $rows = (clone $query)->orderByDesc('id')->limit($limit + 1)
            ->get(['id', 'modul', 'pelaku', 'pesan', 'created_at', 'dibaca_at']);

        return response()->json([
            'items' => $rows->take($limit)->values(),
            'unread' => $query->whereNull('dibaca_at')->count(),
            'more' => $rows->count() > $limit,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function baca(Request $request)
    {
        $data = $request->validate([
            'id' => 'required|integer|min:1',
            'semua' => 'sometimes|boolean',
        ]);
        $query = DB::table('notifikasi_operasional')->where('id_pengguna', $request->user()->id_pengguna);
        abort_unless((clone $query)->where('id', $data['id'])->exists(), 404);
        // Notifikasi yang baru tiba setelah panel dibuka tetap belum dibaca.
        $query->where('id', $request->boolean('semua') ? '<=' : '=', $data['id'])
            ->whereNull('dibaca_at')->update(['dibaca_at' => now()]);

        return response()->noContent();
    }
}
