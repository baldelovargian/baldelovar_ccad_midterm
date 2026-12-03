<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateStaffAvailabilityRequest;
use App\Models\ServiceJob;
use App\Services\StaffPortalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffPortalController extends Controller
{
    public function __construct(private readonly StaffPortalService $staffPortalService) {}

    public function index(Request $request): Response
    {
        return Inertia::render('staff-portal/index', $this->staffPortalService->dashboard($request->user()));
    }

    public function markNotificationRead(Request $request, string $notification): RedirectResponse
    {
        $this->staffPortalService->markNotificationRead($request->user(), $notification);

        return back();
    }

    public function destroyNotification(Request $request, string $notification): RedirectResponse
    {
        $this->staffPortalService->deleteNotification($request->user(), $notification);

        return back();
    }

    public function updateAvailability(UpdateStaffAvailabilityRequest $request): RedirectResponse
    {
        $this->staffPortalService->updateAvailability($request->user(), $request->validated('status'));

        return to_route('staff-portal.index')->with('success', 'Your availability was updated.');
    }

    public function updateStatus(Request $request, ServiceJob $serviceJob): RedirectResponse
    {
        $data = $request->validate([
            'service_status' => ['required', 'in:in_progress,completed'],
        ]);

        $this->staffPortalService->updateBookingStatus($request->user(), $serviceJob, $data['service_status']);

        return to_route('staff-portal.index')->with('success', 'Booking status updated.');
    }

    public function recordCashPayment(Request $request, ServiceJob $serviceJob): RedirectResponse
    {
        $this->staffPortalService->recordCashPayment($request->user(), $serviceJob);

        return to_route('staff-portal.index')->with('success', 'Cash payment recorded for this booking.');
    }
}
