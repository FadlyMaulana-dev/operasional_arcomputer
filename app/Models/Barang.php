<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Barang extends Model
{
    protected $table = 'barang';
    protected $primaryKey = 'id_barang';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id_barang', 'barcode', 'id_kategori', 'nama_barang', 'is_active',
        'merek', 'tipe', 'satuan', 'spesifikasi',
        'harga_beli', 'harga_jual',
        'stok_gudang', 'stok_toko', 'total_stok', 'stok_minimum'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'harga_beli' => 'float',
        'harga_jual' => 'float',
        'stok_gudang' => 'integer',
        'stok_toko' => 'integer',
        'total_stok' => 'integer',
        'stok_minimum' => 'integer',
    ];

    public function kategori()
    {
        return $this->belongsTo(Kategori::class, 'id_kategori', 'id_kategori');
    }

    public function persediaanLokasis()
    {
        return $this->hasMany(PersediaanLokasi::class, 'id_barang', 'id_barang');
    }

    public function batasMinimumStoks()
    {
        return $this->hasMany(BatasMinimumStok::class, 'id_barang', 'id_barang');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_barang', 'id_barang');
    }
}
