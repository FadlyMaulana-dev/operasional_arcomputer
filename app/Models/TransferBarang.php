<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TransferBarang extends Model
{
    protected $table = 'transfer_barang';
    protected $primaryKey = 'id_transfer';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_transfer',
        'id_barang',
        'lokasi_asal',
        'lokasi_tujuan',
        'jumlah_minta',
        'jumlah_kirim',
        'jumlah_terima',
        'jumlah_terima_layak',
        'jumlah_rusak',
        'jumlah_kurang',
        'selisih',
        'status', // Diajukan, Dalam Pengiriman, Diterima Lengkap, Diterima Berselisih, Selesai, Dibatalkan
        'status_selisih', // tidak_ada, menunggu_penyelesaian, selesai
        'penyelesaian_selisih',
        'diselesaikan_oleh',
        'tanggal_selesai_selisih',
        'catatan',
        'id_pengguna',
        'tanggal_kirim',
        'tanggal_terima',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }
}
