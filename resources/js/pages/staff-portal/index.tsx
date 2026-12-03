import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Bell, CalendarDays, CarFront, Check, Clock3, MapPin, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';

interface Booking {
    id: number;
    vehicle_plate: string;
    vehicle_type: string;
    location_latitude: number | null;
    location_longitude: number | null;
    location_address: string | null;
    booking_time: string;
    service_status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    payment_status: 'unpaid' | 'paid';
    grand_total: string | number;
    customer: string | null;
    wash_package: string | null;
}

interface StaffNotification {
    id: string;
    data: { message?: string; vehicle_plate?: string; booking_time?: string };
    read_at: string | null;
    created_at: string;
}

type AvailabilityStatus = 'available' | 'busy' | 'off_duty';

interface Props {
    staff: { name: string; status: AvailabilityStatus | null };
    linked: boolean;
    bookings: Booking[];
    bookingPagination: { previous: string | null; next: string | null };
    summary: { total: number; active: number };
    notifications: StaffNotification[];
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Staff Portal', href: '/staff-portal' }];

function formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function BookingCard({ booking }: { booking: Booking }) {
    const nextStatus = booking.service_status === 'pending' ? 'in_progress' : booking.service_status === 'in_progress' ? 'completed' : null;
    const form = useForm({ service_status: nextStatus ?? '' });
    const paymentForm = useForm({});
    const pickupDestination =
        booking.location_latitude !== null && booking.location_longitude !== null
            ? `${booking.location_latitude},${booking.location_longitude}`
            : booking.location_address ?? '';

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform(() => ({ service_status: nextStatus ?? '' }));
        form.put(route('staff-portal.bookings.status', booking.id), { preserveScroll: true });
    };

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{booking.vehicle_plate}</h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 capitalize dark:bg-slate-800 dark:text-slate-200">
                            {booking.service_status.replace('_', ' ')}
                        </span>
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <CarFront className="size-4" /> {booking.vehicle_type} · {booking.customer ?? 'Customer'}
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <CalendarDays className="size-4" /> {formatDate(booking.booking_time)}
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{booking.wash_package ?? 'Wash service'}</p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Payment: {booking.payment_status === 'paid' ? 'Cash received' : 'Unpaid'}
                    </p>
                    {(booking.location_latitude !== null && booking.location_longitude !== null) || booking.location_address ? (
                        <>
                            {booking.location_address && (
                                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                                    <MapPin className="size-4" /> {booking.location_address}
                                </p>
                            )}
                            <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pickupDestination)}&travelmode=driving`}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline"
                            >
                                <MapPin className="size-4" /> Directions, distance and ETA in Google Maps
                            </a>
                        </>
                    ) : null}
                </div>
                {nextStatus && (
                    <form onSubmit={submit}>
                        <input type="hidden" value={form.data.service_status} />
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                        >
                            <Check className="size-4" />
                            Mark {nextStatus === 'in_progress' ? 'in progress' : 'completed'}
                        </button>
                        {form.errors.service_status && <p className="mt-2 text-sm text-rose-600">{form.errors.service_status}</p>}
                    </form>
                )}
                {booking.service_status === 'completed' && booking.payment_status === 'unpaid' && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            paymentForm.patch(route('staff-portal.bookings.payment', booking.id), { preserveScroll: true });
                        }}
                    >
                        <button
                            type="submit"
                            disabled={paymentForm.processing}
                            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                        >
                            {paymentForm.processing ? 'Saving...' : 'Record cash received'}
                        </button>
                        {paymentForm.errors.payment && <p className="mt-2 text-sm text-rose-600">{paymentForm.errors.payment}</p>}
                    </form>
                )}
            </div>
        </article>
    );
}

export default function StaffPortal({ staff, linked, bookings, bookingPagination, summary, notifications }: Props) {
    const unreadCount = notifications.filter((notification) => !notification.read_at).length;
    const availabilityForm = useForm<{ status: AvailabilityStatus }>({ status: staff.status ?? 'available' });

    const updateAvailability = (event: FormEvent) => {
        event.preventDefault();
        availabilityForm.patch(route('staff-portal.availability'), { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Staff Portal" />
            <main className="min-h-full flex-1 bg-slate-50 p-5 sm:p-8 dark:bg-slate-950">
                <div className="mx-auto max-w-6xl space-y-8">
                        <header>
                            <p className="text-sm font-semibold tracking-wide text-emerald-700 dark:text-emerald-400">WASHER WORKSPACE</p>
                            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Hello, {staff.name}</h1>
                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                                Your assigned appointments and booking updates are here.
                            </p>
                        </header>

                        {linked && (
                            <form
                                onSubmit={updateAvailability}
                                className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                            >
                                <label className="min-w-52 flex-1 text-sm font-medium">
                                    Your availability
                                    <select
                                        value={availabilityForm.data.status}
                                        onChange={(event) => {
                                            const status = event.target.value;
                                            if (status === 'available' || status === 'busy' || status === 'off_duty') {
                                                availabilityForm.setData('status', status);
                                            }
                                        }}
                                        disabled={availabilityForm.processing}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        <option value="available">Available</option>
                                        <option value="busy">Busy</option>
                                        <option value="off_duty">Off Duty</option>
                                    </select>
                                    {availabilityForm.errors.status && <p className="mt-1 text-sm text-rose-600">{availabilityForm.errors.status}</p>}
                                </label>
                                <button
                                    type="submit"
                                    disabled={availabilityForm.processing || availabilityForm.data.status === staff.status}
                                    className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                                >
                                    {availabilityForm.processing ? 'Saving...' : 'Update availability'}
                                </button>
                            </form>
                        )}

                        {!linked && (
                            <div
                                role="status"
                                className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
                            >
                                Your login does not have a washer staff profile linked yet. Please ask an admin to select your account in the Washer
                                Staff page.
                            </div>
                        )}

                        <section className="grid gap-4 sm:grid-cols-3">
                            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <p className="text-sm text-slate-500">Active appointments</p>
                                <p className="mt-2 text-3xl font-semibold">{summary.active}</p>
                            </article>
                            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <p className="text-sm text-slate-500">All assigned</p>
                                <p className="mt-2 text-3xl font-semibold">{summary.total}</p>
                            </article>
                            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <p className="text-sm text-slate-500">Unread updates</p>
                                <p className="mt-2 text-3xl font-semibold">{unreadCount}</p>
                            </article>
                        </section>

                        <section id="assigned-appointments" className="scroll-mt-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h2 className="text-xl font-semibold">Assigned appointments</h2>
                                    <p className="mt-1 text-sm text-slate-500">Update each job as you work through it.</p>
                                </div>
                            </div>
                            <div className="space-y-3">
                                {bookings.map((booking) => (
                                    <BookingCard key={booking.id} booking={booking} />
                                ))}
                                {bookings.length === 0 && (
                                    <div className="rounded-2xl border border-dashed bg-white px-6 py-12 text-center dark:bg-slate-900">
                                        <CarFront className="mx-auto size-8 text-slate-400" />
                                        <h3 className="mt-3 font-semibold">No appointments assigned</h3>
                                        <p className="mt-1 text-sm text-slate-500">New assignments from your admin will appear here.</p>
                                    </div>
                                )}
                            </div>
                            {(bookingPagination.previous || bookingPagination.next) && (
                                <nav className="mt-4 flex justify-between" aria-label="Appointment pages">
                                    {bookingPagination.previous ? (
                                        <Link
                                            href={bookingPagination.previous}
                                            preserveScroll
                                            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                                        >
                                            Newer appointments
                                        </Link>
                                    ) : (
                                        <span />
                                    )}
                                    {bookingPagination.next && (
                                        <Link
                                            href={bookingPagination.next}
                                            preserveScroll
                                            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                                        >
                                            Older appointments
                                        </Link>
                                    )}
                                </nav>
                            )}
                        </section>

                        <section id="assignment-notifications" className="scroll-mt-6">
                            <div className="mb-4 flex items-center gap-2">
                                <Bell className="size-5 text-emerald-700" />
                                <div>
                                    <h2 className="text-xl font-semibold">Assignment notifications</h2>
                                    <p className="mt-1 text-sm text-slate-500">Recent appointments assigned to you.</p>
                                </div>
                            </div>
                            <div className="space-y-3">
                                {notifications.map((notification) => (
                                    <article
                                        key={notification.id}
                                        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                                            notification.read_at
                                                ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                                                : 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <span className="mt-0.5 flex size-9 items-center justify-center rounded-full bg-white text-emerald-700 dark:bg-slate-800">
                                                <Clock3 className="size-4" />
                                            </span>
                                            <div>
                                                <p className="text-sm font-medium">{notification.data.message ?? 'A booking was assigned to you.'}</p>
                                                {notification.data.booking_time && (
                                                    <p className="mt-1 text-xs text-slate-500">{formatDate(notification.data.booking_time)}</p>
                                                )}
                                                <p className="mt-1 text-xs text-slate-500">{formatDate(notification.created_at)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            {!notification.read_at && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            route('staff-portal.notifications.read', notification.id),
                                                            {},
                                                            { preserveScroll: true },
                                                        )
                                                    }
                                                    className="text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                                                >
                                                    Mark as read
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm('Delete this notification from your history?')) {
                                                        router.delete(route('staff-portal.notifications.destroy', notification.id), {
                                                            preserveScroll: true,
                                                        });
                                                    }
                                                }}
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 hover:underline dark:text-rose-300"
                                            >
                                                <Trash2 className="size-4" />
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                ))}
                                {notifications.length === 0 && (
                                    <p className="rounded-xl border bg-white p-5 text-sm text-slate-500 dark:bg-slate-900">No notifications yet.</p>
                                )}
                            </div>
                        </section>
                    </div>
            </main>
        </AppLayout>
    );
}
