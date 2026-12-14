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
        'nomor_transfer',
        'id_barang',
        'id_baris_pengajuan',
        'id_cabang_asal',
        'id_cabang_tujuan',
        'lokasi_asal',
        'id_lokasi_asal',
        'lokasi_tujuan',
        'id_lokasi_tujuan',
        'alasan',
        'jumlah_minta',
        'jumlah_disetujui',
        'jumlah_kirim',
        'jumlah_terima',
        'jumlah_terima_layak',
        'jumlah_rusak',
        'jumlah_kurang',
        'selisih',
        'status', // Diajukan, Dalam Pengiriman, Diterima Lengkap, Diterima Berselisih, Selesai, Dibatalkan
        'status_selisih', // tidak_ada, menunggu_penyelesaian, selesai
        'catatan_keputusan',
        'penyelesaian_selisih',
        'diselesaikan_oleh',
        'id_pemutus_selisih',
        'tanggal_selesai_selisih',
        'catatan',
        'id_pengguna',
        'id_petugas_pengirim',
        'id_petugas_penerima',
        'tanggal_kirim',
        'tanggal_terima',
        'waktu_permintaan',
        'waktu_kirim',
        'waktu_terima',
    ];

    public function barang()
    {
        return $this->belongsTo(Barang::class, 'id_barang', 'id_barang');
    }

    public function barisPengajuan()
    {
        return $this->belongsTo(DetailPengajuanKebutuhan::class, 'id_baris_pengajuan', 'id_baris_pengajuan');
    }

    public function cabangAsal()
    {
        return $this->belongsTo(Toko::class, 'id_cabang_asal', 'id_toko');
    }

    public function cabangTujuan()
    {
        return $this->belongsTo(Toko::class, 'id_cabang_tujuan', 'id_toko');
    }

    public function lokasiAsal()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_asal', 'id_lokasi');
    }

    public function lokasiTujuan()
    {
        return $this->belongsTo(LokasiPenyimpanan::class, 'id_lokasi_tujuan', 'id_lokasi');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_transfer', 'id_transfer');
    }
}
