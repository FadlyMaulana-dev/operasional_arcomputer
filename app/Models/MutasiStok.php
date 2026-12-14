<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MutasiStok extends Model
{
    protected $table = 'mutasi_stok';
    protected $primaryKey = 'id_mutasi';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;

    protected $fillable = [
        'id_mutasi',
        'rujukan_transaksi',
        'id_penerimaan',
        'id_transfer',
        'id_detail_penjualan',
        'id_pemakaian_sparepart',
        'id_koreksi',
        'kunci_idempotensi',
        'id_barang',
        'tanggal_mutasi',
        'waktu_mutasi',
        'jenis_mutasi',
        'jumlah',
        'stok_sebelum',
        'stok_sesudah',
        'lokasi',
        'lokasi_asal',
        'id_lokasi_asal',
        'lokasi_tujuan',
        'id_lokasi_tujuan',
        'keterangan',
        'id_pengguna',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function lokasiAsal()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_asal', 'id_lokasi');
    }

    public function lokasiTujuan()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_tujuan', 'id_lokasi');
    }

    public function penerimaan()
    {
        return $this->belongsTo(PenerimaanBarang::class, 'id_penerimaan', 'id_penerimaan');
    }

    public function transfer()
    {
        return $this->belongsTo(TransferBarang::class, 'id_transfer', 'id_transfer');
    }

    public function detailPenjualan()
    {
        return $this->belongsTo(DetailPenjualan::class, 'id_detail_penjualan', 'id_detail_penjualan');
    }

    public function pemakaianSparepart()
    {
        return $this->belongsTo(PemakaianSparepartServis::class, 'id_pemakaian_sparepart', 'id_pemakaian');
    }

    public function koreksi()
    {
        return $this->belongsTo(KoreksiPersediaan::class, 'id_koreksi', 'id_koreksi');
    }

    public function pengguna()
    {
        return $this->belongsTo(Pengguna::class, 'id_pengguna', 'id_pengguna');
    }
}
