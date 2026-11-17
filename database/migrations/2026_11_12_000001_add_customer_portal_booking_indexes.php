<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_jobs', function (Blueprint $table) {
            $table->index(['customer_id', 'booking_time'], 'service_jobs_customer_booking_index');
            $table->index(['washer_staff_id', 'service_status'], 'service_jobs_staff_status_index');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->index('email', 'customers_email_index');
        });
    }

    public function down(): void
    {
        Schema::table('service_jobs', function (Blueprint $table) {
            $table->dropIndex('service_jobs_customer_booking_index');
            $table->dropIndex('service_jobs_staff_status_index');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropIndex('customers_email_index');
        });
    }
};
