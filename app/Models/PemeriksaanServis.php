<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PemeriksaanServis extends Model
{
    protected $table = 'pemeriksaan_servis';
    protected $primaryKey = 'id_pemeriksaan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_pemeriksaan', 'id_servis', 'jenis_pemeriksaan', 'komponen',
        'kondisi_awal', 'kelengkapan', 'hasil_pemeriksaan', 'diagnosis',
        'rujukan_foto', 'id_teknisi', 'waktu_pemeriksaan',
    ];

    protected $casts = [
        'waktu_pemeriksaan' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function teknisi()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi', 'id_pengguna');
    }

    public function rekomendasis()
    {
        return $this->hasMany(RekomendasiPerbaikan::class, 'id_pemeriksaan', 'id_pemeriksaan');
    }
}
