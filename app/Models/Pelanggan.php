<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pelanggan extends Model
{
    protected $table = 'pelanggan';
    protected $primaryKey = 'id_pelanggan';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = ['id_pelanggan', 'nama_pelanggan', 'no_hp', 'email', 'alamat'];

    public function perangkats()
    {
        return $this->hasMany(PerangkatPelanggan::class, 'id_pelanggan', 'id_pelanggan');
    }

    public function servisList()
    {
        return $this->hasMany(Servis::class, 'id_pelanggan', 'id_pelanggan');
    }

    public function penjualans()
    {
        return $this->hasMany(Penjualan::class, 'id_pelanggan', 'id_pelanggan');
    }
}
