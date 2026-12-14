<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailEstimasiServis extends Model
{
    protected $table = 'detail_estimasi_servis';
    protected $primaryKey = 'id_detail_estimasi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_detail_estimasi', 'id_estimasi', 'id_rekomendasi', 'id_barang',
        'jenis_biaya', 'uraian', 'jumlah', 'harga_satuan', 'subtotal',
    ];

    protected $casts = [
        'jumlah' => 'integer',
        'harga_satuan' => 'float',
        'subtotal' => 'float',
    ];

    public function estimasi()
    {
        return $this->belongsTo(EstimasiServis::class, 'id_estimasi', 'id_estimasi');
    }

    public function rekomendasi()
    {
        return $this->belongsTo(RekomendasiPerbaikan::class, 'id_rekomendasi', 'id_rekomendasi');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }
}
