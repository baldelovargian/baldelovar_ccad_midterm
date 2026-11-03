<?php

namespace App\Services;

use App\Models\ServiceJob;
use App\Models\WashPackage;
use App\Models\WasherStaff;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CarWashSchedulingService
{
    /**
     * Get paginated service jobs with eager loaded relationships and search filtering.
     */
    public function paginate(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return ServiceJob::with(['customer', 'washPackage', 'washerStaff'])
            ->when($search, function ($query, $search) {
                $query->where('vehicle_plate', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    });
            })
            ->latest()
            ->paginate($perPage);
    }

    /**
     * Sanitize incoming data before saving.
     */
    public function sanitizeData(array $data): array
    {
        if (isset($data['vehicle_plate']) && is_string($data['vehicle_plate'])) {
            $data['vehicle_plate'] = Str::upper(
                trim(preg_replace('/\s+/u', ' ', strip_tags($data['vehicle_plate'])))
            );
        }

        if (isset($data['vehicle_type']) && is_string($data['vehicle_type'])) {
            $data['vehicle_type'] = trim(
                preg_replace('/\s+/u', ' ', strip_tags($data['vehicle_type']))
            );
        }

        if (isset($data['add_on_service']) && is_string($data['add_on_service'])) {
            $data['add_on_service'] = trim(
                preg_replace('/\s+/u', ' ', strip_tags($data['add_on_service']))
            );
        }

        return $data;
    }

    /**
     * Create a new service job with sanitized data and calculated total cost.
     */
    public function createServiceJob(array $data): ServiceJob
    {
        return DB::transaction(function () use ($data) {
            $data = $this->sanitizeData($data);

            $vehiclePlate = $data['vehicle_plate'];

            $this->verifyWasherAvailability($data['washer_staff_id'], $data['booking_time']);

            $package = WashPackage::findOrFail($data['wash_package_id']);
            $addOnCost = $data['add_on_cost'] ?? 0.00;
            $grandTotal = $package->price + $addOnCost;

            return ServiceJob::create([
                'customer_id' => $data['customer_id'],
                'wash_package_id' => $data['wash_package_id'],
                'washer_staff_id' => $data['washer_staff_id'],
                'vehicle_plate' => $vehiclePlate,
                'vehicle_type' => $data['vehicle_type'],
                'booking_time' => $data['booking_time'],
                'add_on_service' => $data['add_on_service'] ?? null,
                'add_on_cost' => $addOnCost,
                'grand_total' => $grandTotal,
                'service_status' => $data['service_status'] ?? 'pending',
            ]);
        });
    }

    /**
     * Update an existing service job.
     */
    public function updateServiceJob(ServiceJob $serviceJob, array $data): ServiceJob
    {
        return DB::transaction(function () use ($serviceJob, $data) {
            $data = $this->sanitizeData($data);

            $washerId = $data['washer_staff_id'] ?? $serviceJob->washer_staff_id;
            $bookingTime = $data['booking_time'] ?? $serviceJob->booking_time->toDateTimeString();

            if (isset($data['washer_staff_id']) || isset($data['booking_time'])) {
                $this->verifyWasherAvailability((int) $washerId, $bookingTime, $serviceJob->id);
            }

            $packageId = $data['wash_package_id'] ?? $serviceJob->wash_package_id;
            $package = WashPackage::findOrFail($packageId);
            $addOnCost = $data['add_on_cost'] ?? $serviceJob->add_on_cost;

            $data['grand_total'] = $package->price + $addOnCost;

            $serviceJob->update($data);

            return $serviceJob->fresh();
        });
    }

    public function deleteServiceJob(ServiceJob $serviceJob): void
    {
        DB::transaction(fn () => $serviceJob->delete());
    }

    /**
     * Verify washer staff availability within a 45-minute booking window.
     */
    protected function verifyWasherAvailability(int $washerId, string $bookingTime, ?int $excludeJobId = null): void
    {
        $staff = WasherStaff::findOrFail($washerId);
        if ($staff->status === 'off_duty') {
            throw ValidationException::withMessages([
                'washer_staff_id' => 'The selected washer staff member is off-duty.',
            ]);
        }

        $query = ServiceJob::where('washer_staff_id', $washerId)
            ->where('service_status', '!=', 'cancelled')
            ->when($excludeJobId, fn($q) => $q->where('id', '!=', $excludeJobId));

        if (DB::getDriverName() === 'sqlite') {
            $query->whereRaw('ABS((strftime(\'%s\', ?) - strftime(\'%s\', booking_time)) / 60.0) < 45', [$bookingTime]);
        } else {
            $query->whereRaw('ABS(TIMESTAMPDIFF(MINUTE, booking_time, ?)) < 45', [$bookingTime]);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'booking_time' => 'The selected washer staff is unavailable at this scheduled booking time slot.',
            ]);
        }
    }
}