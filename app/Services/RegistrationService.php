<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RegistrationService
{
    public function create(array $data): User
    {
        $data['name'] = $this->sanitizeText($data['name']);
        $data['email'] = Str::lower(trim(strip_tags($data['email'])));

        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => 'customer',
            ]);
            $user->forceFill(['approval_status' => 'pending'])->save();

            return $user;
        });
    }

    public function paginateForReview(int $perPage = 15): LengthAwarePaginator
    {
        return User::query()
            ->where('role', '!=', 'admin')
            ->whereIn('approval_status', ['pending', 'rejected'])
            ->latest()
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'approval_status' => $user->approval_status,
                'created_at' => $user->created_at->toDateTimeString(),
            ]);
    }

    public function approve(User $user): void
    {
        abort_if($user->role === 'admin', 404);

        if ($user->approval_status === 'approved') {
            return;
        }

        abort_unless(in_array($user->approval_status, ['pending', 'rejected'], true), 404);

        $user->forceFill(['approval_status' => 'approved'])->save();
    }

    public function reject(User $user): void
    {
        abort_if($user->role === 'admin', 404);
        abort_unless($user->approval_status === 'pending', 404);

        $user->forceFill(['approval_status' => 'rejected'])->save();
    }

    private function sanitizeText(string $value): string
    {
        $value = preg_replace('/\s+/u', ' ', strip_tags($value));

        return trim(is_string($value) ? $value : '');
    }
}
