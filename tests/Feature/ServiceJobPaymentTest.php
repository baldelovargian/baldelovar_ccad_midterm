<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceJob;
use App\Models\User;
use App\Models\WasherStaff;
use App\Models\WashPackage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ServiceJobPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_admin_can_record_cash_payment_for_a_completed_booking(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $booking = $this->createBooking('completed', 35);
        $otherPackage = WashPackage::query()->create(['name' => 'Standard', 'price' => 20]);
        $this->createBooking('completed', 20, $booking->customer, $otherPackage);

        $this->actingAs($admin)
            ->patch(route('service-jobs.mark-paid', $booking))
            ->assertRedirect(route('service-jobs.index'));

        $booking->refresh();
        $this->assertSame('paid', $booking->payment_status);
        $this->assertSame('cash', $booking->payment_method);
        $this->assertSame($admin->id, $booking->collected_by_user_id);
        $this->assertNotNull($booking->paid_at);

        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.totalRevenue', 35));
    }

    public function test_assigned_staff_can_record_cash_received_and_admin_can_see_the_collector(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create([
            'name' => $staffUser->name,
            'status' => 'available',
            'user_id' => $staffUser->id,
        ]);
        $booking = $this->createBooking('completed', 35);
        $booking->update(['washer_staff_id' => $staff->id]);

        $this->actingAs($staffUser)
            ->patch(route('staff-portal.bookings.payment', $booking))
            ->assertRedirect(route('staff-portal.index'));

        $booking->refresh();
        $this->assertSame('paid', $booking->payment_status);
        $this->assertSame('cash', $booking->payment_method);
        $this->assertSame($staffUser->id, $booking->collected_by_user_id);
        $this->assertNotNull($booking->paid_at);

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)
            ->get(route('service-jobs.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('serviceJobs.data.0.payment_status', 'paid')
                ->where('serviceJobs.data.0.collected_by.name', $staffUser->name));
    }

    public function test_staff_cannot_record_cash_for_another_staff_members_booking(): void
    {
        $assignedStaff = User::factory()->create(['role' => 'staff']);
        $assignedWasher = WasherStaff::query()->create([
            'name' => $assignedStaff->name,
            'status' => 'available',
            'user_id' => $assignedStaff->id,
        ]);
        $booking = $this->createBooking('completed', 35);
        $booking->update(['washer_staff_id' => $assignedWasher->id]);

        $otherStaff = User::factory()->create(['role' => 'staff']);
        $this->actingAs($otherStaff)
            ->patch(route('staff-portal.bookings.payment', $booking))
            ->assertNotFound();

        $this->assertSame('unpaid', $booking->fresh()->payment_status);
    }

    public function test_admin_cannot_record_payment_before_a_booking_is_completed(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $booking = $this->createBooking('pending', 35);

        $this->actingAs($admin)
            ->from(route('service-jobs.index'))
            ->patch(route('service-jobs.mark-paid', $booking))
            ->assertSessionHasErrors('payment');

        $this->assertSame('unpaid', $booking->fresh()->payment_status);
        $this->assertNull($booking->fresh()->paid_at);
    }

    public function test_customer_can_see_the_payment_status_for_a_booking(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $customer = Customer::query()->create([
            'name' => $user->name,
            'email' => $user->email,
        ]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $booking = $this->createBooking('completed', 20, $customer, $package);

        $this->actingAs($user)
            ->get(route('customer-portal.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('history.0.id', $booking->id)
                ->where('history.0.payment_status', 'unpaid')
                ->where('history.0.payment_method', null));
    }

    public function test_paid_booking_cannot_be_cancelled_or_deleted(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $booking = $this->createBooking('completed', 35);
        $booking->update([
            'payment_status' => 'paid',
            'payment_method' => 'cash',
            'paid_at' => now(),
        ]);

        $this->actingAs($admin)
            ->from(route('service-jobs.index'))
            ->put(route('service-jobs.update', $booking), ['add_on_cost' => 10])
            ->assertSessionHasErrors('booking');

        $this->assertSame('35.00', $booking->fresh()->grand_total);

        $this->from(route('service-jobs.index'))
            ->put(route('service-jobs.update', $booking), ['service_status' => 'cancelled'])
            ->assertSessionHasErrors('booking');

        $this->assertSame('completed', $booking->fresh()->service_status);

        $this->from(route('service-jobs.index'))
            ->delete(route('service-jobs.destroy', $booking))
            ->assertSessionHasErrors('delete');

        $this->assertDatabaseHas('service_jobs', [
            'id' => $booking->id,
            'payment_status' => 'paid',
        ]);
    }

    private function createBooking(
        string $serviceStatus,
        int $total,
        ?Customer $customer = null,
        ?WashPackage $package = null
    ): ServiceJob {
        $customer ??= Customer::query()->create([
            'name' => 'Payment Customer',
            'email' => 'payment-customer@example.com',
        ]);
        $package ??= WashPackage::query()->create(['name' => 'Premium', 'price' => $total]);

        return ServiceJob::query()->create([
            'customer_id' => $customer->id,
            'wash_package_id' => $package->id,
            'vehicle_plate' => 'PAY 123',
            'vehicle_type' => 'Sedan',
            'booking_time' => now()->addDay(),
            'grand_total' => $total,
            'service_status' => $serviceStatus,
        ]);
    }
}
