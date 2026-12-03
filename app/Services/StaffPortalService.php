<?php

namespace App\Services;

use App\Models\ServiceJob;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StaffPortalService
{
    /**
     * @return array{
     *     staff: array{name: string, status: ?string},
     *     linked: bool,
     *     bookings: Collection,
     *     bookingPagination: array{previous: ?string, next: ?string},
     *     summary: array{total: int, active: int},
     *     notifications: Collection
     * }
     */
    public function dashboard(User $user, int $perPage = 10): array
    {
        $staff = $user->washerStaff;
        $bookingQuery = ServiceJob::query()->where('washer_staff_id', $staff?->id ?? 0);

        $summary = (clone $bookingQuery)
            ->selectRaw(
                'COUNT(*) AS total, '.
                'SUM(CASE WHEN service_status IN (?, ?) THEN 1 ELSE 0 END) AS active',
                ['pending', 'in_progress']
            )
            ->first();

        $now = now()->toDateTimeString();
        $bookings = $bookingQuery
            ->with(['customer:id,name', 'washPackage:id,name'])
            ->orderByRaw('CASE WHEN booking_time >= ? THEN 0 ELSE 1 END', [$now])
            ->orderByRaw('CASE WHEN booking_time >= ? THEN booking_time END ASC', [$now])
            ->orderByRaw('CASE WHEN booking_time < ? THEN booking_time END DESC', [$now])
            ->orderByDesc('id')
            ->simplePaginate($perPage, [
                'id',
                'customer_id',
                'wash_package_id',
                'vehicle_plate',
                'vehicle_type',
                'customer_latitude',
                'customer_longitude',
                'customer_location_address',
                'booking_time',
                'service_status',
                'grand_total',
                'payment_status',
            ], 'bookings_page')
            ->withQueryString();

        return [
            'staff' => [
                'name' => $staff?->name ?? $user->name,
                'status' => $staff?->status,
            ],
            'linked' => $staff !== null,
            'bookings' => $bookings->getCollection()->map(fn (ServiceJob $job) => [
                'id' => $job->id,
                'vehicle_plate' => $job->vehicle_plate,
                'vehicle_type' => $job->vehicle_type,
                'location_latitude' => $job->customer_latitude === null ? null : (float) $job->customer_latitude,
                'location_longitude' => $job->customer_longitude === null ? null : (float) $job->customer_longitude,
                'location_address' => $job->customer_location_address,
                'booking_time' => $job->booking_time,
                'service_status' => $job->service_status,
                'grand_total' => $job->grand_total,
                'payment_status' => $job->payment_status,
                'customer' => $job->customer?->name,
                'wash_package' => $job->washPackage?->name,
            ]),
            'bookingPagination' => [
                'previous' => $bookings->previousPageUrl(),
                'next' => $bookings->nextPageUrl(),
            ],
            'summary' => [
                'total' => (int) $summary->total,
                'active' => (int) $summary->active,
            ],
            'notifications' => $user->notifications()
                ->latest()
                ->limit(20)
                ->get()
                ->map(fn ($notification) => [
                    'id' => $notification->id,
                    'data' => $notification->data,
                    'read_at' => $notification->read_at,
                    'created_at' => $notification->created_at,
                ]),
        ];
    }

    public function markNotificationRead(User $user, string $notificationId): void
    {
        $user->notifications()->whereKey($notificationId)->firstOrFail()->markAsRead();
    }

    public function deleteNotification(User $user, string $notificationId): void
    {
        $user->notifications()->whereKey($notificationId)->firstOrFail()->delete();
    }

    public function updateAvailability(User $user, string $status): void
    {
        DB::transaction(function () use ($user, $status) {
            $staff = $user->washerStaff()->lockForUpdate()->firstOrFail();
            $staff->update(['status' => $status]);
        });
    }

    public function updateBookingStatus(User $user, ServiceJob $serviceJob, string $status): void
    {
        DB::transaction(function () use ($user, $serviceJob, $status) {
            $booking = ServiceJob::query()
                ->whereKey($serviceJob->id)
                ->whereHas('washerStaff', fn ($query) => $query->where('user_id', $user->id))
                ->lockForUpdate()
                ->firstOrFail();

            $allowedNextStatus = $booking->service_status === 'pending'
                ? 'in_progress'
                : ($booking->service_status === 'in_progress' ? 'completed' : null);

            if ($status !== $allowedNextStatus) {
                throw ValidationException::withMessages([
                    'service_status' => 'Update the booking to the next service status.',
                ]);
            }

            $booking->update(['service_status' => $status]);
        });
    }

    public function recordCashPayment(User $user, ServiceJob $serviceJob): void
    {
        DB::transaction(function () use ($user, $serviceJob) {
            $booking = ServiceJob::query()
                ->whereKey($serviceJob->id)
                ->whereHas('washerStaff', fn ($query) => $query->where('user_id', $user->id))
                ->lockForUpdate()
                ->firstOrFail();

            if ($booking->service_status !== 'completed') {
                throw ValidationException::withMessages([
                    'payment' => 'You can record cash only after completing the booking.',
                ]);
            }

            if ($booking->payment_status !== 'unpaid') {
                throw ValidationException::withMessages([
                    'payment' => 'This booking has already been paid.',
                ]);
            }

            $booking->update([
                'payment_status' => 'paid',
                'payment_method' => 'cash',
                'paid_at' => now(),
                'collected_by_user_id' => $user->id,
            ]);
        });
    }
}
