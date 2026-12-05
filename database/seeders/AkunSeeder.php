<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AkunSeeder extends Seeder
{
    public function run(): void
    {
        // Hapus dulu jika sudah ada
        DB::table('pengguna')->whereIn('id_pengguna', ['USR-001', 'USR-002', 'USR-003', 'USR-004'])->delete();

        DB::table('pengguna')->insert([
            [
                'id_pengguna' => 'USR-001',
                'username'    => 'admin_ar',
                'password'    => Hash::make('admin123'),
                'role'        => 'pemilik',
            ],
            [
                'id_pengguna' => 'USR-002',
                'username'    => 'gudang_atox',
                'password'    => Hash::make('gudang123'),
                'role'        => 'gudang',
            ],
            [
                'id_pengguna' => 'USR-003',
                'username'    => 'kasir_penjualan',
                'password'    => Hash::make('penjualan123'),
                'role'        => 'penjualan',
            ],
            [
                'id_pengguna' => 'USR-004',
                'username'    => 'teknisi_servis',
                'password'    => Hash::make('servis123'),
                'role'        => 'service',
            ],
        ]);
    }
}
