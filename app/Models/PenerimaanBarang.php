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
        'id_detail_pembelian',
        'id_pembelian',
        'id_barang',
        'jumlah_dipesan',
        'jumlah_diterima',
        'jumlah_layak',
        'jumlah_ditolak',
        'kondisi_barang',
        'lokasi_penerimaan',
        'catatan',
        'catatan_pemeriksaan',
        'diterima_oleh',
        'id_petugas',
        'tanggal_terima',
        'waktu_terima',
        'waktu_konfirmasi',
        'status_penerimaan',
    ];

    public function detailPembelian()
    {
        return $this->belongsTo(DetailPembelian::class, 'id_detail_pembelian', 'id_detail_pembelian');
    }

    public function pembelian()
    {
        return $this->belongsTo(Pembelian::class, 'id_pembelian', 'id_pembelian');
    }

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_petugas', 'id_pengguna');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_penerimaan', 'id_penerimaan');
    }
}
