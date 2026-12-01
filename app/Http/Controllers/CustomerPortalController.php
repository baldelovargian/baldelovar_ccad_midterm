<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCustomerBookingRequest;
use App\Models\ServiceJob;
use App\Services\CustomerPortalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerPortalController extends Controller
{
    public function __construct(private readonly CustomerPortalService $customerPortalService) {}

    public function index(Request $request): Response
    {
        $section = $request->query('section', 'overview');
        if (!in_array($section, ['overview', 'appointments', 'book', 'history'], true)) {
            $section = 'overview';
        }

        return Inertia::render('customer-portal/index', [
            ...$this->customerPortalService->dashboard($request->user()),
            'activeSection' => $section,
        ]);
    }

    public function store(StoreCustomerBookingRequest $request): RedirectResponse
    {
        $this->customerPortalService->book($request->user(), $request->validated());

        return to_route('customer-portal.index')->with('success', 'Your wash appointment has been booked.');
    }

    public function cancel(Request $request, ServiceJob $serviceJob): RedirectResponse
    {
        $this->customerPortalService->cancel($request->user(), $serviceJob);

        return to_route('customer-portal.index')->with('success', 'Your booking has been cancelled.');
    }

}
