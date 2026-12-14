<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Penjualan extends Model
{
    protected $table = 'penjualan';
    protected $primaryKey = 'id_penjualan';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;

    protected $fillable = [
        'id_penjualan', 'nomor_transaksi', 'id_cabang', 'id_pelanggan',
        'id_pengguna', 'id_kasir', 'id_diskon', 'tanggal_penjualan',
        'total_sebelum_diskon', 'nominal_diskon', 'total_bayar',
        'metode_pembayaran', 'jumlah_diterima', 'kembalian',
        'status_pembayaran', 'status_transaksi',
    ];

    protected $casts = [
        'total_sebelum_diskon' => 'float',
        'nominal_diskon' => 'float',
        'total_bayar' => 'float',
        'jumlah_diterima' => 'float',
        'kembalian' => 'float',
    ];

    public function cabang()
    {
        return $this->belongsTo(Toko::class, 'id_cabang', 'id_toko');
    }

    public function pelanggan()
    {
        return $this->belongsTo(Pelanggan::class, 'id_pelanggan', 'id_pelanggan');
    }

    public function kasir()
    {
        return $this->belongsTo(Pengguna::class, 'id_kasir', 'id_pengguna');
    }

    public function diskon()
    {
        return $this->belongsTo(KetentuanDiskon::class, 'id_diskon', 'id_diskon');
    }

    public function detail()
    {
        return $this->hasMany(DetailPenjualan::class, 'id_penjualan', 'id_penjualan');
    }
}
