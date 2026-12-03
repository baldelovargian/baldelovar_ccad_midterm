import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    CalendarDays,
    CarFront,
    CheckCircle2,
    Clock3,
    MapPin,
    Sparkles,
    UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Map, MapControls, MapMarker, MarkerContent, useMap } from '@/components/ui/map';

interface Customer {
    name: string;
    phone: string;
    email: string;
}

interface WashPackage {
    id: number;
    name: string;
    category: 'car' | 'motorcycle';
    price: string | number;
    description: string | null;
}

interface Booking {
    id: number;
    vehicle_plate: string;
    vehicle_type: string;
    location_latitude: number | null;
    location_longitude: number | null;
    location_address: string | null;
    booking_time: string;
    grand_total: string | number;
    service_status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    payment_status: 'unpaid' | 'paid';
    payment_method: string | null;
    wash_package: string | null;
    washer_staff: { name: string; phone: string | null; description: string | null } | null;
}

interface Props {
    customer: Customer;
    washPackages: WashPackage[];
    bookings: Booking[];
    history: Booking[];
    bookingPagination: { previous: string | null; next: string | null };
    historyPagination: { previous: string | null; next: string | null };
    summary: { total: number; upcoming: number };
    nextBooking: string | null;
    activeSection: 'overview' | 'appointments' | 'book' | 'history';
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Customer Portal', href: '/customer-portal' }];

function formatCurrency(value: string | number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value));
}

function formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function ErrorText({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-rose-600">{message}</p> : null;
}

function statusStyle(status: Booking['service_status']): string {
    if (status === 'completed') return 'bg-emerald-50 text-emerald-700';
    if (status === 'cancelled') return 'bg-slate-100 text-slate-600';
    if (status === 'in_progress') return 'bg-sky-50 text-sky-700';
    return 'bg-amber-50 text-amber-700';
}

function PickupMapInteractions({
    latitude,
    longitude,
    onSelect,
}: {
    latitude: number | null;
    longitude: number | null;
    onSelect: (location: { latitude: number; longitude: number }) => void;
}) {
    const { map } = useMap();
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;

    useEffect(() => {
        if (!map) return;

        const handleClick = (event: { lngLat: { lat: number; lng: number } }) => {
            onSelectRef.current({ latitude: event.lngLat.lat, longitude: event.lngLat.lng });
        };
        map.on('click', handleClick);
        return () => {
            map.off('click', handleClick);
        };
    }, [map]);

    useEffect(() => {
        if (map && latitude !== null && longitude !== null) {
            map.flyTo({ center: [longitude, latitude], zoom: 15 });
        }
    }, [latitude, longitude, map]);

    return null;
}

export default function CustomerPortal({
    customer,
    washPackages,
    bookings,
    history,
    bookingPagination,
    historyPagination,
    summary,
    nextBooking,
    activeSection,
}: Props) {
    const [successMessage, setSuccessMessage] = useState('');
    const [locationMessage, setLocationMessage] = useState('');
    const form = useForm({
        name: customer.name,
        phone: customer.phone,
        vehicle_category: 'car',
        wash_package_id: '',
        vehicle_plate: '',
        vehicle_type: '',
        location_latitude: null as number | null,
        location_longitude: null as number | null,
        location_address: '',
        booking_time: '',
    });
    const autoLocationRequestStarted = useRef(false);
    const userSelectedLocation = useRef(false);
    const setFormData = form.setData;
    const filteredWashPackages = washPackages.filter((washPackage) => washPackage.category === form.data.vehicle_category);
    const selectedWashPackage = filteredWashPackages.find((washPackage) => String(washPackage.id) === form.data.wash_package_id);

    const selectPickupLocation = (location: { latitude: number; longitude: number }) => {
        userSelectedLocation.current = true;
        form.setData((currentData) => ({
            ...currentData,
            location_latitude: location.latitude,
            location_longitude: location.longitude,
            location_address: '',
        }));
        setLocationMessage('This map location will be shared with the admin and the washer assigned to this booking.');
    };

    const selectVehicleCategory = (category: 'car' | 'motorcycle') => {
        form.setData((currentData) => ({ ...currentData, vehicle_category: category, wash_package_id: '' }));
        form.clearErrors('wash_package_id');
    };

    const shareLocation = useCallback((automatic = false) => {
        setLocationMessage(automatic ? 'Detecting your current location...' : '');
        if (!automatic) userSelectedLocation.current = true;
        if (!navigator.geolocation) {
            setLocationMessage('Location sharing is not available in this browser.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (automatic && userSelectedLocation.current) return;
                setFormData((currentData) => ({
                    ...currentData,
                    location_latitude: position.coords.latitude,
                    location_longitude: position.coords.longitude,
                    location_address: '',
                }));
                setLocationMessage('Your location will be shared with the admin and the washer assigned to this booking.');
            },
            () => setLocationMessage('Location could not be retrieved. Allow location access in your browser and try again.'),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    }, [setFormData]);

    useEffect(() => {
        if (activeSection !== 'book' || autoLocationRequestStarted.current || userSelectedLocation.current) return;

        autoLocationRequestStarted.current = true;
        shareLocation(true);
    }, [activeSection, shareLocation]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        setSuccessMessage('');
        form.post(route('customer-portal.bookings.store'), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset(
                    'wash_package_id',
                    'vehicle_plate',
                    'vehicle_type',
                    'location_latitude',
                    'location_longitude',
                    'location_address',
                    'booking_time',
                );
                setSuccessMessage('Your wash appointment has been booked.');
            },
        });
    };

    const cancelBooking = (id: number) => {
        if (window.confirm('Cancel this pending appointment?')) {
            setSuccessMessage('');
            form.post(route('customer-portal.bookings.cancel', id), {
                preserveScroll: true,
                onSuccess: () => setSuccessMessage('Your booking has been cancelled.'),
            });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Customer portal" />
            <main className="min-h-full flex-1 bg-slate-50 p-5 text-slate-900 sm:p-8">
                <div className="mx-auto max-w-7xl">
                    {activeSection === 'overview' && (
                        <>
                    <section
                        id="overview"
                        className="relative scroll-mt-36 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 px-6 py-10 text-white shadow-xl shadow-slate-900/10 sm:px-10 sm:py-12"
                    >
                        <div className="absolute -top-20 -right-10 size-72 rounded-full border-[40px] border-white/[0.06]" />
                        <div className="absolute right-1/4 bottom-[-8rem] size-72 rounded-full bg-cyan-400/10 blur-3xl" />
                        <div className="relative max-w-2xl">
                            <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-cyan-300">
                                <Sparkles className="size-4" /> YOUR CAR, FRESH AGAIN
                            </p>
                            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                                Good to see you, {customer.name.split(' ')[0]}.
                            </h1>
                            <p className="mt-3 max-w-xl leading-7 text-slate-200">
                                Book your next wash in just a few steps. Keep track of appointments and service updates, all in one place.
                            </p>
                            <Link
                                href="/customer-portal?section=book"
                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-950/20 transition hover:bg-cyan-200"
                            >
                                <CalendarDays className="size-4" /> Book a wash
                            </Link>
                        </div>
                        <div className="absolute right-12 bottom-8 hidden text-cyan-300/25 md:block">
                            <CarFront className="size-40" strokeWidth={1} />
                        </div>
                    </section>

                    <section aria-label="Customer account details" className="mt-6 grid gap-4 sm:grid-cols-3">
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <p className="flex items-center gap-2 text-sm font-medium text-slate-500">
                                <UserRound className="size-4" /> Customer name
                            </p>
                            <p className="mt-2 font-semibold text-slate-950">{customer.name}</p>
                        </article>
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-medium text-slate-500">Phone number</p>
                            <p className="mt-2 font-semibold text-slate-950">{customer.phone || 'Not provided'}</p>
                        </article>
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-medium text-slate-500">Email address</p>
                            <p className="mt-2 truncate font-semibold text-slate-950" title={customer.email}>
                                {customer.email}
                            </p>
                        </article>
                    </section>

                    <section className="mt-6 grid gap-4 sm:grid-cols-3">
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                            <p className="text-sm text-slate-600">Total appointments</p>
                            <p className="mt-2 text-3xl font-semibold text-slate-950">{summary.total}</p>
                        </article>
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                            <p className="text-sm text-slate-600">Upcoming visits</p>
                            <p className="text-primary mt-2 text-3xl font-semibold">{summary.upcoming}</p>
                        </article>
                        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                            <p className="text-sm text-slate-600">Next appointment</p>
                            <p className="mt-2 text-base font-semibold text-slate-950">{nextBooking ? formatDate(nextBooking) : 'Not booked yet'}</p>
                        </article>
                    </section>
                        </>
                    )}

                    {successMessage && (
                        <p
                            role="status"
                            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                        >
                            {successMessage}
                        </p>
                    )}

                    {activeSection === 'history' && (
                        <section className="mx-auto mt-2 max-w-4xl" aria-labelledby="booking-history-heading">
                            <div className="mb-4">
                                <h1 id="booking-history-heading" className="text-2xl font-semibold tracking-tight">
                                    Booking history
                                </h1>
                                <p className="mt-1 text-sm text-slate-600">Completed and cancelled appointments are kept here.</p>
                            </div>
                            <div className="space-y-3">
                                {history.map((booking) => (
                                    <article
                                        key={booking.id}
                                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                                    >
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="font-semibold">{booking.wash_package ?? 'Car wash'}</h2>
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(booking.service_status)}`}
                                                >
                                                    {booking.service_status.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                                                <CarFront className="size-4 text-slate-500" /> {booking.vehicle_type} · {booking.vehicle_plate}
                                            </p>
                                            <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                                                <Clock3 className="size-4 text-slate-500" /> {formatDate(booking.booking_time)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold">{formatCurrency(booking.grand_total)}</p>
                                            <p className="mt-1 text-xs capitalize text-slate-500">
                                                Payment: {booking.payment_status}
                                                {booking.payment_method ? ` (${booking.payment_method})` : ''}
                                            </p>
                                        </div>
                                    </article>
                                ))}
                                {history.length === 0 && (
                                    <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                                        Completed or cancelled appointments will appear here.
                                    </p>
                                )}
                            </div>
                            {(historyPagination.previous || historyPagination.next) && (
                                <nav className="mt-4 flex justify-between" aria-label="Booking history pages">
                                    {historyPagination.previous ? (
                                        <Link
                                            href={historyPagination.previous}
                                            preserveScroll
                                            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                                        >
                                            Newer history
                                        </Link>
                                    ) : (
                                        <span />
                                    )}
                                    {historyPagination.next && (
                                        <Link
                                            href={historyPagination.next}
                                            preserveScroll
                                            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                                        >
                                            Older history
                                        </Link>
                                    )}
                                </nav>
                            )}
                        </section>
                    )}

                    {(activeSection === 'appointments' || activeSection === 'book') && (
                        <div
                            className={
                                activeSection === 'appointments'
                                    ? 'mt-2 max-w-4xl'
                                    : 'mx-auto mt-2 max-w-3xl'
                            }
                        >
                            {activeSection === 'appointments' && (
                        <section id="appointments" className="scroll-mt-36">
                            <div className="mb-4">
                                <h2 className="text-xl font-semibold tracking-tight">Your appointments</h2>
                                <p className="mt-1 text-sm text-slate-600">See your booking details and current service status.</p>
                            </div>
                            <div className="space-y-3">
                                {bookings.map((booking) => (
                                    <article
                                        key={booking.id}
                                        className="hover:border-primary/30 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="font-semibold">{booking.wash_package ?? 'Car wash'}</h3>
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(booking.service_status)}`}
                                                    >
                                                        {booking.service_status.replace('_', ' ')}
                                                    </span>
                                                </div>
                                                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                                                    <CarFront className="size-4 text-slate-500" /> {booking.vehicle_type} · {booking.vehicle_plate}
                                                </p>
                                                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                                                    <Clock3 className="size-4 text-slate-500" /> {formatDate(booking.booking_time)}
                                                </p>
                                                {(booking.location_latitude !== null && booking.location_longitude !== null) ||
                                                booking.location_address ? (
                                                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                                                        <MapPin className="size-4 text-slate-500" />
                                                        {booking.location_address && (
                                                            <span className="max-w-xs truncate">{booking.location_address}</span>
                                                        )}
                                                        <a
                                                            href={
                                                                booking.location_latitude !== null && booking.location_longitude !== null
                                                                    ? `https://www.google.com/maps?q=${booking.location_latitude},${booking.location_longitude}`
                                                                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.location_address ?? '')}`
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="font-medium text-emerald-700 hover:underline"
                                                        >
                                                            View pickup location in Google Maps
                                                        </a>
                                                    </p>
                                                ) : null}
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold">{formatCurrency(booking.grand_total)}</p>
                                                <p className="mt-1 text-xs capitalize text-slate-500">
                                                    Payment: {booking.payment_status}
                                                    {booking.payment_method ? ` (${booking.payment_method})` : ''}
                                                </p>
                                            </div>
                                        </div>
                                        {booking.washer_staff && (
                                            <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                                                <h4 className="font-semibold text-emerald-950">Assigned washer: {booking.washer_staff.name}</h4>
                                                {booking.washer_staff.description && (
                                                    <p className="mt-1 text-sm text-slate-600">{booking.washer_staff.description}</p>
                                                )}
                                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                                    {booking.washer_staff.phone && (
                                                        <a
                                                            className="font-medium text-emerald-800 hover:underline"
                                                            href={`tel:${booking.washer_staff.phone}`}
                                                        >
                                                            Call {booking.washer_staff.phone}
                                                        </a>
                                                    )}
                                                    {!booking.washer_staff.phone && (
                                                        <span className="text-slate-600">Phone number has not been added.</span>
                                                    )}
                                                </div>
                                            </section>
                                        )}
                                        {!booking.washer_staff && ['pending', 'in_progress'].includes(booking.service_status) && (
                                            <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                                Your washer has not been assigned yet. Their name and contact details will appear here after the admin
                                                assigns them to this booking.
                                            </section>
                                        )}
                                        {booking.service_status === 'pending' && (
                                            <button
                                                type="button"
                                                onClick={() => cancelBooking(booking.id)}
                                                className="mt-4 text-sm font-medium text-rose-600 hover:text-rose-700"
                                            >
                                                Cancel appointment
                                            </button>
                                        )}
                                    </article>
                                ))}
                                {bookings.length === 0 && (
                                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                                        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                                            <CalendarDays className="size-6" />
                                        </span>
                                        <h3 className="mt-4 font-semibold">No unfinished appointments</h3>
                                        <p className="mt-1 text-sm text-slate-600">
                                            Your pending and in-progress bookings will appear here.
                                        </p>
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
                                            Previous appointments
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
                            )}
                            {activeSection === 'book' && (
                        <aside
                            id="book"
                            className="scroll-mt-36 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/[0.04] sm:p-6"
                        >
                            <div>
                                <p className="text-sm font-semibold text-emerald-700">SCHEDULE A VISIT</p>
                                <h2 className="mt-1 text-xl font-semibold tracking-tight">Book a wash</h2>
                                <p className="mt-1 text-sm text-slate-600">Choose a package and tell us about your vehicle.</p>
                            </div>
                            <form onSubmit={submit} className="mt-5 space-y-4">
                                <fieldset className="rounded-xl border border-slate-200 p-4">
                                    <legend className="px-2 text-sm font-semibold text-slate-800">Customer details</legend>
                                <label className="block text-sm font-medium">
                                    Name
                                    <input
                                        required
                                        value={form.data.name}
                                        onChange={(event) => form.setData('name', event.target.value)}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                    />
                                    <ErrorText message={form.errors.name} />
                                </label>
                                <label className="block text-sm font-medium">
                                    Phone number
                                    <input
                                        required
                                        type="tel"
                                        inputMode="numeric"
                                        pattern="[0-9]{11}"
                                        maxLength={11}
                                        value={form.data.phone}
                                        onChange={(event) => form.setData('phone', event.target.value.replace(/\D/g, '').slice(0, 11))}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                    />
                                    <span className="text-xs font-normal text-slate-600">Enter exactly 11 digits.</span>
                                    <ErrorText message={form.errors.phone} />
                                </label>
                                </fieldset>
                                <fieldset className="space-y-4 rounded-xl border border-slate-200 p-4">
                                    <legend className="px-2 text-sm font-semibold text-slate-800">Vehicle and package</legend>
                                <label className="block text-sm font-medium">
                                    Vehicle category
                                    <select
                                        required
                                        value={form.data.vehicle_category}
                                        onChange={(event) => selectVehicleCategory(event.target.value as 'car' | 'motorcycle')}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal text-slate-900 transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:bg-white dark:text-slate-900"
                                    >
                                        <option className="bg-white text-slate-900" value="car">Car</option>
                                        <option className="bg-white text-slate-900" value="motorcycle">Motorcycle</option>
                                    </select>
                                </label>
                                <label className="block text-sm font-medium">
                                    Wash package
                                    <select
                                        required
                                        value={form.data.wash_package_id}
                                        onChange={(event) => form.setData('wash_package_id', event.target.value)}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal text-slate-900 transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:bg-white dark:text-slate-900"
                                    >
                                        <option className="bg-white text-slate-900" value="">Select a package</option>
                                        {filteredWashPackages.map((washPackage) => (
                                            <option className="bg-white text-slate-900" key={washPackage.id} value={washPackage.id}>
                                                {washPackage.name} — {formatCurrency(washPackage.price)}
                                            </option>
                                        ))}
                                    </select>
                                    <ErrorText message={form.errors.wash_package_id} />
                                </label>
                                {selectedWashPackage && (
                                    <section
                                        aria-live="polite"
                                        className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-slate-700"
                                    >
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <h3 className="font-semibold text-emerald-950">{selectedWashPackage.name}</h3>
                                            <p className="font-semibold text-emerald-800">{formatCurrency(selectedWashPackage.price)}</p>
                                        </div>
                                        <p className="mt-2 leading-6">
                                            {selectedWashPackage.description?.trim() || 'No description is available for this package.'}
                                        </p>
                                    </section>
                                )}
                                </fieldset>
                                <fieldset className="space-y-4 rounded-xl border border-slate-200 p-4">
                                    <legend className="px-2 text-sm font-semibold text-slate-800">Appointment details</legend>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                    <label className="block text-sm font-medium">
                                        Vehicle type
                                        <input
                                            required
                                            placeholder="e.g. Sedan"
                                            maxLength={50}
                                            value={form.data.vehicle_type}
                                            onChange={(event) => form.setData('vehicle_type', event.target.value)}
                                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                        />
                                        <ErrorText message={form.errors.vehicle_type} />
                                    </label>
                                    <label className="block text-sm font-medium">
                                        Plate number
                                        <input
                                            required
                                            placeholder="ABC 123"
                                            maxLength={8}
                                            value={form.data.vehicle_plate}
                                            onChange={(event) => form.setData('vehicle_plate', event.target.value)}
                                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                        />
                                        <ErrorText message={form.errors.vehicle_plate} />
                                    </label>
                                </div>
                                <label className="block text-sm font-medium">
                                    Appointment date and time
                                    <input
                                        required
                                        type="datetime-local"
                                        min={new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)}
                                        value={form.data.booking_time}
                                        onChange={(event) => form.setData('booking_time', event.target.value)}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                    />
                                    <ErrorText message={form.errors.booking_time} />
                                </label>
                                </fieldset>
                                <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                                        <MapPin className="size-4 text-emerald-700" /> Share pickup location (optional)
                                    </h3>
                                    <p className="mt-1 text-xs leading-5 text-slate-600">
                                        Your device location is requested when this booking form opens. If allowed, it sets the pickup pin automatically;
                                        you can adjust it on the map or type an address instead.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => shareLocation()}
                                        className="mt-3 rounded-lg border border-emerald-700 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                                    >
                                        {form.data.location_latitude === null ? 'Use my current location' : 'Update shared location'}
                                    </button>
                                    <div className="mt-4 h-64 overflow-hidden rounded-lg border border-slate-200">
                                        <Map
                                            center={[
                                                form.data.location_longitude ?? 121.774,
                                                form.data.location_latitude ?? 12.8797,
                                            ]}
                                            zoom={form.data.location_latitude === null ? 5 : 15}
                                            className="h-full w-full"
                                        >
                                            <PickupMapInteractions
                                                latitude={form.data.location_latitude}
                                                longitude={form.data.location_longitude}
                                                onSelect={selectPickupLocation}
                                            />
                                            <MapControls position="bottom-right" showZoom />
                                            {form.data.location_latitude !== null && form.data.location_longitude !== null && (
                                                <MapMarker
                                                    longitude={form.data.location_longitude}
                                                    latitude={form.data.location_latitude}
                                                    draggable
                                                    anchor="bottom"
                                                    onDragEnd={({ lat, lng }) => selectPickupLocation({ latitude: lat, longitude: lng })}
                                                >
                                                    <MarkerContent>
                                                        <MapPin className="size-8 fill-emerald-700 text-white drop-shadow-lg" />
                                                    </MarkerContent>
                                                </MapMarker>
                                            )}
                                        </Map>
                                    </div>
                                    <p className="mt-2 text-xs text-slate-600">Click the map to set your pickup point, or drag the pin to adjust it.</p>
                                    {(form.data.location_latitude !== null || form.data.location_address !== '') && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                userSelectedLocation.current = true;
                                                form.setData((currentData) => ({
                                                    ...currentData,
                                                    location_latitude: null,
                                                    location_longitude: null,
                                                    location_address: '',
                                                }));
                                                setLocationMessage('Location sharing removed from this booking.');
                                            }}
                                            className="ml-3 text-sm font-medium text-slate-600 hover:underline"
                                        >
                                            Remove
                                        </button>
                                    )}
                                    <label className="mt-4 block text-sm font-medium">
                                        Or type your pickup address or landmark
                                        <input
                                            type="text"
                                            maxLength={500}
                                            placeholder="Street, barangay, building, or nearby landmark"
                                            value={form.data.location_address}
                                            onChange={(event) => {
                                                const address = event.target.value;
                                                userSelectedLocation.current = true;
                                                form.setData((currentData) => ({
                                                    ...currentData,
                                                    location_address: address,
                                                    location_latitude: null,
                                                    location_longitude: null,
                                                }));
                                                setLocationMessage(
                                                    address
                                                        ? 'This address will be shared with the admin and the washer assigned to this booking.'
                                                        : '',
                                                );
                                            }}
                                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal text-slate-900 placeholder:text-slate-500 transition outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                                        />
                                        <ErrorText message={form.errors.location_address} />
                                    </label>
                                    {locationMessage && (
                                        <p role="status" className="mt-2 text-xs text-slate-600">
                                            {locationMessage}
                                        </p>
                                    )}
                                    <ErrorText message={form.errors.location_latitude ?? form.errors.location_longitude} />
                                </section>
                                <ErrorText
                                    message={'booking' in form.errors && typeof form.errors.booking === 'string' ? form.errors.booking : undefined}
                                />
                                <button
                                    type="submit"
                                    disabled={form.processing || filteredWashPackages.length === 0}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <CheckCircle2 className="size-4" />
                                    {form.processing ? 'Booking...' : 'Confirm booking'}
                                </button>
                                {filteredWashPackages.length === 0 && (
                                    <p className="text-center text-sm text-slate-600">
                                        No {form.data.vehicle_category} wash packages are available right now.
                                    </p>
                                )}
                            </form>
                        </aside>
                            )}
                        </div>
                    )}
                    <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-600">
                        Signed in as {customer.email} · Your appointments are private to your account.
                    </footer>
                </div>
            </main>
        </AppLayout>
    );
}
