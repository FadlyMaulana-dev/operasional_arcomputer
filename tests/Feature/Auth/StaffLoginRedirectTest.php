<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

test('staff login after visiting an owner report opens the dashboard and keeps the report restricted', function () {
    config(['database.default' => 'login_test', 'database.connections.login_test' => [
        'driver' => 'sqlite', 'database' => ':memory:',
    ]]);
    DB::statement('CREATE TABLE toko (id_toko TEXT PRIMARY KEY, is_active INTEGER, is_pusat INTEGER)');
    DB::statement('CREATE TABLE pengguna (id_pengguna TEXT PRIMARY KEY, username TEXT, password TEXT, role TEXT, id_cabang TEXT)');
    DB::table('toko')->insert(['id_toko' => 'KTG', 'is_active' => 1, 'is_pusat' => 0]);
    User::create([
        'id_pengguna' => 'test', 'username' => 'staff_test', 'role' => 'gudang',
        'id_cabang' => 'KTG', 'password' => Hash::make('password'),
    ]);

    $this->get('/laporan/stok')->assertRedirect(route('login'));
    $this->post('/login', ['username' => 'staff_test', 'password' => 'password'])
        ->assertRedirect(route('dashboard'))
        ->assertSessionMissing('url.intended');
    $this->assertAuthenticated();
    $this->get('/laporan/stok')->assertForbidden();
});
