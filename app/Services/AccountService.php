<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AccountService
{
    public function updateProfile(User $user, array $data): User
    {
        $data = $this->sanitizeData($data);

        return DB::transaction(function () use ($user, $data) {
            $user->fill($data);

            if ($user->isDirty('email')) {
                $user->email_verified_at = null;
            }

            $user->save();

            return $user;
        });
    }

    public function delete(User $user): void
    {
        DB::transaction(fn () => $user->delete());
    }

    public function updatePassword(User $user, string $password): void
    {
        DB::transaction(fn () => $user->update(['password' => $password]));
    }

    public function resetPassword(User $user, string $password): void
    {
        DB::transaction(fn () => $user->forceFill([
            'password' => $password,
            'remember_token' => Str::random(60),
        ])->save());
    }

    private function sanitizeData(array $data): array
    {
        foreach (['name', 'email'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $value = preg_replace('/\s+/u', ' ', strip_tags($data[$field]));
                $data[$field] = trim(is_string($value) ? $value : '');
            }
        }

            if (isset($data['email'])) {
            $data['email'] = Str::lower($data['email']);
        }

        return $data;
    }
}
