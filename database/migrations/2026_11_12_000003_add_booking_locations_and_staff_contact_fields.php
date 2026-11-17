<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_jobs', function (Blueprint $table) {
            $table->decimal('customer_latitude', 10, 7)->nullable();
            $table->decimal('customer_longitude', 11, 7)->nullable();
        });

        Schema::table('washer_staffs', function (Blueprint $table) {
            $table->string('phone', 30)->nullable();
            $table->text('description')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('service_jobs', function (Blueprint $table) {
            $table->dropColumn(['customer_latitude', 'customer_longitude']);
        });

        Schema::table('washer_staffs', function (Blueprint $table) {
            $table->dropColumn(['phone', 'description']);
        });
    }
};
