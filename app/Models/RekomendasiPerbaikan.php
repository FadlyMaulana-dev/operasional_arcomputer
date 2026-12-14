<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RekomendasiPerbaikan extends Model
{
    protected $table = 'rekomendasi_perbaikan';
    protected $primaryKey = 'id_rekomendasi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_rekomendasi', 'id_pemeriksaan', 'uraian_rekomendasi',
        'pilihan_pelanggan', 'waktu_pilihan', 'catatan',
    ];

    protected $casts = [
        'waktu_pilihan' => 'datetime',
    ];

    public function pemeriksaan()
    {
        return $this->belongsTo(PemeriksaanServis::class, 'id_pemeriksaan', 'id_pemeriksaan');
    }

    public function detailEstimasis()
    {
        return $this->hasMany(DetailEstimasiServis::class, 'id_rekomendasi', 'id_rekomendasi');
    }

    public function tindakans()
    {
        return $this->hasMany(TindakanPerbaikan::class, 'id_rekomendasi', 'id_rekomendasi');
    }
}
