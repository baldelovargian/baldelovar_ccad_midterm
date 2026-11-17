<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\RegistrationService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class RegistrationApprovalController extends Controller
{
    public function __construct(private readonly RegistrationService $registrationService) {}

    public function index(): Response
    {
        return Inertia::render('admin/registrations/index', [
            'registrations' => $this->registrationService->paginateForReview(),
        ]);
    }

    public function approve(User $user): RedirectResponse
    {
        $this->registrationService->approve($user);

        return to_route('admin.registrations.index')->with('success', 'Registration approved.');
    }

    public function reject(User $user): RedirectResponse
    {
        $this->registrationService->reject($user);

        return to_route('admin.registrations.index')->with('success', 'Registration rejected.');
    }
}
