<?php

use App\Http\Controllers\ServiceJobController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\WashPackageController;
use App\Http\Controllers\WasherStaffController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::post('customers', [CustomerController::class, 'store'])->name('customers.store');
    Route::post('washer-staff', [WasherStaffController::class, 'store'])->name('washer-staff.store');

    // 2. Protect wash-packages and service-jobs routes inside auth middleware
    Route::resource('wash-packages', WashPackageController::class);
    Route::resource('service-jobs', ServiceJobController::class);
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';