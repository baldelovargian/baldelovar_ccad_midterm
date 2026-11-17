<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreWasherStaffRequest;
use App\Http\Requests\UpdateWasherStaffRequest;
use App\Models\WasherStaff;
use App\Services\WasherStaffService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WasherStaffController extends Controller
{
    public function __construct(private readonly WasherStaffService $washerStaffService) {}

    public function index(Request $request): Response
    {
        $search = is_string($request->search) ? $request->search : null;

        return Inertia::render('washer-staff/index', [
            'washerStaff' => $this->washerStaffService->paginate($search),
            'accounts' => $this->washerStaffService->availablePortalAccounts(),
            'filters' => ['search' => $search ?? ''],
        ]);
    }

    public function store(StoreWasherStaffRequest $request): RedirectResponse
    {
        $this->washerStaffService->create($request->validated());

        return to_route('washer-staff.index')->with('success', 'Washer staff added successfully.');
    }

    public function update(UpdateWasherStaffRequest $request, WasherStaff $washerStaff): RedirectResponse
    {
        $this->washerStaffService->update($washerStaff, $request->validated());

        return to_route('washer-staff.index')->with('success', 'Washer staff updated successfully.');
    }

    public function destroy(WasherStaff $washerStaff): RedirectResponse
    {
        $this->washerStaffService->delete($washerStaff);

        return to_route('washer-staff.index')->with('success', 'Washer staff deleted successfully.');
    }
}
