<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KebutuhanSparepartServis extends Model
{
    protected $table = 'kebutuhan_sparepart_servis';
    protected $primaryKey = 'id_kebutuhan_sparepart';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_kebutuhan_sparepart', 'id_servis', 'id_barang', 'id_detail_estimasi',
        'jumlah_dibutuhkan', 'jumlah_disetujui', 'status_pemenuhan',
        'id_transfer', 'id_baris_pengajuan', 'id_teknisi', 'waktu_pencatatan',
    ];

    protected $casts = [
        'jumlah_dibutuhkan' => 'integer',
        'jumlah_disetujui' => 'integer',
        'waktu_pencatatan' => 'datetime',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function detailEstimasi()
    {
        return $this->belongsTo(DetailEstimasiServis::class, 'id_detail_estimasi', 'id_detail_estimasi');
    }

    public function transfer()
    {
        return $this->belongsTo(TransferBarang::class, 'id_transfer', 'id_transfer');
    }

    public function barisPengajuan()
    {
        return $this->belongsTo(DetailPengajuanKebutuhan::class, 'id_baris_pengajuan', 'id_baris_pengajuan');
    }

    public function teknisi()
    {
        return $this->belongsTo(Pengguna::class, 'id_teknisi', 'id_pengguna');
    }

    public function pemakaians()
    {
        return $this->hasMany(PemakaianSparepartServis::class, 'id_kebutuhan_sparepart', 'id_kebutuhan_sparepart');
    }
}
