<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreWashPackageRequest;
use App\Http\Requests\UpdateWashPackageRequest;
use App\Models\WashPackage;
use App\Services\WashPackageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WashPackageController extends Controller
{
    public function __construct(private readonly WashPackageService $washPackageService) {}

    public function index(Request $req): Response
    {
        $search = is_string($req->search) ? $req->search : null;
        $washPackages = $this->washPackageService->paginate($search, 10);

        return Inertia::render('wash-package/index', [
            'washPackages' => $washPackages,
            'openForm' => $req->boolean('create'),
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
        return to_route('wash-packages.index', ['create' => 1]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreWashPackageRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $this->washPackageService->create($data);

        return to_route('wash-packages.index')->with('success', 'Wash package created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(WashPackage $washPackage): RedirectResponse
    {
        return to_route('wash-packages.index');
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(WashPackage $washPackage): RedirectResponse
    {
        return to_route('wash-packages.index');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateWashPackageRequest $request, WashPackage $washPackage): RedirectResponse
    {
        $data = $request->validated();

        $this->washPackageService->update($washPackage, $data);

        return to_route('wash-packages.index')->with('success', 'Wash package updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(WashPackage $washPackage): RedirectResponse
    {
        $this->washPackageService->delete($washPackage);

        return to_route('wash-packages.index')->with('success', 'Wash package deleted successfully.');
    }
}