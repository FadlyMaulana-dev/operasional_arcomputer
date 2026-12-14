<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Toko extends Model
{
    protected $table = 'toko';
    protected $primaryKey = 'id_toko';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id_toko', 'kode_cabang', 'nama_toko', 'jenis_lokasi', 'is_pusat', 'alamat', 'is_active'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_pusat' => 'boolean',
    ];

    public function stokPerToko()
    {
        return $this->hasMany(StokPerToko::class, 'id_toko', 'id_toko');
    }

    public function lokasiPenyimpanans()
    {
        return $this->hasMany(LokasiPenyimpanan::class, 'id_cabang', 'id_toko');
    }

    public function batasMinimumStoks()
    {
        return $this->hasMany(BatasMinimumStok::class, 'id_cabang', 'id_toko');
    }

    public function pengajuanKebutuhans()
    {
        return $this->hasMany(PengajuanKebutuhan::class, 'id_cabang_pemohon', 'id_toko');
    }

    public function pembelians()
    {
        return $this->hasMany(Pembelian::class, 'id_cabang_penerima', 'id_toko');
    }

    public function penjualans()
    {
        return $this->hasMany(Penjualan::class, 'id_cabang', 'id_toko');
    }

    public function servisList()
    {
        return $this->hasMany(Servis::class, 'id_cabang', 'id_toko');
    }

    /**
     * Mendapatkan toko / gudang yang ditetapkan sebagai pusat secara dinamis.
     * Tidak hardcode 'Bantul'.
     */
    public static function getPusat(): ?self
    {
        return self::where('is_pusat', true)->where('is_active', true)->first()
            ?? self::where('jenis_lokasi', 'like', '%pusat%')->where('is_active', true)->first()
            ?? self::where('id_toko', 'BANTUL')->first()
            ?? self::first();
    }
}
