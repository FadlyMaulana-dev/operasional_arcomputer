<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PenyerahanUnit extends Model
{
    protected $table = 'penyerahan_unit';
    protected $primaryKey = 'id_penyerahan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_penyerahan', 'id_servis', 'id_petugas', 'nama_penerima',
        'waktu_penyerahan', 'kelengkapan_dikembalikan', 'catatan_penyerahan',
        'cakupan_garansi', 'durasi_garansi', 'tanggal_akhir_garansi',
        'ketentuan_garansi',
    ];

    protected $casts = [
        'waktu_penyerahan' => 'datetime',
        'tanggal_akhir_garansi' => 'date',
    ];

    public function servis()
    {
        return $this->belongsTo(Servis::class, 'id_servis', 'id_servis');
    }

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas', 'id_pengguna');
    }
}
