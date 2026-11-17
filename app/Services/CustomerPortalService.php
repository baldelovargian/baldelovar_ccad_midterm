<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\ServiceJob;
use App\Models\User;
use App\Models\WashPackage;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CustomerPortalService
{
    /**
     * @return array{
     *     customer: array{name: string, phone: string, email: string},
     *     washPackages: \Illuminate\Database\Eloquent\Collection,
     *     bookings: Collection,
     *     bookingPagination: array{previous: ?string, next: ?string},
     *     summary: array{total: int, upcoming: int},
     *     nextBooking: ?string
     * }
     */
    public function dashboard(User $user, int $perPage = 10): array
    {
        $customer = Customer::query()->where('email', $user->email)->first();
        $bookingQuery = ServiceJob::query()->where('customer_id', $customer?->id ?? 0);

        $summary = (clone $bookingQuery)
            ->selectRaw(
                'COUNT(*) AS total, '.
                'SUM(CASE WHEN service_status IN (?, ?) THEN 1 ELSE 0 END) AS upcoming',
                ['pending', 'in_progress']
            )
            ->first();

        $bookings = $bookingQuery
            ->with([
                'washPackage:id,name',
                'washerStaff:id,name,phone,description',
            ])
            ->orderByDesc('booking_time')
            ->simplePaginate($perPage, [
                'id',
                'vehicle_plate',
                'vehicle_type',
                'washer_staff_id',
                'customer_latitude',
                'customer_longitude',
                'customer_location_address',
                'booking_time',
                'grand_total',
                'service_status',
                'wash_package_id',
            ], 'bookings_page')
            ->withQueryString();

        $nextBooking = $customer
            ? $customer->serviceJobs()
                ->whereIn('service_status', ['pending', 'in_progress'])
                ->orderBy('booking_time')
                ->value('booking_time')
            : null;

        return [
            'customer' => [
                'name' => $customer?->name ?? $user->name,
                'phone' => $customer?->phone ?? '',
                'email' => $user->email,
            ],
            'washPackages' => WashPackage::query()
                ->orderBy('price')
                ->get(['id', 'name', 'price', 'description', 'category']),
            'bookings' => $bookings->getCollection()->map(fn (ServiceJob $job) => [
                'id' => $job->id,
                'vehicle_plate' => $job->vehicle_plate,
                'vehicle_type' => $job->vehicle_type,
                'location_latitude' => $job->customer_latitude === null ? null : (float) $job->customer_latitude,
                'location_longitude' => $job->customer_longitude === null ? null : (float) $job->customer_longitude,
                'location_address' => $job->customer_location_address,
                'booking_time' => $job->booking_time,
                'grand_total' => $job->grand_total,
                'service_status' => $job->service_status,
                'wash_package' => $job->washPackage?->name,
                'washer_staff' => $job->washerStaff ? [
                    'name' => $job->washerStaff->name,
                    'phone' => $job->washerStaff->phone,
                    'description' => $job->washerStaff->description,
                ] : null,
            ]),
            'bookingPagination' => [
                'previous' => $bookings->previousPageUrl(),
                'next' => $bookings->nextPageUrl(),
            ],
            'summary' => [
                'total' => (int) $summary->total,
                'upcoming' => (int) $summary->upcoming,
            ],
            'nextBooking' => $nextBooking,
        ];
    }

    public function book(User $user, array $data): ServiceJob
    {
        $data = $this->sanitizeData($data);

        return DB::transaction(function () use ($user, $data) {
            $customer = Customer::query()->firstOrNew(['email' => $user->email]);
            $customer->name = $data['name'];
            $customer->phone = $data['phone'] ?? null;
            $customer->save();

            $package = WashPackage::query()->findOrFail($data['wash_package_id']);
            if ($package->category !== $data['vehicle_category']) {
                throw ValidationException::withMessages([
                    'wash_package_id' => 'Choose a package for the selected vehicle category.',
                ]);
            }

            return $customer->serviceJobs()->create([
                'wash_package_id' => $package->id,
                'vehicle_plate' => $data['vehicle_plate'],
                'vehicle_type' => $data['vehicle_type'],
                'customer_latitude' => $data['location_latitude'] ?? null,
                'customer_longitude' => $data['location_longitude'] ?? null,
                'customer_location_address' => $data['location_address'] ?? null,
                'booking_time' => $data['booking_time'],
                'add_on_cost' => 0,
                'grand_total' => $package->price,
                'service_status' => 'pending',
            ]);
        });
    }

    public function cancel(User $user, ServiceJob $serviceJob): void
    {
        DB::transaction(function () use ($user, $serviceJob) {
            $booking = ServiceJob::query()
                ->whereKey($serviceJob->id)
                ->whereHas('customer', fn ($query) => $query->where('email', $user->email))
                ->lockForUpdate()
                ->firstOrFail();

            if ($booking->service_status !== 'pending') {
                throw ValidationException::withMessages([
                    'booking' => 'Only pending bookings can be cancelled.',
                ]);
            }

            $booking->update(['service_status' => 'cancelled']);
        });
    }

    private function sanitizeData(array $data): array
    {
        foreach (['name', 'phone', 'vehicle_type'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $data[$field] = trim(preg_replace('/\s+/u', ' ', strip_tags($data[$field])));
            }
        }

        if (isset($data['vehicle_plate']) && is_string($data['vehicle_plate'])) {
            $data['vehicle_plate'] = Str::upper(
                trim(preg_replace('/\s+/u', ' ', strip_tags($data['vehicle_plate'])))
            );
        }

        return $data;
    }
}
