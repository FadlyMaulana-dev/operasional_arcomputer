<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KoreksiPersediaan extends Model
{
    protected $table = 'koreksi_persediaan';
    protected $primaryKey = 'id_koreksi';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id_koreksi', 'id_opname', 'jumlah_koreksi', 'alasan', 'status',
        'catatan_keputusan', 'id_pengaju', 'id_pemutus',
        'waktu_pengajuan', 'waktu_keputusan', 'waktu_penerapan',
    ];

    protected $casts = [
        'jumlah_koreksi' => 'integer',
        'waktu_pengajuan' => 'datetime',
        'waktu_keputusan' => 'datetime',
        'waktu_penerapan' => 'datetime',
    ];

    public function stockOpname()
    {
        return $this->belongsTo(StockOpname::class, 'id_opname', 'id_opname');
    }

    public function pengaju()
    {
        return $this->belongsTo(Pengguna::class, 'id_pengaju', 'id_pengguna');
    }

    public function pemutus()
    {
        return $this->belongsTo(Pengguna::class, 'id_pemutus', 'id_pengguna');
    }

    public function mutasiStoks()
    {
        return $this->hasMany(MutasiStok::class, 'id_koreksi', 'id_koreksi');
    }
}
