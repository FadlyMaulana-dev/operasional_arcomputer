<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('riwayat_keputusan_pemilik', function (Blueprint $table) {
            $table->id();
            $table->string('jenis', 25);
            $table->string('referensi', 64)->index();
            $table->string('keputusan', 25);
            $table->text('catatan')->nullable();
            $table->string('pelaku', 100)->nullable();
            $table->dateTime('waktu')->nullable()->index();
            $table->boolean('arsip')->default(false);
        });

        DB::transaction(function () {
            $insert = static function ($jenis, $referensi, $keputusan, $catatan, $pelaku, $waktu) {
                DB::table('riwayat_keputusan_pemilik')->insert(
                    compact('jenis', 'referensi', 'keputusan', 'catatan', 'pelaku', 'waktu') + ['arsip' => true]
                );
            };

            DB::table('detail_pengajuan_kebutuhan as d')
                ->leftJoin('pengguna as u', 'u.id_pengguna', 'd.id_pemutus')
                ->whereIn('d.status_keputusan', ['disetujui', 'sebagian', 'ditolak'])
                ->select('d.*', 'u.username')->orderBy('d.id_baris_pengajuan')->each(function ($row) use ($insert) {
                    $insert('pengajuan', $row->id_pengajuan, $row->status_keputusan, $row->catatan_keputusan, $row->username, $row->waktu_keputusan);
                });

            // Catatan revisi lama disimpan per baris sebelum pengajuan dikirim ulang.
            DB::table('pengajuan_kebutuhan')->where('hasil_pemeriksaan', 'like', '%meminta revisi:%')
                ->orderBy('id_pengajuan')->each(function ($row) use ($insert) {
                    preg_match_all('/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) (.{1,50}?) meminta revisi: (.*)$/m', $row->hasil_pemeriksaan, $matches, PREG_SET_ORDER);
                    foreach ($matches as $m) {
                        $insert('pengajuan', $row->id_pengajuan, 'revisi', $m[3], $m[2], $this->tanggal($m[1]));
                    }
                });

            DB::table('transfer_barang')->orderBy('id_transfer')->each(function ($row) use ($insert) {
                if (preg_match('/^\[(Disetujui|Ditolak) oleh (.{1,50}?) (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]([^\n]*)/m', (string) $row->catatan, $m)) {
                    $insert('transfer', $row->id_transfer, strtolower($m[1]), trim(explode(' | ', $m[4])[0]), $m[2], $this->tanggal($m[3]));
                }
                if ($row->status_selisih === 'selesai' && $row->tanggal_selesai_selisih) {
                    $insert('selisih', $row->id_transfer, 'selesai', $row->penyelesaian_selisih ?: $row->catatan_keputusan, $row->diselesaikan_oleh, $row->tanggal_selesai_selisih);
                }
            });

            // PO terbit dari draf juga berstatus disetujui. Hanya ambil yang memiliki penanda keputusan pemilik.
            DB::table('pembelian')->where('catatan', 'like', '%[ACC Pemilik:%')->orderBy('id_pembelian')->each(function ($row) use ($insert) {
                if (preg_match('/\[ACC Pemilik: ([^\]]*)\]/', $row->catatan, $m)
                    && in_array($row->status, ['ditolak', 'disetujui', 'diterima_sebagian', 'diterima', 'selesai'], true)) {
                    $insert('pembelian', $row->id_pembelian, $row->status === 'ditolak' ? 'ditolak' : 'disetujui', $m[1], null, null);
                }
            });

            DB::table('stock_opname as so')->leftJoin('koreksi_persediaan as k', 'k.id_opname', 'so.id_opname')
                ->select('so.*', 'k.catatan_keputusan', 'k.waktu_keputusan')
                ->whereIn('so.status', ['Disesuaikan', 'Ditolak'])->orderBy('so.id_opname')->each(function ($row) use ($insert) {
                    $insert('opname', $row->id_opname, $row->status === 'Ditolak' ? 'ditolak' : 'disetujui',
                        $row->catatan_keputusan, $row->dikonfirmasi_oleh, $row->waktu_keputusan ?? $row->tanggal_konfirmasi);
                });
        });
    }

    private function tanggal(string $value): ?string
    {
        $date = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $value);

        return $date && $date->format('Y-m-d H:i:s') === $value && $date->format('Y') >= 1000 ? $value : null;
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_keputusan_pemilik');
    }
};
