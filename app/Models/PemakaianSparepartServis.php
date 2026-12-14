<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PemakaianSparepartServis extends Model
{
    protected $table = 'pemakaian_sparepart_servis';
    protected $primaryKey = 'id_pemakaian';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_pemakaian', 'id_kebutuhan_sparepart', 'id_lokasi_asal',
        'jumlah_dipakai', 'id_teknisi', 'waktu_konfirmasi',
    ];

    protected $casts = [
        'jumlah_dipakai' => 'integer',
        'waktu_konfirmasi' => 'datetime',
    ];

    public function kebutuhan()
    {
        return $this->belongsTo(KebutuhanSparepartServis::class, 'id_kebutuhan_sparepart', 'id_kebutuhan_sparepart');
    }

    public function lokasiAsal()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_asal', 'id_lokasi');
    }

    public function teknisi()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi', 'id_pengguna');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_pemakaian_sparepart', 'id_pemakaian');
    }
}
