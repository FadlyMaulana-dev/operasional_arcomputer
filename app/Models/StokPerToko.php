<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StokPerToko extends Model
{
    protected $table = 'stok_per_toko';
    // No single primary key
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = ['id_barang', 'id_toko', 'jumlah'];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function toko()
    {
        return $this->belongsTo(Toko::class, 'id_toko', 'id_toko');
    }
}
