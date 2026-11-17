<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_must_wait_for_admin_approval_after_registering()
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertGuest();
        $response->assertRedirect(route('login', absolute: false));
        $response->assertSessionHas('status', 'Your account was submitted and is waiting for admin approval.');
        $this->assertSame('customer', User::query()->where('email', 'test@example.com')->value('role'));
        $this->assertSame('pending', User::query()->where('email', 'test@example.com')->value('approval_status'));
    }

    public function test_pending_registrations_cannot_log_in_until_approved(): void
    {
        $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->post('/login', [
            'email' => 'test@example.com',
            'password' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();

        User::query()->where('email', 'test@example.com')->update(['approval_status' => 'approved']);

        $this->post('/login', [
            'email' => 'test@example.com',
            'password' => 'password',
        ])->assertRedirect(route('customer-portal.index', absolute: false));

        $this->assertAuthenticated();
    }
}
