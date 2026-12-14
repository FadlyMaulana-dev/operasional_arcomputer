<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Servis extends Model
{
    protected $table = 'servis';
    protected $primaryKey = 'id_servis';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;

    protected $fillable = [
        'id_servis', 'nomor_servis', 'id_pelanggan', 'id_perangkat',
        'id_cabang', 'id_pengguna', 'id_teknisi_penerima',
        'tanggal_servis', 'waktu_pendaftaran', 'keluhan',
        'diagnosis', 'tindakan', 'status_servis', 'biaya_jasa',
    ];

    protected $casts = [
        'biaya_jasa' => 'float',
        'waktu_pendaftaran' => 'datetime',
    ];

    public function pelanggan()
    {
        return $this->belongsTo(Pelanggan::class, 'id_pelanggan', 'id_pelanggan');
    }

    public function perangkat()
    {
        return $this->belongsTo(PerangkatPelanggan::class, 'id_perangkat', 'id_perangkat');
    }

    public function cabang()
    {
        return $this->belongsTo(Toko::class, 'id_cabang', 'id_toko');
    }

    public function teknisiPenerima()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi_penerima', 'id_pengguna');
    }

    public function pemeriksaans()
    {
        return $this->hasMany(PemeriksaanServis::class, 'id_servis', 'id_servis');
    }

    public function estimasis()
    {
        return $this->hasMany(EstimasiServis::class, 'id_servis', 'id_servis');
    }

    public function kebutuhanSpareparts()
    {
        return $this->hasMany(KebutuhanSparepartServis::class, 'id_servis', 'id_servis');
    }

    public function tindakans()
    {
        return $this->hasMany(TindakanPerbaikan::class, 'id_servis', 'id_servis');
    }

    public function pemeriksaanAkhirs()
    {
        return $this->hasMany(PemeriksaanAkhirServis::class, 'id_servis', 'id_servis');
    }

    public function riwayatVerifikasi()
    {
        return $this->hasMany(RiwayatVerifikasiBiayaServis::class, 'id_servis', 'id_servis');
    }

    public function tagihan()
    {
        return $this->hasOne(TagihanServis::class, 'id_servis', 'id_servis');
    }

    public function penyerahan()
    {
        return $this->hasOne(PenyerahanUnit::class, 'id_servis', 'id_servis');
    }
}
