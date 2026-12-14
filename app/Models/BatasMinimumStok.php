<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BatasMinimumStok extends Model
{
    protected $table = 'batas_minimum_stok';
    protected $primaryKey = 'id_batas_minimum';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_batas_minimum', 'id_barang', 'id_cabang', 'jumlah_minimum',
        'ditetapkan_oleh', 'waktu_penetapan',
    ];

    protected $casts = [
        'jumlah_minimum' => 'integer',
        'waktu_penetapan' => 'datetime',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function cabang()
    {
        return $this->belongsTo(Toko::class, 'id_cabang', 'id_toko');
    }

    public function penetap()
    {
        return $this->belongsTo(Pengguna::class, 'ditetapkan_oleh', 'id_pengguna');
    }
}
