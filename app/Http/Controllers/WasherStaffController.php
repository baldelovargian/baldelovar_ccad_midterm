<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreWasherStaffRequest;
use App\Services\WasherStaffService;
use Illuminate\Http\RedirectResponse;

class WasherStaffController extends Controller
{
    public function __construct(private readonly WasherStaffService $washerStaffService) {}

    public function store(StoreWasherStaffRequest $request): RedirectResponse
    {
        $this->washerStaffService->create($request->validated());

        return to_route('dashboard')->with('success', 'Washer staff added successfully.');
    }
}
