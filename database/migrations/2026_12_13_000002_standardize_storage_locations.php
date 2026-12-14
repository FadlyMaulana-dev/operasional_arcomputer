<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            foreach (['BANTUL' => 'BTL', 'KOTAGEDE' => 'KTG'] as $branch => $prefix) {
                if (!DB::table('toko')->where('id_toko', $branch)->exists()) {
                    continue;
                }
                $bantul = $branch === 'BANTUL';
                $locations = [
                    'GDG' => [$bantul ? 'Gudang Utama' : 'Gudang Cabang', 'Gudang Utama', $bantul ? 'GDG-UTAMA' : 'RAK-TOKO'],
                    'R01' => ['Rak Komputer & Laptop', 'Rak Penyimpanan', $bantul ? 'RAK-03KAKA' : null],
                    'R02' => ['Rak Aksesoris', 'Rak Penyimpanan', null],
                    'R03' => ['Rak Elektronik & Jaringan', 'Rak Penyimpanan', null],
                    'R04' => ['Rak Sparepart Servis', 'Rak Sparepart', null],
                ];
                foreach ($locations as $suffix => [$name, $type, $old]) {
                    $code = "$prefix-$suffix";
                    $existing = DB::table('lokasi_penyimpanan')->where('id_cabang', $branch)
                        ->whereIn('kode_lokasi', array_filter([$code, $old]))->lockForUpdate()->get();
                    if ($existing->count() > 1) {
                        throw new RuntimeException("Kode lokasi ganda untuk $code. Periksa saldo sebelum migrasi.");
                    }
                    $values = ['kode_lokasi' => $code, 'nama_lokasi' => $name, 'jenis_lokasi' => $type, 'updated_at' => now()];
                    if ($location = $existing->first()) {
                        DB::table('lokasi_penyimpanan')->where('id_lokasi', $location->id_lokasi)->update($values);
                    } else {
                        DB::table('lokasi_penyimpanan')->insert($values + [
                            'id_lokasi' => "LOC-$code", 'id_cabang' => $branch, 'is_active' => true, 'created_at' => now(),
                        ]);
                    }
                }
            }
        });
    }

    public function down(): void
    {
        throw new RuntimeException('Lokasi dapat memiliki stok dan riwayat. Gunakan migrasi pemetaan baru agar referensi tetap utuh.');
    }
};
