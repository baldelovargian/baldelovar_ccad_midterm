<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Str;

class AccountService
{
    public function updateProfile(User $user, array $data): User
    {
        $data['name'] = trim(preg_replace('/\s+/', ' ', $data['name']));
        $user->fill($data);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        return $user;
    }

    public function delete(User $user): void
    {
        $user->delete();
    }

    public function updatePassword(User $user, string $password): void
    {
        $user->update(['password' => $password]);
    }

    public function resetPassword(User $user, string $password): void
    {
        $user->forceFill([
            'password' => $password,
            'remember_token' => Str::random(60),
        ])->save();
    }
}
