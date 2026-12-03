import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import type { FormDataConvertible } from '@inertiajs/core';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { MapPin } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';

interface Customer {
    id: number;
    name: string;
}

interface WashPackage {
    id: number;
    name: string;
    price: string | number;
}

interface WasherStaff {
    id: number;
    name: string;
    status: 'available' | 'busy' | 'off_duty';
}

interface ServiceJob {
    id: number;
    customer_id: number;
    wash_package_id: number;
    washer_staff_id: number | null;
    vehicle_plate: string;
    vehicle_type: string;
    customer_latitude: number | null;
    customer_longitude: number | null;
    customer_location_address: string | null;
    booking_time: string;
    add_on_service: string | null;
    add_on_cost: string | number;
    grand_total: string | number;
    service_status: string;
    payment_status: 'unpaid' | 'paid';
    collected_by?: { id: number; name: string } | null;
    customer?: Customer;
    wash_package?: WashPackage;
    washer_staff?: WasherStaff | null;
}

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    serviceJobs: { data: ServiceJob[]; links: PageLink[] };
    customers: Customer[];
    washPackages: WashPackage[];
    washerStaff: WasherStaff[];
    filters: { search: string };
    openForm: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Service Jobs', href: '/service-jobs' },
];

function ErrorText({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

function toDateTimeLocal(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function AssignWasher({ job, washerStaff }: { job: ServiceJob; washerStaff: WasherStaff[] }) {
    const form = useForm<{ [key: string]: FormDataConvertible; washer_staff_id: string }>({ washer_staff_id: '' });
    const availableStaff = washerStaff.filter((staff) => staff.status === 'available');

    const assign = (event: FormEvent) => {
        event.preventDefault();
        form.put(route('service-jobs.update', job.id), { preserveScroll: true });
    };

    return (
        <form onSubmit={assign} className="flex min-w-56 flex-wrap items-start gap-2">
            <div className="min-w-36 flex-1">
                <select
                    aria-label={`Assign washer for ${job.vehicle_plate}`}
                    required
                    value={form.data.washer_staff_id}
                    onChange={(event) => form.setData('washer_staff_id', event.target.value)}
                    disabled={availableStaff.length === 0 || form.processing}
                    className="border-input bg-card w-full rounded-xl border p-2.5 text-sm shadow-sm dark:bg-slate-950"
                >
                    <option value="">{availableStaff.length ? 'Select available washer' : 'No washers available'}</option>
                    {availableStaff.map((staff) => (
                        <option key={staff.id} value={staff.id}>
                            {staff.name}
                        </option>
                    ))}
                </select>
                <ErrorText message={form.errors.washer_staff_id ?? form.errors.booking_time ?? form.errors.booking} />
            </div>
            <button
                type="submit"
                disabled={!form.data.washer_staff_id || form.processing}
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-3 py-2 text-xs font-semibold shadow-sm transition disabled:opacity-50"
            >
                Assign
            </button>
        </form>
    );
}

export default function ServiceJobIndex({ serviceJobs, customers, washPackages, washerStaff, filters, openForm }: Props) {
    const [editing, setEditing] = useState<ServiceJob | null>(null);
    const [formOpen, setFormOpen] = useState(openForm);
    const form = useForm({
        customer_id: '',
        wash_package_id: '',
        washer_staff_id: '',
        vehicle_plate: '',
        vehicle_type: '',
        booking_time: '',
        add_on_service: '',
        add_on_cost: '0',
        service_status: 'pending',
        delete: '',
    });

    const startCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setFormOpen(true);
    };

    const startEdit = (job: ServiceJob) => {
        setEditing(job);
        form.setData({
            customer_id: String(job.customer_id),
            wash_package_id: String(job.wash_package_id),
            washer_staff_id: job.washer_staff_id ? String(job.washer_staff_id) : '',
            vehicle_plate: job.vehicle_plate,
            vehicle_type: job.vehicle_type,
            booking_time: toDateTimeLocal(job.booking_time),
            add_on_service: job.add_on_service ?? '',
            add_on_cost: String(job.add_on_cost ?? 0),
            service_status: job.service_status,
            delete: '',
        });
        form.clearErrors();
        setFormOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setEditing(null);
                setFormOpen(false);
            },
        };
        if (editing) form.put(route('service-jobs.update', editing.id), options);
        else form.post(route('service-jobs.store'), options);
    };

    const remove = (job: ServiceJob) => {
        if (window.confirm(`Delete the booking for ${job.vehicle_plate}?`)) {
            form.delete(route('service-jobs.destroy', job.id), { preserveScroll: true });
        }
    };

    const search = (event: ChangeEvent<HTMLInputElement>) => {
        router.get('/service-jobs', { search: event.target.value }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Service Jobs" />
            <main className="min-h-full space-y-6 bg-slate-50/70 p-5 sm:p-8 dark:bg-slate-950">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Service Jobs</h1>
                        <p className="text-sm text-slate-500">Schedule and manage car wash bookings. Jobs are listed first come, first served.</p>
                    </div>
                    <button
                        type="button"
                        onClick={startCreate}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        Add service job
                    </button>
                </header>

                {formOpen && (
                    <form
                        onSubmit={submit}
                        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <label className="text-sm">
                            Customer
                            <select
                                required
                                value={form.data.customer_id}
                                onChange={(event) => form.setData('customer_id', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="">Select customer</option>
                                {customers.map((customer) => (
                                    <option key={customer.id} value={customer.id}>
                                        {customer.name}
                                    </option>
                                ))}
                            </select>
                            <ErrorText message={form.errors.customer_id} />
                        </label>
                        <label className="text-sm">
                            Wash package
                            <select
                                required
                                value={form.data.wash_package_id}
                                onChange={(event) => form.setData('wash_package_id', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="">Select package</option>
                                {washPackages.map((pkg) => (
                                    <option key={pkg.id} value={pkg.id}>
                                        {pkg.name} (${Number(pkg.price).toFixed(2)})
                                    </option>
                                ))}
                            </select>
                            <ErrorText message={form.errors.wash_package_id} />
                        </label>
                        <label className="text-sm">
                            Washer staff
                            <select
                                required
                                value={form.data.washer_staff_id}
                                onChange={(event) => form.setData('washer_staff_id', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="">Select staff</option>
                                {washerStaff
                                    .filter((staff) => staff.status === 'available' || staff.id === editing?.washer_staff_id)
                                    .map((staff) => (
                                        <option key={staff.id} value={staff.id}>
                                            {staff.name} ({staff.status.replace('_', ' ')})
                                        </option>
                                    ))}
                            </select>
                            <ErrorText message={form.errors.washer_staff_id} />
                        </label>
                        <label className="text-sm">
                            Vehicle plate
                            <input
                                required
                                value={form.data.vehicle_plate}
                                onChange={(event) => form.setData('vehicle_plate', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.vehicle_plate} />
                        </label>
                        <label className="text-sm">
                            Vehicle type
                            <input
                                required
                                value={form.data.vehicle_type}
                                onChange={(event) => form.setData('vehicle_type', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.vehicle_type} />
                        </label>
                        <label className="text-sm">
                            Booking time
                            <input
                                required
                                type="datetime-local"
                                value={form.data.booking_time}
                                onChange={(event) => form.setData('booking_time', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.booking_time} />
                        </label>
                        <label className="text-sm">
                            Add-on service
                            <input
                                value={form.data.add_on_service}
                                onChange={(event) => form.setData('add_on_service', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.add_on_service} />
                        </label>
                        <label className="text-sm">
                            Add-on cost
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.add_on_cost}
                                onChange={(event) => form.setData('add_on_cost', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.add_on_cost} />
                        </label>
                        <label className="text-sm">
                            Status
                            <select
                                value={form.data.service_status}
                                onChange={(event) => form.setData('service_status', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="pending">Pending</option>
                                <option value="in_progress">In progress</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                            <ErrorText message={form.errors.service_status} />
                        </label>
                        <div className="flex gap-2 md:col-span-3">
                            <button
                                disabled={form.processing}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50"
                            >
                                {editing ? 'Save changes' : 'Create booking'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="border-input hover:bg-muted rounded-xl border px-4 py-2.5 text-sm font-medium transition"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}
                <ErrorText message={form.errors.booking ?? form.errors.delete} />

                <input
                    type="search"
                    defaultValue={filters.search}
                    onChange={search}
                    placeholder="Search plate or customer..."
                    className="border-input focus:border-primary focus:ring-primary/10 w-full max-w-sm rounded-xl border bg-white p-3 text-sm shadow-sm transition outline-none focus:ring-4"
                />
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b text-slate-500">
                                <th className="p-3">Vehicle</th>
                                <th className="p-3">Customer</th>
                                <th className="p-3">Package</th>
                                <th className="p-3">Customer location</th>
                                <th className="p-3">Washer</th>
                                <th className="p-3">Booking time</th>
                                <th className="p-3">Total</th>
                                <th className="p-3">Payment</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {serviceJobs.data.map((job) => (
                                <tr key={job.id} className="border-b last:border-0">
                                    <td className="p-3 font-medium">
                                        {job.vehicle_plate}
                                        <br />
                                        <span className="font-normal text-slate-500">{job.vehicle_type}</span>
                                    </td>
                                    <td className="p-3">{job.customer?.name ?? '—'}</td>
                                    <td className="p-3">{job.wash_package?.name ?? '—'}</td>
                                    <td className="p-3">
                                        {(job.customer_latitude !== null && job.customer_longitude !== null) || job.customer_location_address ? (
                                            <div>
                                                {job.customer_location_address && <p className="mb-1">{job.customer_location_address}</p>}
                                                <a
                                                    href={
                                                        job.customer_latitude !== null && job.customer_longitude !== null
                                                            ? `https://www.google.com/maps?q=${job.customer_latitude},${job.customer_longitude}`
                                                            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.customer_location_address ?? '')}`
                                                    }
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                                                >
                                                    <MapPin className="size-4" /> Open map
                                                </a>
                                            </div>
                                        ) : (
                                            <span className="text-slate-500">Not shared</span>
                                        )}
                                    </td>
                                    <td className="p-3">
                                        {job.washer_staff ? (
                                            <span>
                                                {job.washer_staff.name}
                                                <span className="ml-1 text-xs text-slate-500 capitalize">
                                                    ({job.washer_staff.status.replace('_', ' ')})
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="font-medium text-amber-700">Unassigned</span>
                                        )}
                                    </td>
                                    <td className="p-3">{new Date(job.booking_time).toLocaleString()}</td>
                                    <td className="p-3">${Number(job.grand_total).toFixed(2)}</td>
                                    <td className="p-3 capitalize">
                                        {job.payment_status}
                                        {job.payment_status === 'paid' && (
                                            <span className="block text-xs text-slate-500">
                                                Cash{job.collected_by ? ` received by ${job.collected_by.name}` : ''}
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-3 capitalize">{job.service_status.replace('_', ' ')}</td>
                                    <td className="flex gap-3 p-3">
                                        {job.service_status === 'completed' && job.payment_status === 'unpaid' && (
                                            <button
                                                type="button"
                                                onClick={() => router.patch(route('service-jobs.mark-paid', job.id), {}, { preserveScroll: true })}
                                                className="text-green-700 hover:underline"
                                            >
                                                Record cash payment
                                            </button>
                                        )}
                                        {job.service_status !== 'cancelled' && (
                                            <>
                                                {!job.washer_staff && <AssignWasher job={job} washerStaff={washerStaff} />}
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(job)}
                                                    className="text-primary font-medium hover:underline"
                                                >
                                                    Edit
                                                </button>
                                            </>
                                        )}
                                        <button type="button" onClick={() => remove(job)} className="text-red-600 hover:underline">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {serviceJobs.data.length === 0 && (
                                <tr>
                                    <td colSpan={10} className="p-5 text-center text-slate-500">
                                        No service jobs found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <nav className="flex flex-wrap gap-2" aria-label="Service job pages">
                    {serviceJobs.links.map((link, index) => (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url ?? '#'}
                            className={`border-input rounded-lg border px-3 py-1.5 text-sm transition ${link.active ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-sm' : 'hover:bg-muted bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-100'} ${link.url ? '' : 'pointer-events-none border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}`}
                        >
                            {link.label.replace('&laquo;', '«').replace('&raquo;', '»')}
                        </Link>
                    ))}
                </nav>
                <Link href="/dashboard" className="text-primary text-sm font-medium hover:underline">
                    Back to dashboard
                </Link>
            </main>
        </AppLayout>
    );
}
