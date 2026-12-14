<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TindakanPerbaikan extends Model
{
    protected $table = 'tindakan_perbaikan';
    protected $primaryKey = 'id_tindakan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_tindakan', 'id_servis', 'id_rekomendasi', 'jenis_tindakan',
        'uraian_tindakan', 'kendala', 'hasil_tindakan',
        'id_teknisi', 'waktu_pencatatan',
    ];

    protected $casts = [
        'waktu_pencatatan' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function rekomendasi()
    {
        return $this->belongsTo(RekomendasiPerbaikan::class, 'id_rekomendasi', 'id_rekomendasi');
    }

    public function teknisi()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi', 'id_pengguna');
    }
}
