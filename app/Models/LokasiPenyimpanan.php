<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LokasiPenyimpanan extends Model
{
    protected $table = 'lokasi_penyimpanan';
    protected $primaryKey = 'id_lokasi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_lokasi', 'id_cabang', 'kode_lokasi', 'nama_lokasi',
        'jenis_lokasi', 'area_rak', 'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function cabang()
    {
        return $this->belongsTo(Toko::class, 'id_cabang', 'id_toko');
    }

    public function persediaan()
    {
        return $this->hasMany(PersediaanLokasi::class, 'id_lokasi', 'id_lokasi');
    }

    public function stockOpnames()
    {
        return $this->hasMany(StockOpname::class, 'id_lokasi', 'id_lokasi');
    }
}
