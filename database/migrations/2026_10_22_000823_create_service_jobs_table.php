<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('service_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->onDelete('cascade');
            $table->foreignId('wash_package_id')->constrained('wash_packages')->onDelete('restrict');
            $table->foreignId('washer_staff_id')->nullable()->constrained('washer_staffs')->onDelete('set null');
            $table->string('vehicle_plate')->index();
            $table->string('vehicle_type');
            $table->dateTime('booking_time')->index();
            $table->string('add_on_service')->nullable();
            $table->decimal('add_on_cost', 10, 2)->default(0.00);
            $table->decimal('grand_total', 10, 2);
            $table->enum('service_status', ['pending', 'in_progress', 'completed', 'cancelled'])->default('pending');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_jobs');
    }
};