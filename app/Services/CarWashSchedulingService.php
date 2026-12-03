<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\ServiceJob;
use App\Models\WasherStaff;
use App\Models\WashPackage;
use App\Notifications\BookingAssignedNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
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
        return ServiceJob::with([
            'customer:id,name',
            'washPackage:id,name,price',
            'washerStaff:id,name,status',
            'collectedBy:id,name',
        ])
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('vehicle_plate', 'like', "%{$search}%")
                        ->orWhereHas('customer', function ($query) use ($search) {
                            $query->where('name', 'like', "%{$search}%");
                        });
                });
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Get the related records needed to populate service-job forms.
     *
     * @return array{customers: Collection<int, Customer>, washPackages: Collection<int, WashPackage>, washerStaff: Collection<int, WasherStaff>}
     */
    public function formOptions(): array
    {
        return [
            'customers' => Customer::query()->orderBy('name')->get(['id', 'name']),
            'washPackages' => WashPackage::query()->orderBy('name')->get(['id', 'name', 'price']),
            'washerStaff' => WasherStaff::query()->orderBy('name')->get(['id', 'name', 'status']),
        ];
    }

    /**
     * Sanitize incoming data before saving.
     */
    public function sanitizeData(array $data): array
    {
        if (isset($data['vehicle_plate']) && is_string($data['vehicle_plate'])) {
            $data['vehicle_plate'] = Str::upper($this->sanitizeText($data['vehicle_plate']));
        }

        if (isset($data['vehicle_type']) && is_string($data['vehicle_type'])) {
            $data['vehicle_type'] = $this->sanitizeText($data['vehicle_type']);
        }

        if (isset($data['add_on_service']) && is_string($data['add_on_service'])) {
            $data['add_on_service'] = $this->sanitizeText($data['add_on_service']);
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

            $serviceJob = ServiceJob::create([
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

            $serviceJob->load('washerStaff.user');
            $serviceJob->washerStaff?->user?->notify(new BookingAssignedNotification($serviceJob));

            return $serviceJob;
        });
    }

    /**
     * Update an existing service job.
     */
    public function updateServiceJob(ServiceJob $serviceJob, array $data): ServiceJob
    {
        return DB::transaction(function () use ($serviceJob, $data) {
            $serviceJob = ServiceJob::query()->lockForUpdate()->findOrFail($serviceJob->id);

            if ($serviceJob->service_status === 'cancelled') {
                throw ValidationException::withMessages([
                    'booking' => 'Cancelled bookings cannot be edited.',
                ]);
            }

            $data = $this->sanitizeData($data);

            $washerId = $data['washer_staff_id'] ?? $serviceJob->washer_staff_id;
            $bookingTime = $data['booking_time'] ?? $serviceJob->booking_time->toDateTimeString();
            $isReassigning = isset($data['washer_staff_id'])
                && (int) $washerId !== (int) $serviceJob->washer_staff_id;

            if (isset($data['washer_staff_id']) || isset($data['booking_time'])) {
                $this->verifyWasherAvailability((int) $washerId, $bookingTime, $serviceJob->id, $isReassigning);
            }

            $packageId = $data['wash_package_id'] ?? $serviceJob->wash_package_id;
            $package = WashPackage::findOrFail($packageId);
            $addOnCost = $data['add_on_cost'] ?? $serviceJob->add_on_cost;

            $data['grand_total'] = $package->price + $addOnCost;

            if ($serviceJob->payment_status === 'paid') {
                $totalChanged = number_format((float) $data['grand_total'], 2, '.', '')
                    !== number_format((float) $serviceJob->grand_total, 2, '.', '');
                $statusChanged = isset($data['service_status'])
                    && $data['service_status'] !== $serviceJob->service_status;

                if ($totalChanged || $statusChanged) {
                    throw ValidationException::withMessages([
                        'booking' => 'Paid bookings cannot have their total or service status changed.',
                    ]);
                }
            }

            $previousWasherId = $serviceJob->washer_staff_id;
            $serviceJob->update($data);
            $newWasherId = $serviceJob->washer_staff_id;

            if ($newWasherId && $newWasherId !== $previousWasherId) {
                $serviceJob->load('washerStaff.user');
                $serviceJob->washerStaff?->user?->notify(new BookingAssignedNotification($serviceJob));
            }

            return $serviceJob;
        });
    }

    public function deleteServiceJob(ServiceJob $serviceJob): void
    {
        DB::transaction(function () use ($serviceJob) {
            $serviceJob = ServiceJob::query()->lockForUpdate()->findOrFail($serviceJob->id);

            if ($serviceJob->payment_status === 'paid') {
                throw ValidationException::withMessages([
                    'delete' => 'Paid bookings cannot be deleted.',
                ]);
            }

            $serviceJob->delete();
        });
    }

    private function sanitizeText(string $value): string
    {
        $value = preg_replace('/\s+/u', ' ', strip_tags($value));

        return trim(is_string($value) ? $value : '');
    }

    /**
     * Verify washer staff availability within a 45-minute booking window.
     */
    protected function verifyWasherAvailability(
        int $washerId,
        string $bookingTime,
        ?int $excludeJobId = null,
        bool $requireAvailable = true
    ): void {
        $staff = WasherStaff::findOrFail($washerId);
        if ($requireAvailable && $staff->status !== 'available') {
            throw ValidationException::withMessages([
                'washer_staff_id' => 'Select a washer staff member who is currently available.',
            ]);
        }

        $query = ServiceJob::where('washer_staff_id', $washerId)
            ->where('service_status', '!=', 'cancelled')
            ->when($excludeJobId, fn ($q) => $q->where('id', '!=', $excludeJobId));

        $bookingAt = Carbon::parse($bookingTime);
        $query
            ->where('booking_time', '>', $bookingAt->copy()->subMinutes(45)->toDateTimeString())
            ->where('booking_time', '<', $bookingAt->copy()->addMinutes(45)->toDateTimeString());

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'booking_time' => 'The selected washer staff is unavailable at this scheduled booking time slot.',
            ]);
        }

        $hasActiveBooking = ServiceJob::query()
            ->where('washer_staff_id', $washerId)
            ->where('service_status', 'in_progress')
            ->when($excludeJobId, fn ($query) => $query->where('id', '!=', $excludeJobId))
            ->exists();

        if ($hasActiveBooking) {
            throw ValidationException::withMessages([
                'washer_staff_id' => 'This washer is already working on another booking.',
            ]);
        }
    }
}
