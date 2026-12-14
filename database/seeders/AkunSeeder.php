<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AkunSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            [
                'id_pengguna' => 'USR-001',
                'username'    => 'admin_ar',
                'password'    => Hash::make('admin123'),
                'role'        => 'pemilik',
                'id_cabang' => null,
            ],
            [
                'id_pengguna' => 'USR-002',
                'username'    => 'gudang_atox',
                'password'    => Hash::make('gudang123'),
                'role'        => 'gudang',
                'id_cabang' => 'BANTUL',
            ],
            [
                'id_pengguna' => 'USR-003',
                'username'    => 'kasir_penjualan',
                'password'    => Hash::make('penjualan123'),
                'role'        => 'penjualan',
                'id_cabang' => 'BANTUL',
            ],
            [
                'id_pengguna' => 'USR-004',
                'username'    => 'teknisi_servis',
                'password'    => Hash::make('servis123'),
                'role'        => 'service',
                'id_cabang' => 'BANTUL',
            ],
        ];
        foreach (['gudang' => 'gudang', 'penjualan' => 'kasir', 'service' => 'servis'] as $role => $prefix) {
            $accounts[] = [
                'id_pengguna' => sprintf('USR-%03d', count($accounts) + 1),
                'username' => $prefix.'_kotagede',
                'password' => Hash::make(bin2hex(random_bytes(20))),
                'role' => $role,
                'id_cabang' => 'KOTAGEDE',
            ];
        }
        foreach ($accounts as $account) {
            if (DB::table('pengguna')->where('username', $account['username'])->orWhere('id_pengguna', $account['id_pengguna'])->exists()) {
                continue;
            }
            if (!$account['id_cabang'] || DB::table('toko')->where('id_toko', $account['id_cabang'])->exists()) {
                DB::table('pengguna')->insert($account);
            }
        }
    }
}
