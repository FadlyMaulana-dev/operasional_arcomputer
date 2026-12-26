<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AkunSeeder extends Seeder
{
    public function run(): void
    {
        if (!DB::table('pengguna')->where('username', 'pemilik_ar')->exists()) {
            $password = $this->command?->secret('Kata sandi baru pemilik_ar (minimal 12 karakter)');
            $this->pisahkanPemilik((string) $password);
        }

        $accounts = [
            [
                'id_pengguna' => 'USR-001',
                'username'    => 'admin_ar',
                'password'    => Hash::make(bin2hex(random_bytes(20))),
                'role'        => 'admin',
                'id_cabang' => null,
            ],
            [
                'id_pengguna' => 'USR-002',
                'username'    => 'gudang_b',
                'password'    => Hash::make(bin2hex(random_bytes(20))),
                'role'        => 'gudang',
                'id_cabang' => 'BANTUL',
            ],
            [
                'id_pengguna' => 'USR-003',
                'username'    => 'kasir_b',
                'password'    => Hash::make(bin2hex(random_bytes(20))),
                'role'        => 'penjualan',
                'id_cabang' => 'BANTUL',
            ],
            [
                'id_pengguna' => 'USR-004',
                'username'    => 'teknisi_b',
                'password'    => Hash::make(bin2hex(random_bytes(20))),
                'role'        => 'service',
                'id_cabang' => 'BANTUL',
            ],
        ];
        foreach (['gudang' => 'gudang', 'penjualan' => 'kasir', 'service' => 'teknisi'] as $role => $prefix) {
            $accounts[] = [
                'id_pengguna' => sprintf('USR-%03d', count($accounts) + 1),
                'username' => $prefix.'_k',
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

    public function pisahkanPemilik(#[\SensitiveParameter] string $password): void
    {
        DB::transaction(function () use ($password) {
            $admin = DB::table('pengguna')->where('username', 'admin_ar')->lockForUpdate()->first();
            $owner = DB::table('pengguna')->where('username', 'pemilik_ar')->lockForUpdate()->first();
            if ($owner && $owner->role === 'pemilik' && $admin?->role === 'admin') {
                return;
            }
            if ($owner || ($admin && (!in_array($admin->role, ['pemilik', 'admin'], true) || $admin->id_cabang !== null))) {
                throw new \RuntimeException('Periksa akun admin_ar dan pemilik_ar sebelum pemisahan.');
            }
            if (strlen($password) < 12 || ($admin && Hash::check($password, $admin->password))) {
                throw new \InvalidArgumentException('Gunakan kata sandi Pemilik yang unik minimal 12 karakter.');
            }
            DB::table('pengguna')->insert([
                'id_pengguna' => DB::table('pengguna')->where('id_pengguna', 'USR-008')->exists()
                    ? 'USR-'.strtoupper(bin2hex(random_bytes(5))) : 'USR-008',
                'username' => 'pemilik_ar', 'role' => 'pemilik', 'id_cabang' => null,
                'password' => Hash::make($password),
            ]);
            if ($admin?->role === 'pemilik') {
                DB::table('pengguna')->where('id_pengguna', $admin->id_pengguna)->update(['role' => 'admin']);
            }
        });
    }
}
