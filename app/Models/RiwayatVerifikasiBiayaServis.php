<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RiwayatVerifikasiBiayaServis extends Model
{
    protected $table = 'riwayat_verifikasi_biaya_servis';
    protected $primaryKey = 'id_verifikasi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_verifikasi', 'id_servis', 'id_estimasi', 'jenis_peristiwa',
        'catatan_koreksi', 'biaya_akhir', 'id_petugas', 'waktu_peristiwa',
    ];

    protected $casts = [
        'biaya_akhir' => 'float',
        'waktu_peristiwa' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function estimasi()
    {
        return $this->belongsTo(EstimasiServis::class, 'id_estimasi', 'id_estimasi');
    }

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas', 'id_pengguna');
    }
}
