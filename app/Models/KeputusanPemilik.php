<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KeputusanPemilik extends Model
{
    protected $table = 'riwayat_keputusan_pemilik';

    public $timestamps = false;

    public static function catat(string $jenis, string $referensi, string $keputusan, ?string $catatan): void
    {
        $user = auth()->user();
        abort_unless($user?->role === 'pemilik', 403);

        static::query()->insert(compact('jenis', 'referensi', 'keputusan', 'catatan') + [
            'pelaku' => $user->username,
            'waktu' => now(),
        ]);
    }
}
