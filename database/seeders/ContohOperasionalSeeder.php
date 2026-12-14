<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ContohOperasionalSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            throw new RuntimeException('Hanya untuk database lokal.');
        }
        $tables = explode(' ', 'mutasi_stok penyerahan_unit pembayaran_servis tagihan_servis servis perangkat_pelanggan detail_penjualan penjualan penerimaan_barang detail_pembelian transfer_barang pembelian detail_pengajuan_kebutuhan pengajuan_kebutuhan stock_opname pelanggan supplier');
        DB::transaction(function () use ($tables) {
            $backup = [];
            foreach ($tables as $table) {
                $backup[$table] = DB::table($table)->lockForUpdate()->get();
            }
            foreach (['barang', 'kategori', 'persediaan_lokasi', 'stok_per_toko', 'batas_minimum_stok', 'lokasi_penyimpanan', 'toko'] as $table) {
                $backup[$table] = DB::table($table)->get();
            }
            $file = storage_path('app/private/operasional-'.now()->format('Ymd-His-u').'.json');
            $json = json_encode($backup, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT);
            if (file_put_contents($file, $json, LOCK_EX) !== strlen($json) || file_get_contents($file) !== $json) {
                throw new RuntimeException('Cadangan gagal.');
            }
            $this->command?->info($file);
            foreach (array_slice($tables, 0, -2) as $table) {
                DB::table($table)->delete();
            }
            foreach (['supplier' => 'SUP', 'pelanggan' => 'PLG'] as $table => $prefix) {
                DB::table($table)->whereNotIn("id_$table", ["$prefix-001", "$prefix-002", "$prefix-003"])->delete();
                if (DB::table($table)->count() !== 3) {
                    throw new RuntimeException("Periksa data $table");
                }
            }
            $this->examples();
        });
    }

    private function examples(): void
    {
        $b = DB::table('toko')->where('id_toko', 'BANTUL')->value('nama_toko');
        $k = DB::table('toko')->where('id_toko', 'KOTAGEDE')->value('nama_toko');
        $items = DB::table('barang')->whereIn('id_barang', ['BRG-003', 'BRG-004', 'BRG-005'])->orderBy('id_barang')->get();
        if ($items->count() !== 3) {
            throw new RuntimeException('Barang contoh tidak lengkap.');
        }
        $base = now()->subDays(3);
        foreach (['diterima', 'disetujui', 'menunggu_persetujuan'] as $index => $status) {
            $i = $index + 1;
            $po = "PO-DEMO-00$i";
            $lines = $i === 1 ? $items : [$items[$index]];
            $total = 0;
            foreach ($lines as $item) {
                $total += 2 * $item->harga_beli;
            }
            DB::table('pembelian')->insert([
                'id_pembelian' => $po,
                'nomor_pesanan' => $po,
                'id_supplier' => "SUP-00$i",
                'id_cabang_penerima' => 'BANTUL',
                'id_pengguna' => 'USR-002',
                'id_petugas' => 'USR-002',
                'tanggal_pembelian' => $base,
                'total_pembelian' => $total,
                'status' => $status,
                'status_pesanan' => $status,
            ]);
            foreach ($lines as $j => $item) {
                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => "$po-D$j",
                    'id_pembelian' => $po,
                    'id_barang' => $item->id_barang,
                    'jumlah' => 2,
                    'harga_beli' => $item->harga_beli,
                    'subtotal' => 2 * $item->harga_beli,
                ]);
            }
        }
        foreach ($items as $j => $item) {
            $i = $j + 1;
            $id = $item->id_barang;
            $date = $base->copy()->addDays($j)->addMinutes(15);
            $stamp = ['created_at' => $date, 'updated_at' => $date];
            $product = ['id_barang' => $id];
            $customer = "PLG-00$i";
            $rcv = "RCV-DEMO-00$i";
            $sale = "TRX-DEMO-00$i";
            $req = "REQ-DEMO-00$i";
            $trf = "TRF-DEMO-00$i";
            $op = "OPN-DEMO-00$i";
            $price = $item->harga_jual;
            DB::table('penerimaan_barang')->insert($product + $stamp + [
                'id_penerimaan' => $rcv,
                'id_detail_pembelian' => "PO-DEMO-001-D$j",
                'id_pembelian' => 'PO-DEMO-001',
                'jumlah_dipesan' => 2,
                'jumlah_diterima' => 2,
                'jumlah_layak' => 2,
                'kondisi_barang' => 'Baik',
                'lokasi_penerimaan' => $b,
                'id_petugas' => 'USR-002',
                'diterima_oleh' => 'Gudang',
                'tanggal_terima' => $date,
                'waktu_terima' => $date,
                'waktu_konfirmasi' => $date,
                'status_penerimaan' => 'dikonfirmasi',
            ]);
            DB::table('penjualan')->insert($stamp + [
                'id_penjualan' => $sale,
                'nomor_transaksi' => $sale,
                'id_cabang' => 'KOTAGEDE',
                'id_pelanggan' => $customer,
                'id_pengguna' => 'USR-003',
                'id_kasir' => 'USR-003',
                'tanggal_penjualan' => $date,
                'total_sebelum_diskon' => $price,
                'metode_pembayaran' => 'Tunai',
                'jumlah_diterima' => $price,
                'total_bayar' => $price,
                'status_pembayaran' => 'lunas',
                'status_transaksi' => 'selesai',
            ]);
            DB::table('detail_penjualan')->insert($product + [
                'id_detail_penjualan' => "$sale-D1",
                'id_penjualan' => $sale,
                'id_lokasi_asal' => 'LOC-KOTAGEDE-01',
                'jumlah' => 1,
                'harga' => $price,
                'subtotal' => $price,
            ]);
            foreach (['BANTUL' => 2, 'KOTAGEDE' => -1] as $branch => $delta) {
                $loc = "LOC-$branch-01";
                $stock = DB::table('persediaan_lokasi')->where($product)->where('id_lokasi', $loc)->value('jumlah_stok');
                if ($stock === null || $stock < $delta) {
                    throw new RuntimeException("Periksa stok $id");
                }
                $in = $delta > 0;
                $source = $in ? ['id_penerimaan' => $rcv, 'id_lokasi_tujuan' => $loc] : ['id_detail_penjualan' => "$sale-D1", 'id_lokasi_asal' => $loc];
                DB::table('mutasi_stok')->insert($product + $stamp + $source + [
                    'id_mutasi' => "MTS-$branch-00$i",
                    'rujukan_transaksi' => $in ? $rcv : $sale,
                    'tanggal_mutasi' => $date,
                    'waktu_mutasi' => $date,
                    'jenis_mutasi' => $in ? 'Masuk' : 'Keluar',
                    'jumlah' => $delta,
                    'stok_sebelum' => $stock - $delta,
                    'stok_sesudah' => $stock,
                    'lokasi' => $in ? $b : $k,
                    'lokasi_asal' => $in ? 'Supplier' : $k,
                    'lokasi_tujuan' => $in ? $b : 'Pelanggan',
                    'keterangan' => $in ? 'Penerimaan pembelian' : 'Penjualan tunai',
                    'id_pengguna' => $in ? 'USR-002' : 'USR-003',
                ]);
                if ($in) {
                    DB::table('stock_opname')->insert($product + $stamp + [
                        'id_opname' => $op,
                        'nomor_opname' => $op,
                        'lokasi' => $b,
                        'id_lokasi' => $loc,
                        'stok_sistem' => $stock,
                        'stok_fisik' => $stock,
                        'selisih' => 0,
                        'status' => 'Disesuaikan',
                        'id_petugas' => 'USR-002',
                        'tanggal_opname' => $date,
                        'waktu_hitung' => $date,
                        'alasan' => 'Stok fisik sesuai sistem',
                    ]);
                }
            }
            $reason = ['Persiapan penjualan akhir pekan', 'Tambahan unit etalase', 'Persediaan instalasi jaringan'][$j];
            DB::table('pengajuan_kebutuhan')->insert($product + $stamp + [
                'id_pengajuan' => $req,
                'nomor_pengajuan' => $req,
                'jumlah' => 3,
                'lokasi_pemohon' => $k,
                'id_cabang_pemohon' => 'KOTAGEDE',
                'alasan' => $reason,
                'id_pengguna' => 'USR-002',
                'id_pengaju' => 'USR-002',
                'tanggal_pengajuan' => $date,
                'waktu_pengajuan' => $date,
                'status' => 'diajukan',
            ]);
            DB::table('detail_pengajuan_kebutuhan')->insert($product + $stamp + [
                'id_baris_pengajuan' => "DPG-DEMO-00$i",
                'id_pengajuan' => $req,
                'jumlah_diminta' => 3,
                'alasan' => $reason,
            ]);
            DB::table('transfer_barang')->insert($product + $stamp + [
                'id_transfer' => $trf,
                'nomor_transfer' => $trf,
                'id_cabang_asal' => 'BANTUL',
                'id_cabang_tujuan' => 'KOTAGEDE',
                'lokasi_asal' => $b,
                'lokasi_tujuan' => $k,
                'id_lokasi_asal' => 'LOC-BANTUL-01',
                'id_lokasi_tujuan' => 'LOC-KOTAGEDE-01',
                'jumlah_minta' => $i,
                'status' => 'Diajukan',
                'alasan' => 'Pengisian stok toko',
                'id_pengguna' => 'USR-002',
                'waktu_permintaan' => $date,
            ]);
            $this->service($i, $customer, $date, $stamp);
        }
    }

    private function service(int $i, string $customer, $date, array $stamp): void
    {
        [$type,$brand,$issue,$action,$fee,$status] = [
            ['Laptop', 'Asus', 'Laptop cepat panas', 'Pembersihan kipas', 100000, 'Diserahkan'],
            ['Printer', 'Epson', 'Cetakan bergaris', 'Pembersihan head', 75000, 'Siap Diserahkan'],
            ['PC', 'Lenovo', 'Sistem lambat', 'Instalasi ulang sistem', 150000, 'Selesai Dikerjakan'],
        ][$i - 1];
        $service = "SRV-DEMO-00$i";
        $device = "DEV-DEMO-00$i";
        $bill = "TAG-DEMO-00$i";
        DB::table('perangkat_pelanggan')->insert($stamp + [
            'id_perangkat' => $device,
            'id_pelanggan' => $customer,
            'jenis_perangkat' => $type,
            'merek' => $brand,
        ]);
        DB::table('servis')->insert($stamp + [
            'id_servis' => $service,
            'nomor_servis' => $service,
            'id_pelanggan' => $customer,
            'id_perangkat' => $device,
            'id_cabang' => $i === 2 ? 'KOTAGEDE' : 'BANTUL',
            'id_pengguna' => 'USR-004',
            'id_teknisi_penerima' => 'USR-004',
            'tanggal_servis' => $date,
            'waktu_pendaftaran' => $date,
            'keluhan' => $issue,
            'tindakan' => $action,
            'status_servis' => $status,
            'biaya_jasa' => $fee,
        ]);
        DB::table('tagihan_servis')->insert($stamp + [
            'id_tagihan_servis' => $bill,
            'id_servis' => $service,
            'biaya_jasa' => $fee,
            'total_tagihan' => $fee,
            'status_tagihan' => $i === 3 ? 'belum_dibayar' : 'lunas',
            'id_petugas_konfirmasi' => 'USR-004',
            'waktu_konfirmasi_biaya' => $date,
        ]);
        if ($i < 3) {
            DB::table('pembayaran_servis')->insert($stamp + [
                'id_pembayaran_servis' => "PAY-DEMO-00$i",
                'id_tagihan_servis' => $bill,
                'nomor_bukti' => "BYR-DEMO-00$i",
                'metode_pembayaran' => 'Tunai',
                'nominal_pembayaran' => $fee,
                'jumlah_diterima' => $fee,
                'status_pembayaran' => 'lunas',
                'id_kasir' => 'USR-003',
                'waktu_bayar' => $date,
            ]);
        }
        if ($i === 1) {
            DB::table('penyerahan_unit')->insert($stamp + [
                'id_penyerahan' => 'SRH-DEMO-001',
                'id_servis' => $service,
                'id_petugas' => 'USR-004',
                'nama_penerima' => DB::table('pelanggan')->where('id_pelanggan', $customer)->value('nama_pelanggan'),
                'waktu_penyerahan' => $date,
                'kelengkapan_dikembalikan' => 'Laptop dan adaptor',
            ]);
        }
    }
}
