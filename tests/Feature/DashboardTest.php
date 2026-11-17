<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        $this->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('summary.packageCount', 0)
                ->where('summary.serviceJobCount', 0)
                ->where('summary.pendingJobCount', 0)
                ->where('summary.unassignedJobCount', 0)
                ->where('summary.totalRevenue', 0));
    }

    public function test_customers_are_redirected_to_their_portal_from_the_admin_dashboard()
    {
        $this->actingAs(User::factory()->create(['role' => 'customer']))
            ->get('/dashboard')
            ->assertRedirect(route('customer-portal.index'));
    }
}
