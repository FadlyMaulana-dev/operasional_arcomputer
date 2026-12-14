<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PerangkatPelanggan extends Model
{
    protected $table = 'perangkat_pelanggan';
    protected $primaryKey = 'id_perangkat';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_perangkat', 'id_pelanggan', 'jenis_perangkat',
        'merek', 'tipe', 'nomor_seri',
    ];

    public function pelanggan()
    {
        return $this->belongsTo(Pelanggan::class, 'id_pelanggan', 'id_pelanggan');
    }

    public function servis()
    {
        return $this->hasMany(Servis::class, 'id_perangkat', 'id_perangkat');
    }
}
