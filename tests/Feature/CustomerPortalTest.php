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

    public function test_customer_appointments_and_history_are_split_by_status_and_newest_booking_first(): void
    {
        $user = User::factory()->create(['email' => 'customer@example.com']);
        $customer = Customer::query()->create(['name' => $user->name, 'email' => $user->email]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);

        $pending = $this->createBooking($customer, $package, 'PENDING 123');
        $pending->update(['booking_time' => now()->addDay()]);
        $inProgress = $this->createBooking($customer, $package, 'ACTIVE 123');
        $inProgress->update([
            'service_status' => 'in_progress',
            'booking_time' => now()->addDays(2),
        ]);
        $completed = $this->createBooking($customer, $package, 'DONE 123');
        $completed->update([
            'service_status' => 'completed',
            'booking_time' => now()->subDays(2),
            'created_at' => now()->subDays(3),
        ]);
        $cancelled = $this->createBooking($customer, $package, 'CANCEL 123');
        $cancelled->update([
            'service_status' => 'cancelled',
            'booking_time' => now()->subDay(),
            'created_at' => now()->subDay(),
        ]);

        $this->actingAs($user)
            ->get(route('customer-portal.index', ['section' => 'appointments']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeSection', 'appointments')
                ->has('bookings', 2)
                ->where('bookings.0.id', $inProgress->id)
                ->where('bookings.1.id', $pending->id)
                ->where('summary.total', 4)
                ->where('summary.upcoming', 2));

        $this->get(route('customer-portal.index', ['section' => 'history']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeSection', 'history')
                ->has('history', 2)
                ->where('history.0.id', $cancelled->id)
                ->where('history.1.id', $completed->id));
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

    public function test_customer_booking_enforces_plate_and_vehicle_type_length_limits(): void
    {
        $user = User::factory()->create();
        $package = WashPackage::query()->create(['name' => 'Car wash', 'price' => 20]);

        $this->actingAs($user)
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 1234',
                'vehicle_type' => str_repeat('T', 50),
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertRedirect(route('customer-portal.index'));

        $this->assertDatabaseCount('service_jobs', 1);

        $this->from(route('customer-portal.index'))
            ->post(route('customer-portal.bookings.store'), [
                'name' => 'Customer',
                'phone' => '09171234567',
                'vehicle_category' => 'car',
                'wash_package_id' => $package->id,
                'vehicle_plate' => 'ABC 12345',
                'vehicle_type' => str_repeat('T', 51),
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertSessionHasErrors(['vehicle_plate', 'vehicle_type']);

        $this->assertDatabaseCount('service_jobs', 1);
    }

    public function test_admin_lists_customer_bookings_first_come_first_served(): void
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
        $job->update(['created_at' => now()->subMinutes(2)]);
        $customer = Customer::query()->where('email', $customerUser->email)->firstOrFail();
        $laterBooking = $this->createBooking($customer, $package, 'FIRST 123');
        $laterBooking->update([
            'booking_time' => now()->addDay(),
            'created_at' => now()->subMinute(),
        ]);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get(route('service-jobs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('serviceJobs.data.0.id', $job->id)
                ->where('serviceJobs.data.1.id', $laterBooking->id)
                ->where('serviceJobs.data.0.customer_latitude', 14.5995)
                ->where('serviceJobs.data.0.customer_longitude', 120.9842)
                ->where('serviceJobs.data.0.washer_staff', null));

        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.serviceJobCount', 2)
                ->where('summary.unassignedJobCount', 2));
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

    public function test_admin_can_see_cancelled_bookings_but_cannot_edit_them(): void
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

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)
            ->get(route('service-jobs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('serviceJobs.data.0.id', $booking->id)
                ->where('serviceJobs.data.0.service_status', 'cancelled'));

        $this->from(route('service-jobs.index'))
            ->put(route('service-jobs.update', $booking), ['vehicle_plate' => 'CHANGED 123'])
            ->assertSessionHasErrors('booking');

        $this->assertSame('cancelled', $booking->fresh()->service_status);
        $this->assertSame('TEST 123', $booking->fresh()->vehicle_plate);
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
