<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supplier', function (Blueprint $table) {
            $table->string('email', 254)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('supplier', fn (Blueprint $table) => $table->dropColumn('email'));
    }
};
