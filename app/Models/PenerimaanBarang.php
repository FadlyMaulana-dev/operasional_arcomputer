<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PenerimaanBarang extends Model
{
    protected $table = 'penerimaan_barang';
    protected $primaryKey = 'id_penerimaan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_penerimaan',
        'id_pembelian',
        'id_barang',
        'jumlah_dipesan',
        'jumlah_diterima',
        'jumlah_layak',
        'jumlah_ditolak',
        'kondisi_barang',
        'lokasi_penerimaan',
        'catatan',
        'diterima_oleh',
        'tanggal_terima',
    ];

    public function pembelian()
    {
        return $this->belongsTo(Pembelian::class, 'id_pembelian', 'id_pembelian');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }
}
