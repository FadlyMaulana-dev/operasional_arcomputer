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
        'nomor_opname',
        'id_barang',
        'lokasi',
        'id_lokasi',
        'periode',
        'stok_sistem',
        'stok_fisik',
        'selisih',
        'hasil_penelusuran',
        'alasan',
        'status',
        'dikonfirmasi_oleh',
        'id_petugas',
        'tanggal_opname',
        'waktu_hitung',
        'tanggal_konfirmasi',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function lokasiPenyimpanan()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi', 'id_lokasi');
    }

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas', 'id_pengguna');
    }

    public function koreksis()
    {
        return $this->hasMany(KoreksiPersediaan::class, 'id_opname', 'id_opname');
    }
}
