<?php

namespace App\Services;

use App\Models\Customer;
use Illuminate\Support\Facades\DB;

class CustomerService
{
    public function create(array $data): Customer
    {
        foreach (['name', 'phone', 'email'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $data[$field] = trim(preg_replace('/\s+/u', ' ', strip_tags($data[$field])));
            }
        }

        return DB::transaction(fn () => Customer::create($data));
    }
}
