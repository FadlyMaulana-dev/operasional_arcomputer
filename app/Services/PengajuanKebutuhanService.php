<?php

namespace App\Services;

use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PengajuanKebutuhanService
{
    public static function aktifUntukStok(): \Illuminate\Database\Query\Builder
    {
        return DB::table('pengajuan_kebutuhan as pk')
            ->leftJoin('pembelian as po', 'po.id_pembelian', '=', 'pk.id_pembelian')
            ->whereIn('pk.status', ['diajukan', 'diperiksa', 'revisi', 'dalam pemenuhan'])
            ->where(function ($q) {
                $q->whereNull('po.status')->orWhereNotIn('po.status', ['ditolak', 'dibatalkan'])
                    ->orWhereNotNull('pk.id_transfer');
            });
    }

    public static function buat(array $validated): array
    {
        $prefix = 'REQ-' . date('Ymd');
        $lastReq = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', 'like', $prefix . '-%')->orderBy('id_pengajuan', 'desc')->first();
        $num = $lastReq ? ((int) substr($lastReq->id_pengajuan, -3) + 1) : 1;
        $idPengajuan = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $initialStatus = $validated['status'] ?? 'diajukan';
        $idCabangPemohon = $validated['id_cabang_pemohon'] ?? InventoryService::resolveIdToko($validated['lokasi_pemohon']);
        $userId = Auth::user()?->id_pengguna;
        $validUser = ($userId && DB::table('pengguna')->where('id_pengguna', $userId)->exists()) ? $userId : null;

        $idBaris = 'DPG-' . date('YmdHis') . '-' . strtoupper(Str::random(6));
        DB::transaction(function () use ($idBaris, $idPengajuan, $validated, $initialStatus, $idCabangPemohon, $validUser) {
            DB::table('pengajuan_kebutuhan')->insert([
                'id_pengajuan' => $idPengajuan,
                'nomor_pengajuan' => $idPengajuan,
                'versi_pengajuan' => 1,
                'id_barang' => $validated['id_barang'],
                'jumlah' => $validated['jumlah'],
                'jumlah_transfer' => 0,
                'jumlah_pembelian' => 0,
                'lokasi_pemohon' => $validated['lokasi_pemohon'],
                'id_cabang_pemohon' => $idCabangPemohon,
                'alasan' => $validated['alasan'],
                'id_pengguna' => $validUser,
                'id_pengaju' => $validUser,
                'tanggal_pengajuan' => date('Y-m-d'),
                'waktu_pengajuan' => now(),
                'status' => $initialStatus,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('detail_pengajuan_kebutuhan')->insert([
                'id_baris_pengajuan' => $idBaris,
                'id_pengajuan' => $idPengajuan,
                'id_barang' => $validated['id_barang'],
                'jumlah_diminta' => $validated['jumlah'],
                'alasan' => $validated['alasan'],
                'jumlah_disetujui' => 0,
                'jumlah_untuk_pembelian' => 0,
                'jumlah_untuk_transfer' => 0,
                'status_keputusan' => 'menunggu',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        return [$idPengajuan, $idBaris];
    }
}
