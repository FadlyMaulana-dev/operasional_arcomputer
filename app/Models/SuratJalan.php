<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class SuratJalan extends Model
{
    use SoftDeletes;

    protected $table = 'surat_jalan';

    protected $fillable = ['nomor', 'pengiriman_id', 'id_penerimaan', 'path', 'nama_file'];

    protected $hidden = ['path'];

    protected static function booted(): void
    {
        static::addGlobalScope('cabang', function ($query) {
            if ($id = auth()->user()?->id_cabang) {
                $query->where(function ($q) use ($id) {
                    $q->whereIn('surat_jalan.pengiriman_id', DB::table('pengiriman_transfer as pt')
                        ->join('transfer_barang as tr', 'tr.id_transfer', 'pt.id_transfer')
                        ->where('tr.id_cabang_asal', $id)->select('pt.id'))
                        ->orWhereIn('surat_jalan.id_penerimaan', DB::table('penerimaan_barang as r')
                            ->join('pembelian as po', 'po.id_pembelian', 'r.id_pembelian')
                            ->where('po.id_cabang_penerima', $id)->select('r.id_penerimaan'));
                });
            }
        });
    }

    public static function diizinkan(): bool
    {
        return in_array(auth()->user()?->role, ['pemilik', 'admin', 'gudang'], true);
    }

    public static function catatKirim(object $transfer, string $mutasi, string $kurir, int $jumlah): void
    {
        $barang = DB::table('barang')->where('id_barang', $transfer->id_barang)->firstOrFail();
        $cabang = DB::table('toko')->whereIn('id_toko', [$transfer->id_cabang_asal, $transfer->id_cabang_tujuan])
            ->pluck('nama_toko', 'id_toko');
        $id = DB::table('pengiriman_transfer')->insertGetId([
            'id_transfer' => $transfer->id_transfer,
            'id_mutasi' => $mutasi,
            'nomor_transfer' => $transfer->nomor_transfer ?: $transfer->id_transfer,
            'asal' => $cabang[$transfer->id_cabang_asal] ?? $transfer->lokasi_asal,
            'tujuan' => $cabang[$transfer->id_cabang_tujuan] ?? $transfer->lokasi_tujuan,
            'tanggal_kirim' => today(), 'kurir' => $kurir,
            'barang' => $barang->nama_barang, 'satuan' => $barang->satuan ?: 'unit',
            'jumlah' => $jumlah,
        ]);
        self::create(['pengiriman_id' => $id, 'nomor' => sprintf('SJ-TRF-%07d', $id)]);
    }

    public static function pengiriman(Collection $ids): Collection
    {
        return DB::table('pengiriman_transfer as p')
            ->leftJoin('surat_jalan as sj', 'sj.pengiriman_id', 'p.id')
            ->whereIn('p.id_transfer', $ids)
            ->when(auth()->user()?->id_cabang, fn ($q, $id) => $q->whereIn('p.id_transfer', DB::table('transfer_barang')->select('id_transfer')->where('id_cabang_asal', $id)))
            ->select('p.*', 'sj.id as dokumen_id', 'sj.nomor', 'sj.deleted_at')
            ->orderByDesc('p.id')->get()->groupBy('id_transfer');
    }

    public static function sampah(bool $transfer): Collection
    {
        $query = self::onlyTrashed()->select('surat_jalan.id', 'nomor', 'surat_jalan.deleted_at');
        if ($transfer) {
            $query->join('pengiriman_transfer as p', 'p.id', 'pengiriman_id')
                ->addSelect('p.nomor_transfer as rujukan');
        } else {
            $query->join('penerimaan_barang as pb', 'pb.id_penerimaan', 'surat_jalan.id_penerimaan')
                ->addSelect('pb.id_penerimaan as rujukan', 'pb.id_pembelian');
        }

        return $query->latest('surat_jalan.deleted_at')->get();
    }
}
