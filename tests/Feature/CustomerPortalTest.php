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

class CustomerPortalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('customer-portal.index'))->assertRedirect(route('login'));
    }

    public function test_admins_are_redirected_to_their_dashboard_from_the_customer_portal(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->get(route('customer-portal.index'))
            ->assertRedirect(route('dashboard'));
    }

    public function test_customer_can_view_only_their_own_bookings(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $this->assertSame('customer', $user->role);
        $customer = Customer::query()->create([
            'name' => $user->name,
            'email' => $user->email,
        ]);
        $otherCustomer = Customer::query()->create([
            'name' => 'Other customer',
            'email' => 'other@example.com',
        ]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);

        $booking = $this->createBooking($customer, $package);
        $this->createBooking($otherCustomer, $package);

        $this->actingAs($user)
            ->get(route('customer-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customer-portal/index')
                ->has('bookings', 1)
                ->where('bookings.0.id', $booking->id));
    }

    public function test_customer_portal_paginates_bookings_and_keeps_global_summary(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $customer = Customer::query()->create(['name' => $user->name, 'email' => $user->email]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);

        foreach (range(1, 12) as $bookingNumber) {
            $this->createBooking($customer, $package, 'TEST '.$bookingNumber);
        }

        $this->actingAs($user)
            ->get(route('customer-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('bookings', 10)
                ->where('summary.total', 12)
                ->where('summary.upcoming', 12)
                ->where('bookingPagination.previous', null)
                ->whereNot('bookingPagination.next', null));
    }

    public function test_customer_can_book_a_wash_and_the_customer_record_is_created(): void
    {
        $user = User::factory()->create(['email' => 'new-customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Premium', 'price' => 35]);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'New Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'abc 123',
                'vehicle_type' => 'Sedan',
                'location_latitude' => 14.5995,
                'location_longitude' => 120.9842,
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertRedirect(route('customer-portal.index'));

        $customer = Customer::query()->where('email', $user->email)->firstOrFail();
        $booking = ServiceJob::query()->where('customer_id', $customer->id)->firstOrFail();

        $this->assertSame('New Customer', $customer->name);
        $this->assertSame('09171234567', $customer->phone);
        $this->assertSame('ABC 123', $booking->vehicle_plate);
        $this->assertSame('35.00', $booking->grand_total);
        $this->assertSame('pending', $booking->service_status);
        $this->assertNull($booking->washer_staff_id);
        $this->assertEquals(14.5995, $booking->customer_latitude);
        $this->assertEquals(120.9842, $booking->customer_longitude);
    }

    public function test_customer_can_book_with_a_typed_pickup_address_without_gps_coordinates(): void
    {
        $user = User::factory()->create(['email' => 'typed-location@example.com']);
        $package = WashPackage::query()->create(['name' => 'Premium', 'price' => 35]);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 123',
                'vehicle_type' => 'Sedan',
                'location_address' => '12 Main Street, Barangay Central',
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertRedirect(route('customer-portal.index'));

        $booking = ServiceJob::query()->firstOrFail();
        $this->assertSame('12 Main Street, Barangay Central', $booking->customer_location_address);
        $this->assertNull($booking->customer_latitude);
        $this->assertNull($booking->customer_longitude);

        $this->get(route('customer-portal.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('bookings.0.location_address', '12 Main Street, Barangay Central'));
    }

    public function test_customer_sees_assigned_washer_contact_and_shared_location(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Premium', 'price' => 35]);
        $staffUser = User::factory()->create(['role' => 'staff', 'email' => 'washer@example.com']);
        $staff = WasherStaff::query()->create([
            'name' => 'Washer One',
            'phone' => '09181234567',
            'description' => 'Your assigned wash specialist.',
            'user_id' => $staffUser->id,
        ]);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 123',
                'vehicle_type' => 'Sedan',
                'location_latitude' => 14.5995,
                'location_longitude' => 120.9842,
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertRedirect(route('customer-portal.index'));

        $booking = ServiceJob::query()->firstOrFail();
        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->put(route('service-jobs.update', $booking), ['washer_staff_id' => (string) $staff->id])
            ->assertRedirect(route('service-jobs.index'));

        $this->actingAs($user)
            ->get(route('customer-portal.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('bookings.0.location_latitude', 14.5995)
                ->where('bookings.0.location_longitude', 120.9842)
                ->where('bookings.0.washer_staff.name', 'Washer One')
                ->where('bookings.0.washer_staff.phone', '09181234567')
                ->where('bookings.0.washer_staff.description', 'Your assigned wash specialist.')
                ->missing('bookings.0.washer_staff.email'));
    }

    public function test_customer_portal_includes_car_and_motorcycle_package_categories(): void
    {
        $user = User::factory()->create();
        WashPackage::query()->create(['name' => 'Car wash', 'category' => 'car', 'price' => 20]);
        WashPackage::query()->create(['name' => 'Motorcycle wash', 'category' => 'motorcycle', 'price' => 10]);

        $this->actingAs($user)
            ->get(route('customer-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('washPackages', 2)
                ->where('washPackages.0.category', 'motorcycle')
                ->where('washPackages.1.category', 'car'));
    }

    public function test_customer_cannot_book_a_package_for_a_different_vehicle_category(): void
    {
        $user = User::factory()->create();
        $package = WashPackage::query()->create([
            'name' => 'Motorcycle wash',
            'category' => 'motorcycle',
            'price' => 10,
        ]);

        $this->actingAs($user)
            ->from(route('customer-portal.index'))
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 123',
                'vehicle_type' => 'Sedan',
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertSessionHasErrors('wash_package_id');

        $this->assertDatabaseCount('service_jobs', 0);
    }

    public function test_customer_booking_requires_an_eleven_digit_phone_number(): void
    {
        $user = User::factory()->create();
        $package = WashPackage::query()->create(['name' => 'Car wash', 'price' => 20]);

        $this->actingAs($user)
            ->from(route('customer-portal.index'))
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '0917-ABC',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 123',
                'vehicle_type' => 'Sedan',
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertSessionHasErrors('phone');

        $this->assertDatabaseCount('service_jobs', 0);
    }

    public function test_customer_booking_appears_in_admin_service_jobs_as_unassigned(): void
    {
        $customerUser = User::factory()->create(['email' => 'new-customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Premium', 'price' => 35]);

        $this->actingAs($customerUser)
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'New Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'abc 123',
                'vehicle_type' => 'Sedan',
                'location_latitude' => 14.5995,
                'location_longitude' => 120.9842,
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertRedirect(route('customer-portal.index'));

        $job = ServiceJob::query()->firstOrFail();
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get(route('service-jobs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('serviceJobs.data.0.id', $job->id)
                ->where('serviceJobs.data.0.customer_latitude', 14.5995)
                ->where('serviceJobs.data.0.customer_longitude', 120.9842)
                ->where('serviceJobs.data.0.washer_staff', null));

        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.serviceJobCount', 1)
                ->where('summary.unassignedJobCount', 1));
    }

    public function test_customer_cannot_cancel_another_customers_booking(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $otherCustomer = Customer::query()->create([
            'name' => 'Other customer',
            'email' => 'other@example.com',
        ]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $booking = $this->createBooking($otherCustomer, $package);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.cancel', $booking))
            ->assertNotFound();

        $this->assertSame('pending', $booking->fresh()->service_status);
    }

    public function test_customer_can_cancel_their_pending_booking(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $customer = Customer::query()->create([
            'name' => $user->name,
            'email' => $user->email,
        ]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $booking = $this->createBooking($customer, $package);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.cancel', $booking))
            ->assertRedirect(route('customer-portal.index'));

        $this->assertSame('cancelled', $booking->fresh()->service_status);
    }

    private function createBooking(Customer $customer, WashPackage $package, string $plate = 'TEST 123'): ServiceJob
    {
        return ServiceJob::query()->create([
            'customer_id' => $customer->id,
            'wash_package_id' => $package->id,
            'vehicle_plate' => $plate,
            'vehicle_type' => 'Sedan',
            'booking_time' => now()->addDays(2),
            'grand_total' => $package->price,
            'service_status' => 'pending',
        ]);
    }
}
