<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KetentuanDiskon extends Model
{
    protected $table = 'ketentuan_diskon';
    protected $primaryKey = 'id_diskon';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_diskon', 'nama_diskon', 'jenis_diskon', 'nilai_diskon',
        'is_active', 'ditetapkan_oleh', 'waktu_penetapan',
    ];

    protected $casts = [
        'nilai_diskon' => 'float',
        'is_active' => 'boolean',
        'waktu_penetapan' => 'datetime',
    ];

    public function penetap()
    {
        return $this->belongsTo(Pengguna::class, 'ditetapkan_oleh', 'id_pengguna');
    }

    public function penjualans()
    {
        return $this->hasMany(Penjualan::class, 'id_diskon', 'id_diskon');
    }
}
