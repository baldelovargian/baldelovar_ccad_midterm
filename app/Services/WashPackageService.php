<?php

namespace App\Services;

use App\Models\WashPackage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WashPackageService
{
    /**
     * Get paginated wash packages with search filtering.
     */
    public function paginate(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return WashPackage::query()
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Sanitize incoming data before saving.
     */
    public function sanitizeData(array $data): array
    {
        if (isset($data['name']) && is_string($data['name'])) {
            $data['name'] = $this->sanitizeText($data['name']);
        }

        if (isset($data['description']) && is_string($data['description'])) {
            $data['description'] = $this->sanitizeText($data['description']);
        }

        return $data;
    }

    /**
     * Create a new wash package.
     */
    public function create(array $data): WashPackage
    {
        $data = $this->sanitizeData($data);

        return DB::transaction(fn () => WashPackage::create($data));
    }

    /**
     * Update an existing wash package.
     */
    public function update(WashPackage $washPackage, array $data): WashPackage
    {
        $data = $this->sanitizeData($data);

        DB::transaction(fn () => $washPackage->update($data));

        return $washPackage;
    }

    public function delete(WashPackage $washPackage): void
    {
        DB::transaction(function () use ($washPackage) {
            if ($washPackage->serviceJobs()->exists()) {
                throw ValidationException::withMessages([
                    'delete' => 'This package cannot be deleted because it is used by a service job.',
                ]);
            }

            $washPackage->delete();
        });
    }

    private function sanitizeText(string $value): string
    {
        $value = preg_replace('/\s+/u', ' ', strip_tags($value));

        return trim(is_string($value) ? $value : '');
    }
}