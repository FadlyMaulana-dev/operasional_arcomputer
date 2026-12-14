<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailPembelian extends Model
{
    protected $table = 'detail_pembelian';
    protected $primaryKey = 'id_detail_pembelian';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id_detail_pembelian', 'id_pembelian', 'id_barang', 'id_baris_pengajuan',
        'jumlah', 'harga_beli', 'subtotal'
    ];

    public function pembelian()
    {
        return $this->belongsTo(Pembelian::class, 'id_pembelian', 'id_pembelian');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function barisPengajuan()
    {
        return $this->belongsTo(DetailPengajuanKebutuhan::class, 'id_baris_pengajuan', 'id_baris_pengajuan');
    }

    public function penerimaans()
    {
        return $this->hasMany(PenerimaanBarang::class, 'id_detail_pembelian', 'id_detail_pembelian');
    }
}
