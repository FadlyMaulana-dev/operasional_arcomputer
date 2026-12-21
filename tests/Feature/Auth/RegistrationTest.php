<?php

use Laravel\Fortify\Features;

test('public registration screen is closed', function () {
    expect(Features::enabled(Features::registration()))->toBeFalse();
    $this->get('/register')->assertNotFound();
});

test('public registration cannot create an owner', function () {
    $this->post('/register', [
        'username' => 'unauthorized_owner', 'password' => 'secret123', 'role' => 'pemilik',
    ])->assertNotFound();
    $this->assertGuest();
    $this->assertDatabaseCount('pengguna', 0);
});
