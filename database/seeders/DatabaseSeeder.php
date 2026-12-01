<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        $admin = User::query()->firstOrCreate([
            'email' => 'test@example.com',
        ], [
            'name' => 'Test User',
            'password' => 'password',
            'role' => 'admin',
        ]);
        

        $admin->update(['role' => 'admin']);


        $user = \App\Models\User::where('email', 'test@example.com')->where('role', 'admin')->first();
        $user?->only(['email', 'role', 'approval_status']);

        $password = readline('New password: ');
        $user->forceFill(['password' => \Illuminate\Support\Facades\Hash::make($password)])->save();
    }
}
