<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class DummyDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $now = Carbon::now();

        // 1. Kategori
        $kategoris = [
            ['id_kategori' => 'KAT-001', 'nama_kategori' => 'Komputer & Laptop', 'deskripsi' => 'Perangkat PC dan Laptop'],
            ['id_kategori' => 'KAT-002', 'nama_kategori' => 'Aksesoris', 'deskripsi' => 'Mouse, Keyboard, Headset'],
            ['id_kategori' => 'KAT-003', 'nama_kategori' => 'Printer & Scanner', 'deskripsi' => 'Printer, Tinta, Scanner'],
            ['id_kategori' => 'KAT-004', 'nama_kategori' => 'Perangkat Jaringan', 'deskripsi' => 'Router, Switch, Kabel LAN'],
        ];
        foreach($kategoris as $k) {
            DB::table('kategori')->updateOrInsert(['id_kategori' => $k['id_kategori']], $k);
        }

        // 2. Supplier
        $suppliers = [
            ['id_supplier' => 'SUP-001', 'nama_supplier' => 'PT Asus Indonesia', 'alamat' => 'Jakarta Pusat', 'no_hp' => '08111222333'],
            ['id_supplier' => 'SUP-002', 'nama_supplier' => 'CV Lenovo Tech', 'alamat' => 'Bandung', 'no_hp' => '08222333444'],
            ['id_supplier' => 'SUP-003', 'nama_supplier' => 'Epson Distributor', 'alamat' => 'Surabaya', 'no_hp' => '08333444555'],
        ];
        foreach($suppliers as $s) {
            DB::table('supplier')->updateOrInsert(['id_supplier' => $s['id_supplier']], $s);
        }

        // 3. Pelanggan
        $pelanggans = [
            ['id_pelanggan' => 'PLG-001', 'nama_pelanggan' => 'Budi Santoso', 'no_hp' => '08123456789', 'email' => 'budi@example.com', 'alamat' => 'Jl. Merdeka No. 1'],
            ['id_pelanggan' => 'PLG-002', 'nama_pelanggan' => 'Siti Aminah', 'no_hp' => '08987654321', 'email' => 'siti@example.com', 'alamat' => 'Jl. Sudirman No. 2'],
            ['id_pelanggan' => 'PLG-003', 'nama_pelanggan' => 'Andi Wijaya', 'no_hp' => '08555666777', 'email' => 'andi@example.com', 'alamat' => 'Jl. Diponegoro No. 3'],
        ];
        foreach($pelanggans as $p) {
            DB::table('pelanggan')->updateOrInsert(['id_pelanggan' => $p['id_pelanggan']], $p);
        }

        // 4. Barang
        $barangs = [
            [
                'id_barang' => 'BRG-001', 'id_kategori' => 'KAT-001', 'nama_barang' => 'Laptop Asus ROG',
                'harga_beli' => 15000000, 'harga_jual' => 17000000, 'stok_gudang' => 10, 'stok_toko' => 2, 'total_stok' => 12
            ],
            [
                'id_barang' => 'BRG-002', 'id_kategori' => 'KAT-001', 'nama_barang' => 'Laptop Lenovo Thinkpad',
                'harga_beli' => 12000000, 'harga_jual' => 14000000, 'stok_gudang' => 15, 'stok_toko' => 3, 'total_stok' => 18
            ],
            [
                'id_barang' => 'BRG-003', 'id_kategori' => 'KAT-002', 'nama_barang' => 'Mouse Logitech Wireless',
                'harga_beli' => 150000, 'harga_jual' => 250000, 'stok_gudang' => 50, 'stok_toko' => 10, 'total_stok' => 60
            ],
            [
                'id_barang' => 'BRG-004', 'id_kategori' => 'KAT-003', 'nama_barang' => 'Printer Epson L3110',
                'harga_beli' => 2000000, 'harga_jual' => 2500000, 'stok_gudang' => 5, 'stok_toko' => 2, 'total_stok' => 7
            ],
            [
                'id_barang' => 'BRG-005', 'id_kategori' => 'KAT-004', 'nama_barang' => 'Router TP-Link',
                'harga_beli' => 300000, 'harga_jual' => 450000, 'stok_gudang' => 20, 'stok_toko' => 5, 'total_stok' => 25
            ],
        ];
        foreach($barangs as $b) {
            DB::table('barang')->updateOrInsert(['id_barang' => $b['id_barang']], $b);
        }

        // 5. Penjualan & Detail
        $penjualans = [
            ['id_penjualan' => 'TRX-P-001', 'id_pelanggan' => 'PLG-001', 'id_pengguna' => 'USR-003', 'tanggal_penjualan' => $now->copy()->subDays(2)->format('Y-m-d'), 'metode_pembayaran' => 'Cash', 'total_bayar' => 17250000],
            ['id_penjualan' => 'TRX-P-002', 'id_pelanggan' => 'PLG-002', 'id_pengguna' => 'USR-003', 'tanggal_penjualan' => $now->copy()->subDays(1)->format('Y-m-d'), 'metode_pembayaran' => 'Transfer', 'total_bayar' => 2500000],
        ];
        foreach($penjualans as $pj) {
            DB::table('penjualan')->updateOrInsert(['id_penjualan' => $pj['id_penjualan']], $pj);
        }
        
        $detail_penjualan = [
            ['id_detail_penjualan' => 'DPJ-001', 'id_penjualan' => 'TRX-P-001', 'id_barang' => 'BRG-001', 'jumlah' => 1, 'harga' => 17000000, 'subtotal' => 17000000],
            ['id_detail_penjualan' => 'DPJ-002', 'id_penjualan' => 'TRX-P-001', 'id_barang' => 'BRG-003', 'jumlah' => 1, 'harga' => 250000, 'subtotal' => 250000],
            ['id_detail_penjualan' => 'DPJ-003', 'id_penjualan' => 'TRX-P-002', 'id_barang' => 'BRG-004', 'jumlah' => 1, 'harga' => 2500000, 'subtotal' => 2500000],
        ];
        foreach($detail_penjualan as $dpj) {
            DB::table('detail_penjualan')->updateOrInsert(['id_detail_penjualan' => $dpj['id_detail_penjualan']], $dpj);
        }

        // 6. Pembelian & Detail
        $pembelians = [
            ['id_pembelian' => 'TRX-B-001', 'id_supplier' => 'SUP-001', 'id_pengguna' => 'USR-002', 'tanggal_pembelian' => $now->copy()->subDays(5)->format('Y-m-d'), 'total_pembelian' => 30000000],
        ];
        foreach($pembelians as $pb) {
            DB::table('pembelian')->updateOrInsert(['id_pembelian' => $pb['id_pembelian']], $pb);
        }
        
        $detail_pembelian = [
            ['id_detail_pembelian' => 'DPB-001', 'id_pembelian' => 'TRX-B-001', 'id_barang' => 'BRG-001', 'jumlah' => 2, 'harga_beli' => 15000000, 'subtotal' => 30000000],
        ];
        foreach($detail_pembelian as $dpb) {
            DB::table('detail_pembelian')->updateOrInsert(['id_detail_pembelian' => $dpb['id_detail_pembelian']], $dpb);
        }

        // 7. Servis
        $servis = [
            ['id_servis' => 'SRV-001', 'id_pelanggan' => 'PLG-003', 'id_pengguna' => 'USR-004', 'tanggal_servis' => $now->copy()->subDays(1)->format('Y-m-d'), 'keluhan' => 'Laptop mati total', 'status_servis' => 'Proses', 'biaya_jasa' => 150000],
            ['id_servis' => 'SRV-002', 'id_pelanggan' => 'PLG-001', 'id_pengguna' => 'USR-004', 'tanggal_servis' => $now->copy()->format('Y-m-d'), 'keluhan' => 'Install ulang Windows', 'status_servis' => 'Menunggu', 'biaya_jasa' => 100000],
        ];
        foreach($servis as $sv) {
            DB::table('servis')->updateOrInsert(['id_servis' => $sv['id_servis']], $sv);
        }

        // 8. Mutasi Stok
        $mutasi = [
            ['id_mutasi' => 'MTS-001', 'id_barang' => 'BRG-001', 'tanggal_mutasi' => $now->copy()->subDays(1)->format('Y-m-d'), 'jenis_mutasi' => 'Masuk', 'jumlah' => 2, 'keterangan' => 'Pembelian dari supplier'],
            ['id_mutasi' => 'MTS-002', 'id_barang' => 'BRG-001', 'tanggal_mutasi' => $now->copy()->format('Y-m-d'), 'jenis_mutasi' => 'Keluar', 'jumlah' => 1, 'keterangan' => 'Penjualan ke pelanggan'],
        ];
        foreach($mutasi as $mt) {
            DB::table('mutasi_stok')->updateOrInsert(['id_mutasi' => $mt['id_mutasi']], $mt);
        }
    }
}
