<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PembayaranServis extends Model
{
    protected $table = 'pembayaran_servis';
    protected $primaryKey = 'id_pembayaran_servis';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_pembayaran_servis', 'id_tagihan_servis', 'nomor_bukti',
        'metode_pembayaran', 'nominal_pembayaran', 'jumlah_diterima',
        'kembalian', 'status_pembayaran', 'id_kasir',
        'waktu_bayar', 'rujukan_bukti',
    ];

    protected $casts = [
        'nominal_pembayaran' => 'float',
        'jumlah_diterima' => 'float',
        'kembalian' => 'float',
        'waktu_bayar' => 'datetime',
    ];

    public function tagihan()
    {
        return $this->belongsTo(TagihanServis::class, 'id_tagihan_servis', 'id_tagihan_servis');
    }

    public function kasir()
    {
        return $this->belongsTo(Pengguna::class, 'id_kasir', 'id_pengguna');
    }
}
