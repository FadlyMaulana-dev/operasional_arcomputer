<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PengajuanKebutuhan extends Model
{
    protected $table = 'pengajuan_kebutuhan';
    protected $primaryKey = 'id_pengajuan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_pengajuan',
        'id_barang',
        'jumlah',
        'jumlah_transfer',
        'jumlah_pembelian',
        'lokasi_pemohon',
        'alasan',
        'id_pengguna',
        'tanggal_pengajuan',
        'status', // draf, diajukan, diperiksa, dalam pemenuhan, selesai
        'hasil_pemeriksaan',
        'tindakan_arah',
        'id_transfer',
        'id_pembelian',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function pengguna()
    {
        return $this->belongsTo(Pengguna::class, 'id_pengguna', 'id_pengguna');
    }
}
