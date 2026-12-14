<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TagihanServis extends Model
{
    protected $table = 'tagihan_servis';
    protected $primaryKey = 'id_tagihan_servis';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_tagihan_servis', 'id_servis', 'id_estimasi_disetujui',
        'biaya_jasa', 'biaya_sparepart', 'total_tagihan',
        'status_tagihan', 'id_petugas_konfirmasi', 'waktu_konfirmasi_biaya',
    ];

    protected $casts = [
        'biaya_jasa' => 'float',
        'biaya_sparepart' => 'float',
        'total_tagihan' => 'float',
        'waktu_konfirmasi_biaya' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function estimasiDisetujui()
    {
        return $this->belongsTo(EstimasiServis::class, 'id_estimasi_disetujui', 'id_estimasi');
    }

    public function petugasKonfirmasi()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas_konfirmasi', 'id_pengguna');
    }

    public function pembayaran()
    {
        return $this->hasOne(PembayaranServis::class, 'id_tagihan_servis', 'id_tagihan_servis');
    }
}
