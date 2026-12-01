<?php

namespace App\Services;

use App\Models\Customer;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CustomerService
{
    public function paginate(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return Customer::query()
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    public function create(array $data): Customer
    {
        $data = $this->sanitizeData($data);

        return DB::transaction(fn () => Customer::create($data));
    }

    public function update(Customer $customer, array $data): Customer
    {
        $data = $this->sanitizeData($data);

        DB::transaction(fn () => $customer->update($data));

        return $customer;
    }

    public function delete(Customer $customer): void
    {
        DB::transaction(function () use ($customer) {
            if ($customer->serviceJobs()->exists()) {
                throw ValidationException::withMessages([
                    'delete' => 'This customer cannot be deleted because they have service jobs.',
                ]);
            }

            $customer->delete();
        });
    }

    private function sanitizeData(array $data): array
    {
        foreach (['name', 'phone', 'email'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $data[$field] = $this->sanitizeText($data[$field]);
            }
        }

        if (isset($data['email'])) {
            $data['email'] = Str::lower($data['email']);
        }

        return $data;
    }

    private function sanitizeText(string $value): string
    {
        $value = preg_replace('/\s+/u', ' ', strip_tags($value));

        return trim(is_string($value) ? $value : '');
    }
}
