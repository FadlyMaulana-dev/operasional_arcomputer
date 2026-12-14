<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EstimasiServis extends Model
{
    protected $table = 'estimasi_servis';
    protected $primaryKey = 'id_estimasi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_estimasi', 'id_servis', 'nomor_versi', 'estimasi_waktu',
        'total_estimasi', 'status_estimasi', 'keputusan_pelanggan',
        'waktu_keputusan', 'id_teknisi',
    ];

    protected $casts = [
        'nomor_versi' => 'integer',
        'total_estimasi' => 'float',
        'waktu_keputusan' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function teknisi()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi', 'id_pengguna');
    }

    public function details()
    {
        return $this->hasMany(DetailEstimasiServis::class, 'id_estimasi', 'id_estimasi');
    }

    public function riwayatVerifikasi()
    {
        return $this->hasMany(RiwayatVerifikasiBiayaServis::class, 'id_estimasi', 'id_estimasi');
    }
}
