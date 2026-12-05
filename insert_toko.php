<?php

use Illuminate\Support\Facades\DB;
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

DB::insert("INSERT IGNORE INTO toko (id_toko, nama_toko) VALUES ('BANTUL', 'Bantul'), ('KOTAGEDE', 'Kotagede')");
echo "Inserted stores.\n";
