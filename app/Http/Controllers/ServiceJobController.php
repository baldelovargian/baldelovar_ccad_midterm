<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreServiceJobRequest;
use App\Http\Requests\UpdateServiceJobRequest;
use App\Models\ServiceJob;
use App\Services\CarWashSchedulingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ServiceJobController extends Controller
{
    public function __construct(private readonly CarWashSchedulingService $carWashSchedulingService) {}

    public function index(Request $req): Response
    {
        $search = is_string($req->search) ? $req->search : null;

        return Inertia::render('service-job/index', [
            'serviceJobs' => $this->carWashSchedulingService->paginate($search, 10),
            'openForm' => $req->boolean('create'),
            ...$this->carWashSchedulingService->formOptions(),
            'filters' => [
                'search' => $search ?? '',
            ],
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(): RedirectResponse
    {
        return to_route('service-jobs.index', ['create' => 1]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreServiceJobRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $this->carWashSchedulingService->createServiceJob($data);

        return to_route('service-jobs.index')->with('success', 'Service job scheduled successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(ServiceJob $serviceJob): RedirectResponse
    {
        return to_route('service-jobs.index');
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(ServiceJob $serviceJob): RedirectResponse
    {
        return to_route('service-jobs.index');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateServiceJobRequest $request, ServiceJob $serviceJob): RedirectResponse
    {
        $data = $request->validated();

        $this->carWashSchedulingService->updateServiceJob($serviceJob, $data);

        return to_route('service-jobs.index')->with('success', 'Service job updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(ServiceJob $serviceJob): RedirectResponse
    {
        $this->carWashSchedulingService->deleteServiceJob($serviceJob);

        return to_route('service-jobs.index')->with('success', 'Service job deleted successfully.');
    }
}