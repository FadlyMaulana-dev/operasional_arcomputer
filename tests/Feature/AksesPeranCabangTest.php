<?php

use App\Http\Middleware\AksesCabang;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

test('akses operasional mengikuti peran dan cabang aktif', function () {
    $this->assertSame(':memory:', DB::connection()->getDatabaseName());
    DB::unprepared(<<<'SQL'
        CREATE TABLE toko (id_toko TEXT, nama_toko TEXT, is_active INTEGER, is_pusat INTEGER);
        INSERT INTO toko VALUES ('A','Pusat',1,1),('B','Cabang',1,0),('C','Tutup',0,0);
        CREATE TABLE lokasi_penyimpanan (id_lokasi TEXT, id_cabang TEXT);
        INSERT INTO lokasi_penyimpanan VALUES ('RA','A'),('RB','B');
        CREATE TABLE servis (id_servis TEXT, id_cabang TEXT);
        INSERT INTO servis VALUES ('SA','A'),('SB','B');
        CREATE TABLE tagihan_servis (id_tagihan_servis TEXT, id_servis TEXT);
        INSERT INTO tagihan_servis VALUES ('TA','SA'),('TB','SB');
    SQL);

    // Uji middleware pada rute aplikasi tanpa menjalankan transaksi di controller.
    $check = function ($role, $branch, $action, $allowed, $data = []) {
        [$method, $path] = explode(' ', $action);
        $request = Request::create($path, $method, $data);
        $route = app('router')->getRoutes()->match($request);
        $this->assertContains(AksesCabang::class, $route->middleware());
        $request->setRouteResolver(fn () => $route);
        $request->setUserResolver(fn () => new User(['role' => $role, 'id_cabang' => $branch]));
        try {
            $status = (new AksesCabang)->handle($request, fn () => 200);
        } catch (HttpException $e) {
            $status = $e->getStatusCode();
        }
        $this->assertSame($allowed ? 200 : 403, $status, "$role $branch $action");
    };

    foreach (['GET /dashboard', 'GET /pengguna', 'GET /laporan/stok', 'GET /stok', 'POST /stok/opname',
        'POST /stok/transfer', 'POST /penjualan', 'GET /servis', 'GET /pengadaan'] as $action) {
        $check('admin', null, $action, true);
    }
    foreach (['POST /stok/opname/OP/konfirmasi', 'POST /stok/transfer/TR/keputusan',
        'POST /stok/transfer/TR/selesaikan-selisih', 'POST /pengadaan/pengajuan/P/periksa',
        'POST /pengadaan/po/P/approve', 'POST /pembelian/P/approve'] as $action) {
        $check('admin', null, $action, false);
        $check('pemilik', null, $action, true);
    }

    foreach (['pemilik', 'gudang', 'penjualan', 'service', 'servise'] as $role) {
        $owner = $role === 'pemilik';
        $branch = $owner ? null : 'B';
        $check($role, $branch, 'GET /dashboard', true);
        foreach (['GET /pengguna', 'GET /laporan/stok', 'GET /laporan/servis',
            'GET /laporan/penjualan', 'GET /laporan/pembelian', 'POST /pengadaan/po/P/approve',
            'POST /stok/minimum', 'POST /stok/transfer/T/keputusan', 'POST /stok/opname/O/konfirmasi'] as $action) {
            $check($role, $branch, $action, $owner);
        }
        $check($role, $branch, 'POST /stok/opname', $owner || $role === 'gudang', ['id_lokasi' => 'RB']);
        $check($role, $branch, 'POST /penjualan', $owner || $role === 'penjualan', ['id_cabang' => 'B']);
        $check($role, $branch, 'GET /servis/SB', $owner || in_array($role, ['service', 'servise']));
        $check($role, $branch, 'GET /servis/SB/nota', $role !== 'gudang');
        $check($role, $branch, 'POST /servis/tagihan/TB/bayar', $owner || $role === 'penjualan');
    }
    $check('gudang', 'A', 'POST /pengadaan/pengajuan/R/periksa', false);
    $check('gudang', 'B', 'POST /pengadaan/pengajuan/R/periksa', false);
    $check('gudang', 'B', 'POST /stok/opname', false, ['id_lokasi' => 'RA']);
    $check('penjualan', 'B', 'POST /penjualan', false, ['id_cabang' => 'A']);
    $check('penjualan', 'B', 'POST /servis/tagihan/TA/bayar', false);
    $check('penjualan', 'B', 'GET /servis/SA/nota', false);
    $check('service', 'B', 'GET /servis/SA', false);
    $check('service', 'C', 'GET /dashboard', false);
    $check('gudang', null, 'GET /dashboard', false);
    $check('unknown', 'A', 'GET /dashboard', false);
});

test('admin dan pemilik terpisah tanpa mengganti sandi admin atau menggandakan akun', function () {
    $this->assertSame(':memory:', DB::connection()->getDatabaseName());
    DB::statement('CREATE TABLE pengguna (id_pengguna TEXT PRIMARY KEY, username TEXT UNIQUE, password TEXT, role TEXT, id_cabang TEXT)');
    $admin = User::create([
        'id_pengguna' => 'USR-001', 'username' => 'admin_ar', 'role' => 'pemilik',
        'password' => 'temporary-admin-test',
    ]);
    $seeder = new \Database\Seeders\AkunSeeder();
    $seeder->pisahkanPemilik('temporary-owner-test');
    $seeder->pisahkanPemilik('temporary-owner-test');
    expect(User::count())->toBe(2);
    expect($admin->fresh()->role)->toBe('admin');
    expect($admin->fresh()->password)->toBe($admin->password);
    $owner = User::where('username', 'pemilik_ar')->sole();
    expect($owner->role)->toBe('pemilik');
    expect($owner->cabangAktif())->toBeTrue();
    expect($admin->fresh()->cabangAktif())->toBeTrue();
    $this->post('/login', ['username' => 'admin_ar', 'password' => 'temporary-admin-test', 'role' => 'pemilik'])->assertSessionHasErrors('role');
    $this->post('/login', ['username' => 'admin_ar', 'password' => 'temporary-admin-test', 'role' => 'admin'])->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($admin->fresh());
    $this->post('/pengguna', ['role' => 'pemilik'])->assertForbidden();
    $this->put('/pengguna/'.$owner->getKey(), ['role' => 'admin'])->assertForbidden();
    $this->delete('/pengguna/'.$owner->getKey())->assertForbidden();
    $this->post('/pengadaan/po/P/approve')->assertForbidden();
    $this->post('/stok/opname/OP/konfirmasi')->assertForbidden();
    $this->post('/stok/transfer/TR/keputusan')->assertForbidden();
    expect($owner->fresh()->role)->toBe('pemilik');
    $this->post('/logout');
    $this->post('/login', ['username' => 'pemilik_ar', 'password' => 'temporary-owner-test', 'role' => 'pemilik'])->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($owner);
});
