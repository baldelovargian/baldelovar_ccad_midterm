<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('washer_staffs', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('status', ['available', 'busy', 'off_duty'])->default('available');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('washer_staffs');
    }
};