<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pembelian extends Model
{
    protected $table = 'pembelian';
    protected $primaryKey = 'id_pembelian';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id_pembelian', 'nomor_pesanan', 'id_supplier', 'id_cabang_penerima',
        'id_pengguna', 'id_petugas', 'tanggal_pembelian', 'total_pembelian',
        'status', 'status_pesanan', 'catatan'
    ];

    public function supplier()
    {
        return $this->belongsTo(Supplier::class, 'id_supplier', 'id_supplier');
    }

    public function cabangPenerima()
    {
        return $this->belongsTo(Toko::class, 'id_cabang_penerima', 'id_toko');
    }

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas', 'id_pengguna');
    }

    public function detail()
    {
        return $this->hasMany(DetailPembelian::class, 'id_pembelian', 'id_pembelian');
    }
}
