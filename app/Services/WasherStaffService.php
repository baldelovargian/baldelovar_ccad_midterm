<?php

namespace App\Services;

use App\Models\WasherStaff;
use Illuminate\Support\Facades\DB;

class WasherStaffService
{
    public function create(array $data): WasherStaff
    {
        if (isset($data['name']) && is_string($data['name'])) {
            $data['name'] = trim(preg_replace('/\s+/u', ' ', strip_tags($data['name'])));
        }

        return DB::transaction(fn () => WasherStaff::create($data));
    }
}
