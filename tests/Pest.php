<?php

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->in('Feature');

// Isolasi kontrak Fortify bawaan. Kolom email dan 2FA hanya ada pada fixture ini.
pest()->beforeEach(function () {
    if (DB::getDriverName() !== 'sqlite' || DB::connection()->getDatabaseName() !== ':memory:') {
        throw new RuntimeException('Tes Fortify memerlukan SQLite :memory:');
    }
    DB::statement('CREATE TABLE pengguna (
        id_pengguna TEXT PRIMARY KEY, username TEXT UNIQUE, role TEXT, id_cabang TEXT,
        password TEXT, remember_token TEXT, email TEXT UNIQUE, email_verified_at TEXT,
        two_factor_secret TEXT, two_factor_recovery_codes TEXT, two_factor_confirmed_at TEXT
    )');
    DB::statement('CREATE TABLE password_reset_tokens (email TEXT PRIMARY KEY, token TEXT, created_at TEXT)');
})->in('Feature/Settings', ...array_filter(glob(__DIR__.'/Feature/Auth/*Test.php'),
    fn ($path) => !str_ends_with($path, 'StaffLoginRedirectTest.php')
));

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

function something()
{
    // ..
}
