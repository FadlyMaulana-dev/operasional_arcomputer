<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailPenjualan extends Model
{
    protected $table = 'detail_penjualan';
    protected $primaryKey = 'id_detail_penjualan';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id_detail_penjualan', 'id_penjualan', 'id_barang', 'id_lokasi_asal',
        'jumlah', 'harga', 'subtotal'
    ];

    public function penjualan()
    {
        return $this->belongsTo(Penjualan::class, 'id_penjualan', 'id_penjualan');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function lokasiAsal()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_asal', 'id_lokasi');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_detail_penjualan', 'id_detail_penjualan');
    }
}
