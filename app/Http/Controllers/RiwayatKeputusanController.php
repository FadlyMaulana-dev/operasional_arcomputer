<?php

namespace App\Http\Controllers;

use App\Models\KeputusanPemilik;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RiwayatKeputusanController extends Controller
{
    public function __invoke(Request $request): Response
    {
        abort_unless($request->user()->role === 'pemilik', 403);
        $filters = $request->validate([
            'jenis' => 'nullable|in:pengajuan,pembelian,transfer,selisih,opname',
            'keputusan' => 'nullable|in:disetujui,sebagian,ditolak,revisi,selesai',
            'cari' => 'nullable|string|max:100',
        ]);

        $rows = KeputusanPemilik::query()
            ->when($filters['jenis'] ?? null, fn ($q, $type) => $q->where('jenis', $type))
            ->when($filters['keputusan'] ?? null, fn ($q, $status) => $q->where('keputusan', $status))
            ->when($filters['cari'] ?? null, fn ($q, $term) => $q->where('referensi', 'like', "%{$term}%"))
            ->orderByDesc('waktu')->orderByDesc('id')->simplePaginate(15)->withQueryString();

        return Inertia::render('riwayat-keputusan', ['riwayat' => $rows, 'filters' => $filters]);
    }
}
