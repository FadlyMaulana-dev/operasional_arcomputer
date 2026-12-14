<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DetailPengajuanKebutuhan extends Model
{
    protected $table = 'detail_pengajuan_kebutuhan';
    protected $primaryKey = 'id_baris_pengajuan';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_baris_pengajuan', 'id_pengajuan', 'id_barang', 'jumlah_diminta',
        'alasan', 'jumlah_disetujui', 'jumlah_untuk_pembelian',
        'jumlah_untuk_transfer', 'status_keputusan', 'catatan_keputusan',
        'id_pemutus', 'waktu_keputusan',
    ];

    protected $casts = [
        'jumlah_diminta' => 'integer',
        'jumlah_disetujui' => 'integer',
        'jumlah_untuk_pembelian' => 'integer',
        'jumlah_untuk_transfer' => 'integer',
        'waktu_keputusan' => 'datetime',
    ];

    public function pengajuan()
    {
        return $this->belongsTo(PengajuanKebutuhan::class, 'id_pengajuan', 'id_pengajuan');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function pemutus()
    {
        return $this->belongsTo(Pengguna::class, 'id_pemutus', 'id_pengguna');
    }

    public function detailPembelians()
    {
        return $this->hasMany(DetailPembelian::class, 'id_baris_pengajuan', 'id_baris_pengajuan');
    }

    public function transfers()
    {
        return $this->hasMany(TransferBarang::class, 'id_baris_pengajuan', 'id_baris_pengajuan');
    }
}
