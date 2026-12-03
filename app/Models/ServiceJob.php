<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceJob extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'wash_package_id',
        'washer_staff_id',
        'vehicle_plate',
        'vehicle_type',
        'customer_latitude',
        'customer_longitude',
        'customer_location_address',
        'booking_time',
        'add_on_service',
        'add_on_cost',
        'grand_total',
        'service_status',
        'payment_status',
        'payment_method',
        'paid_at',
        'collected_by_user_id',
    ];

    protected $casts = [
        'booking_time' => 'datetime',
        'add_on_cost' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function washPackage(): BelongsTo
    {
        return $this->belongsTo(WashPackage::class);
    }

    public function washerStaff(): BelongsTo
    {
        return $this->belongsTo(WasherStaff::class);
    }

    public function collectedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'collected_by_user_id');
    }
}
