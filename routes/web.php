<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\CustomerPortalController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\RegistrationApprovalController;
use App\Http\Controllers\ServiceJobController;
use App\Http\Controllers\StaffPortalController;
use App\Http\Controllers\WasherStaffController;
use App\Http\Controllers\WashPackageController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    if (auth()->check()) {
        $destination = match (auth()->user()->role) {
            'admin' => 'dashboard',
            'staff' => 'staff-portal.index',
            default => 'customer-portal.index',
        };

        return to_route($destination);
    }

    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'approved'])->group(function () {
    Route::middleware('role:admin')->group(function () {
        Route::get('dashboard', DashboardController::class)->name('dashboard');
        Route::get('admin/registrations', [RegistrationApprovalController::class, 'index'])->name('admin.registrations.index');
        Route::patch('admin/registrations/{user}/approve', [RegistrationApprovalController::class, 'approve'])->name('admin.registrations.approve');
        Route::patch('admin/registrations/{user}/reject', [RegistrationApprovalController::class, 'reject'])->name('admin.registrations.reject');
        Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');
        Route::post('customers', [CustomerController::class, 'store'])->name('customers.store');
        Route::put('customers/{customer}', [CustomerController::class, 'update'])->name('customers.update');
        Route::delete('customers/{customer}', [CustomerController::class, 'destroy'])->name('customers.destroy');
        Route::get('washer-staff', [WasherStaffController::class, 'index'])->name('washer-staff.index');
        Route::post('washer-staff', [WasherStaffController::class, 'store'])->name('washer-staff.store');
        Route::put('washer-staff/{washerStaff}', [WasherStaffController::class, 'update'])->name('washer-staff.update');
        Route::delete('washer-staff/{washerStaff}', [WasherStaffController::class, 'destroy'])->name('washer-staff.destroy');

        Route::patch('service-jobs/{serviceJob}/payment', [ServiceJobController::class, 'markPaid'])->name('service-jobs.mark-paid');
        Route::resource('wash-packages', WashPackageController::class);
        Route::resource('service-jobs', ServiceJobController::class);
    });

    Route::middleware('role:customer')->group(function () {
        Route::get('customer-portal', [CustomerPortalController::class, 'index'])->name('customer-portal.index');
        Route::post('customer-portal/bookings', [CustomerPortalController::class, 'store'])->name('customer-portal.bookings.store');
        Route::post('customer-portal/bookings/{serviceJob}/cancel', [CustomerPortalController::class, 'cancel'])->name('customer-portal.bookings.cancel');
    });

    Route::middleware('role:staff')->group(function () {
        Route::get('staff-portal', [StaffPortalController::class, 'index'])->name('staff-portal.index');
        Route::patch('staff-portal/availability', [StaffPortalController::class, 'updateAvailability'])
            ->name('staff-portal.availability');
        Route::post('staff-portal/notifications/{notification}/read', [StaffPortalController::class, 'markNotificationRead'])
            ->name('staff-portal.notifications.read');
        Route::delete('staff-portal/notifications/{notification}', [StaffPortalController::class, 'destroyNotification'])
            ->name('staff-portal.notifications.destroy');
        Route::put('staff-portal/bookings/{serviceJob}/status', [StaffPortalController::class, 'updateStatus'])
            ->name('staff-portal.bookings.status');
        Route::patch('staff-portal/bookings/{serviceJob}/payment', [StaffPortalController::class, 'recordCashPayment'])
            ->name('staff-portal.bookings.payment');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
