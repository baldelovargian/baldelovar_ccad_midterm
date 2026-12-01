<?php

namespace App\Services;

use App\Models\User;
use App\Models\WasherStaff;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WasherStaffService
{
    public function availablePortalAccounts(): Collection
    {
        return User::query()
            ->where('role', 'customer')
            ->where('approval_status', 'approved')
            ->whereDoesntHave('washerStaff')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);
    }

    public function paginate(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return WasherStaff::query()
            ->with('user:id,name,email')
            ->when($search, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('status', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    public function create(array $data): WasherStaff
    {
        $data = $this->sanitizeData($data);

        return DB::transaction(function () use ($data) {
            $userId = $data['user_id'] ?? null;
            unset($data['user_id']);
            $washerStaff = WasherStaff::create($data);
            $this->syncPortalAccount($washerStaff, $userId);

            return $washerStaff;
        });
    }

    public function update(WasherStaff $washerStaff, array $data): WasherStaff
    {
        $data = $this->sanitizeData($data);

        DB::transaction(function () use ($washerStaff, $data) {
            $userId = $data['user_id'] ?? null;
            unset($data['user_id']);
            $washerStaff->update($data);
            $this->syncPortalAccount($washerStaff, $userId);
        });

        return $washerStaff;
    }

    public function delete(WasherStaff $washerStaff): void
    {
        DB::transaction(function () use ($washerStaff) {
            $this->syncPortalAccount($washerStaff, null);
            $washerStaff->delete();
        });
    }

    private function syncPortalAccount(WasherStaff $washerStaff, ?int $userId): void
    {
        $previousUser = $washerStaff->user;
        if ($previousUser?->id === $userId) {
            return;
        }

        $user = $userId === null ? null : User::query()->lockForUpdate()->findOrFail($userId);
        if ($user && $user->role !== 'customer') {
            throw ValidationException::withMessages([
                'user_id' => 'Select an unlinked customer account for this staff member.',
            ]);
        }

        if ($previousUser && $previousUser->role === 'staff') {
            $previousUser->update(['role' => 'customer']);
        }

        if ($user) {
            $user->update(['role' => 'staff']);
        }

        $washerStaff->user_id = $user?->id;
        $washerStaff->save();
    }

    private function sanitizeData(array $data): array
    {
        foreach (['name', 'phone', 'description'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $value = preg_replace('/\s+/u', ' ', strip_tags($data[$field]));
                $data[$field] = trim(is_string($value) ? $value : '');
            }
        }

        return $data;
    }
}
