<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\ServiceJob;
use App\Models\WashPackage;
use App\Models\WasherStaff;
use App\Services\CarWashSchedulingService;
use App\Services\WashPackageService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(
        Request $request,
        WashPackageService $washPackageService,
        CarWashSchedulingService $carWashSchedulingService
    ): Response {
        return Inertia::render('dashboard', [
            'washPackages' => $washPackageService->paginate($request->search_package, 10),
            'packageOptions' => WashPackage::query()->orderBy('name')->get(['id', 'name', 'price']),
            'serviceJobs' => $carWashSchedulingService->paginate($request->search_job, 10),
            'customers' => Customer::query()->orderBy('name')->get(['id', 'name']),
            'washerStaff' => WasherStaff::query()->orderBy('name')->get(['id', 'name', 'status']),
            'summary' => [
                'packageCount' => WashPackage::count(),
                'serviceJobCount' => ServiceJob::count(),
                'pendingJobCount' => ServiceJob::where('service_status', 'pending')->count(),
                'totalRevenue' => ServiceJob::sum('grand_total'),
            ],
            'openForm' => in_array($request->query('create'), ['wash-package', 'service-job'], true)
                ? $request->query('create')
                : null,
        ]);
    }
}
