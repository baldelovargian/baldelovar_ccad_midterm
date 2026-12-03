<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\ServiceJob;
use App\Models\User;
use App\Models\WasherStaff;
use App\Models\WashPackage;
use App\Services\CarWashSchedulingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffPortalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_admin_can_link_a_customer_login_to_a_washer_staff_record(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create(['role' => 'customer']);

        $this->actingAs($admin)
            ->post(route('washer-staff.store'), [
                'name' => 'Washer One',
                'phone' => '09181234567',
                'description' => 'Experienced washer.',
                'status' => 'available',
                'user_id' => $customer->id,
            ])
            ->assertRedirect(route('washer-staff.index'));

        $this->assertSame('staff', $customer->fresh()->role);
        $staff = WasherStaff::query()->where('name', 'Washer One')->firstOrFail();
        $this->assertSame($customer->id, $staff->user_id);
        $this->assertSame('09181234567', $staff->phone);
        $this->assertSame('Experienced washer.', $staff->description);
    }

    public function test_admin_can_link_and_unlink_an_account_when_editing_washer_staff(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $account = User::factory()->create(['role' => 'customer']);
        $staff = WasherStaff::query()->create(['name' => 'Washer One', 'status' => 'available']);

        $this->actingAs($admin)
            ->put(route('washer-staff.update', $staff), [
                'name' => $staff->name,
                'phone' => '09181234567',
                'status' => $staff->status,
                'user_id' => (string) $account->id,
            ])
            ->assertRedirect(route('washer-staff.index'));

        $this->assertSame('staff', $account->fresh()->role);
        $this->assertSame($account->id, $staff->fresh()->user_id);

        $this->put(route('washer-staff.update', $staff), [
            'name' => $staff->name,
            'phone' => '09181234567',
            'status' => $staff->status,
            'user_id' => '',
        ])->assertRedirect(route('washer-staff.index'));

        $this->assertSame('customer', $account->fresh()->role);
        $this->assertNull($staff->fresh()->user_id);
    }

    public function test_staff_can_only_view_their_assigned_bookings(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);
        $otherStaff = WasherStaff::query()->create(['name' => 'Other Washer', 'user_id' => $otherUser->id]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $ownBooking = $this->createBooking($customer, $package, $staff);
        $ownBooking->update([
            'customer_latitude' => 14.5995,
            'customer_longitude' => 120.9842,
            'customer_location_address' => '12 Main Street, Barangay Central',
        ]);
        $this->createBooking($customer, $package, $otherStaff, 'OTHER 123');

        $this->actingAs($staffUser)
            ->get(route('staff-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff-portal/index')
                ->has('bookings', 1)
                ->where('bookings.0.id', $ownBooking->id)
                ->where('bookings.0.location_latitude', 14.5995)
                ->where('bookings.0.location_longitude', 120.9842)
                ->where('bookings.0.location_address', '12 Main Street, Barangay Central'));
    }

    public function test_staff_portal_paginates_bookings_and_reports_total_counts(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);

        foreach (range(1, 12) as $bookingNumber) {
            $this->createBooking($customer, $package, $staff, 'TEST '.$bookingNumber);
        }

        $this->actingAs($staffUser)
            ->get(route('staff-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('bookings', 10)
                ->where('summary.total', 12)
                ->where('summary.active', 12)
                ->where('bookingPagination.previous', null)
                ->whereNot('bookingPagination.next', null));
    }

    public function test_staff_bookings_show_upcoming_appointments_first_and_old_appointments_last(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);

        $oldestPast = $this->createBooking($customer, $package, $staff, 'OLD 123');
        $recentPast = $this->createBooking($customer, $package, $staff, 'PAST 123');
        $laterUpcoming = $this->createBooking($customer, $package, $staff, 'LATE 123');
        $soonestUpcoming = $this->createBooking($customer, $package, $staff, 'SOON 123');

        $oldestPast->update(['booking_time' => now()->subDays(10)]);
        $recentPast->update(['booking_time' => now()->subHour()]);
        $laterUpcoming->update(['booking_time' => now()->addDays(3)]);
        $soonestUpcoming->update(['booking_time' => now()->addHour()]);

        $this->actingAs($staffUser)
            ->get(route('staff-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('bookings.0.id', $soonestUpcoming->id)
                ->where('bookings.1.id', $laterUpcoming->id)
                ->where('bookings.2.id', $recentPast->id)
                ->where('bookings.3.id', $oldestPast->id));
    }

    public function test_staff_can_update_their_availability_and_admin_can_see_it(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);

        $this->actingAs($staffUser)
            ->patch(route('staff-portal.availability'), ['status' => 'busy'])
            ->assertRedirect(route('staff-portal.index'));

        $this->assertSame('busy', $staff->fresh()->status);

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)
            ->get(route('washer-staff.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('washerStaff.data.0.status', 'busy'));
    }

    public function test_admin_cannot_assign_a_job_to_staff_who_is_not_available(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = WasherStaff::query()->create(['name' => 'Busy Washer', 'status' => 'busy']);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);

        $this->actingAs($admin)
            ->post(route('service-jobs.store'), [
                'customer_id' => $customer->id,
                'wash_package_id' => $package->id,
                'washer_staff_id' => $staff?->id,
                'vehicle_plate' => 'BUSY 123',
                'vehicle_type' => 'Sedan',
                'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
            ])
            ->assertSessionHasErrors('washer_staff_id');

        $this->assertDatabaseMissing('service_jobs', ['vehicle_plate' => 'BUSY 123']);
    }

    public function test_admin_can_assign_an_unassigned_customer_booking_to_an_available_washer(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create([
            'name' => 'Available Washer',
            'status' => 'available',
            'user_id' => $staffUser->id,
        ]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $booking = $this->createBooking($customer, $package, null, 'ASSIGN 123');

        $this->actingAs($admin)
            ->put(route('service-jobs.update', $booking), ['washer_staff_id' => (string) $staff->id])
            ->assertRedirect(route('service-jobs.index'));

        $this->assertSame($staff->id, $booking->fresh()->washer_staff_id);
        $this->assertSame(1, $staffUser->notifications()->count());
    }

    public function test_unlinked_staff_can_open_portal_without_redirect_loop(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staffUser)
            ->get(route('staff-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff-portal/index')
                ->where('linked', false)
                ->has('bookings', 0));
    }

    public function test_staff_can_update_the_status_of_only_their_own_booking(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);
        $otherStaff = WasherStaff::query()->create(['name' => 'Other Washer', 'user_id' => $otherUser->id]);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $ownBooking = $this->createBooking($customer, $package, $staff);
        $otherBooking = $this->createBooking($customer, $package, $otherStaff, 'OTHER 123');

        $this->actingAs($staffUser)
            ->put(route('staff-portal.bookings.status', $ownBooking), ['service_status' => 'in_progress'])
            ->assertRedirect(route('staff-portal.index'));

        $this->actingAs($staffUser)
            ->put(route('staff-portal.bookings.status', $otherBooking), ['service_status' => 'in_progress'])
            ->assertNotFound();

        $this->assertSame('in_progress', $ownBooking->fresh()->service_status);
        $this->assertSame('pending', $otherBooking->fresh()->service_status);
    }

    public function test_assignment_creates_a_database_notification_for_the_linked_staff_user(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $staff = WasherStaff::query()->create(['name' => 'Assigned Washer', 'user_id' => $staffUser->id]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);

        $booking = app(CarWashSchedulingService::class)->createServiceJob([
            'customer_id' => $customer->id,
            'wash_package_id' => $package->id,
            'washer_staff_id' => $staff->id,
            'vehicle_plate' => 'notify 123',
            'vehicle_type' => 'Sedan',
            'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
        ]);

        $notification = $staffUser->notifications()->firstOrFail();
        $this->assertSame(1, $staffUser->notifications()->count());
        $this->assertSame($booking->id, $notification->data['service_job_id']);
        $this->assertSame('NOTIFY 123', $notification->data['vehicle_plate']);
    }

    public function test_staff_notifications_are_ordered_newest_first(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $olderNotification = $staffUser->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'test',
            'data' => ['message' => 'Older update.'],
            'created_at' => now()->subDay(),
        ]);
        $newerNotification = $staffUser->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'test',
            'data' => ['message' => 'New update.'],
            'created_at' => now(),
        ]);

        $this->actingAs($staffUser)
            ->get(route('staff-portal.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('notifications.0.id', $newerNotification->id)
                ->where('notifications.1.id', $olderNotification->id));
    }

    public function test_staff_can_delete_only_their_own_notifications(): void
    {
        $staffUser = User::factory()->create(['role' => 'staff']);
        $otherStaffUser = User::factory()->create(['role' => 'staff']);
        $notification = $staffUser->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'test',
            'data' => ['message' => 'A booking was assigned to you.'],
        ]);
        $otherNotification = $otherStaffUser->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'test',
            'data' => ['message' => 'Private update.'],
        ]);

        $this->actingAs($staffUser)
            ->delete(route('staff-portal.notifications.destroy', $otherNotification))
            ->assertNotFound();
        $this->assertDatabaseHas('notifications', ['id' => $otherNotification->id]);

        $this->delete(route('staff-portal.notifications.destroy', $notification))
            ->assertRedirect();
        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
    }

    public function test_reassignment_notifies_the_new_staff_account(): void
    {
        $firstUser = User::factory()->create(['role' => 'staff']);
        $secondUser = User::factory()->create(['role' => 'staff']);
        $firstStaff = WasherStaff::query()->create(['name' => 'First Washer', 'user_id' => $firstUser->id]);
        $secondStaff = WasherStaff::query()->create(['name' => 'Second Washer', 'user_id' => $secondUser->id]);
        $customer = Customer::query()->create(['name' => 'Customer', 'email' => 'customer@example.com']);
        $package = WashPackage::query()->create(['name' => 'Express', 'price' => 20]);
        $schedulingService = app(CarWashSchedulingService::class);
        $booking = $schedulingService->createServiceJob([
            'customer_id' => $customer->id,
            'wash_package_id' => $package->id,
            'washer_staff_id' => $firstStaff->id,
            'vehicle_plate' => 'REASSIGN 123',
            'vehicle_type' => 'Sedan',
            'booking_time' => now()->addDays(2)->format('Y-m-d H:i:s'),
        ]);

        $schedulingService->updateServiceJob($booking, ['washer_staff_id' => $secondStaff->id]);

        $this->assertSame(1, $firstUser->notifications()->count());
        $this->assertSame(1, $secondUser->notifications()->count());
        $this->assertSame($booking->id, $secondUser->notifications()->firstOrFail()->data['service_job_id']);
    }

    public function test_customers_and_admins_are_redirected_to_their_own_portals(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'customer']))
            ->get(route('staff-portal.index'))
            ->assertRedirect(route('customer-portal.index'));

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->get(route('staff-portal.index'))
            ->assertRedirect(route('dashboard'));
    }

    private function createBooking(
        Customer $customer,
        WashPackage $package,
        ?WasherStaff $staff,
        string $plate = 'TEST 123'
    ): ServiceJob {
        return ServiceJob::query()->create([
            'customer_id' => $customer->id,
            'wash_package_id' => $package->id,
            'washer_staff_id' => $staff?->id,
            'vehicle_plate' => $plate,
            'vehicle_type' => 'Sedan',
            'booking_time' => now()->addDays(2),
            'grand_total' => $package->price,
            'service_status' => 'pending',
        ]);
    }
}
