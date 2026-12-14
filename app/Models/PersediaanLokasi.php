<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PersediaanLokasi extends Model
{
    protected $table = 'persediaan_lokasi';
    protected $primaryKey = 'id_persediaan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_persediaan', 'id_barang', 'id_lokasi', 'jumlah_stok',
    ];

    protected $casts = [
        'jumlah_stok' => 'integer',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function lokasi()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi', 'id_lokasi');
    }
}
