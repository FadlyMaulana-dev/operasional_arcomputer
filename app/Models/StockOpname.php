<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockOpname extends Model
{
    protected $table = 'stock_opname';
    protected $primaryKey = 'id_opname';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_opname',
        'id_barang',
        'lokasi',
        'stok_sistem',
        'stok_fisik',
        'selisih',
        'alasan',
        'status',
        'dikonfirmasi_oleh',
        'tanggal_opname',
        'tanggal_konfirmasi',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }
}
