<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RegistrationApprovalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_admin_can_review_and_approve_a_pending_registration(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $registration = $this->createRegistration('pending');

        $this->actingAs($admin)
            ->get(route('admin.registrations.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/registrations/index')
                ->has('registrations.data', 1)
                ->where('registrations.data.0.id', $registration->id)
                ->where('registrations.data.0.approval_status', 'pending'));

        $this->patch(route('admin.registrations.approve', $registration))
            ->assertRedirect(route('admin.registrations.index'));

        $this->assertSame('approved', $registration->fresh()->approval_status);
    }

    public function test_rejected_registration_is_retained_and_cannot_log_in(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $registration = $this->createRegistration('pending');

        $this->actingAs($admin)
            ->patch(route('admin.registrations.reject', $registration))
            ->assertRedirect(route('admin.registrations.index'));

        $this->assertDatabaseHas('users', [
            'id' => $registration->id,
            'approval_status' => 'rejected',
        ]);

        auth()->logout();
        $this->post(route('login'), [
            'email' => $registration->email,
            'password' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_account_loses_access_if_it_is_rejected_after_login(): void
    {
        $registration = User::factory()->create(['role' => 'customer']);
        $this->actingAs($registration);
        $registration->forceFill(['approval_status' => 'rejected'])->save();

        $this->get(route('customer-portal.index'))
            ->assertRedirect(route('login'))
            ->assertSessionHas('status', 'Your registration was not approved. Please contact the administrator.');

        $this->assertGuest();
    }

    public function test_non_admin_cannot_review_registrations(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);

        $this->actingAs($customer)
            ->get(route('admin.registrations.index'))
            ->assertRedirect(route('customer-portal.index'));
    }

    private function createRegistration(string $approvalStatus): User
    {
        $user = User::factory()->create();
        $user->forceFill(['approval_status' => $approvalStatus])->save();

        return $user;
    }
}
