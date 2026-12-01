<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\WasherStaff;
use App\Models\WashPackage;
use Illuminate\Database\Seeder;
use RuntimeException;

class E2eTestSeeder extends Seeder
{
    public function run(): void
    {
        $databasePath = strtolower(str_replace('\\', '/', (string) config('database.connections.sqlite.database')));
        $temporaryPath = rtrim(strtolower(str_replace('\\', '/', sys_get_temp_dir())), '/');

        if (
            ! app()->environment('testing')
            || config('database.default') !== 'sqlite'
            || ! str_starts_with($databasePath, $temporaryPath.'/')
        ) {
            throw new RuntimeException('E2E seed data may only be created in the isolated temporary SQLite database.');
        }

        User::factory()->create([
            'name' => 'E2E Admin',
            'email' => 'admin@example.test',
            'password' => 'BrowserPass123!',
            'role' => 'admin',
            'approval_status' => 'approved',
        ]);

        $staffUser = User::factory()->create([
            'name' => 'E2E Staff',
            'email' => 'staff@example.test',
            'password' => 'BrowserPass123!',
            'role' => 'staff',
            'approval_status' => 'approved',
        ]);

        WasherStaff::query()->create([
            'name' => 'E2E Washer',
            'status' => 'available',
            'user_id' => $staffUser->id,
        ]);

        WashPackage::query()->create([
            'name' => 'E2E Express',
            'price' => 25,
            'description' => 'Browser test package.',
            'category' => 'car',
        ]);
    }
}
