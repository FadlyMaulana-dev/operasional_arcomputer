<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PemeriksaanAkhirServis extends Model
{
    protected $table = 'pemeriksaan_akhir_servis';
    protected $primaryKey = 'id_pemeriksaan_akhir';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_pemeriksaan_akhir', 'id_servis', 'hasil_pengujian',
        'status_kelulusan', 'catatan', 'id_teknisi', 'waktu_pemeriksaan',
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
}
