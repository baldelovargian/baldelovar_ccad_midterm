import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

interface WashPackage {
    id: number;
    name: string;
    price: string | number;
    description: string | null;
}

interface Customer {
    id: number;
    name: string;
}

interface WasherStaff {
    id: number;
    name: string;
    status: string;
}

interface ServiceJob {
    id: number;
    customer_id: number;
    wash_package_id: number;
    washer_staff_id: number | null;
    vehicle_plate: string;
    vehicle_type: string;
    booking_time: string;
    add_on_service: string | null;
    add_on_cost: string | number;
    grand_total: string | number;
    service_status: string;
    customer?: Customer;
    wash_package?: WashPackage;
    washer_staff?: WasherStaff | null;
}

interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface DashboardProps {
    washPackages: Paginated<WashPackage>;
    packageOptions: Pick<WashPackage, 'id' | 'name' | 'price'>[];
    serviceJobs: Paginated<ServiceJob>;
    customers: Customer[];
    washerStaff: WasherStaff[];
    summary: {
        packageCount: number;
        serviceJobCount: number;
        pendingJobCount: number;
        totalRevenue: string | number;
    };
    openForm: 'wash-package' | 'service-job' | null;
}

function FieldError({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

function Pagination({ links }: { links: Paginated<unknown>['links'] }) {
    return (
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Pagination">
            {links.map((link, index) => (
                <Link
                    key={`${link.label}-${index}`}
                    href={link.url ?? '#'}
                    className={`rounded border px-3 py-1 text-sm ${
                        link.active ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 text-slate-700'
                    } ${link.url ? '' : 'pointer-events-none opacity-50'}`}
                    aria-current={link.active ? 'page' : undefined}
                >
                    {link.label.replace('&laquo;', '«').replace('&raquo;', '»')}
                </Link>
            ))}
        </nav>
    );
}

function toDateTimeLocal(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return offsetDate.toISOString().slice(0, 16);
}

export default function Dashboard({ washPackages, packageOptions, serviceJobs, customers, washerStaff, summary, openForm }: DashboardProps) {
    const [packageFormOpen, setPackageFormOpen] = useState(false);
    const [editingPackage, setEditingPackage] = useState<WashPackage | null>(null);
    const [jobFormOpen, setJobFormOpen] = useState(false);
    const [editingJob, setEditingJob] = useState<ServiceJob | null>(null);
    const [customerFormOpen, setCustomerFormOpen] = useState(false);
    const [staffFormOpen, setStaffFormOpen] = useState(false);

    const customerForm = useForm({
        name: '',
        phone: '',
        email: '',
    });

    const staffForm = useForm({
        name: '',
        status: 'available',
    });

    const packageForm = useForm({
        name: '',
        price: '',
        description: '',
        delete: '',
    });

    const jobForm = useForm({
        customer_id: '',
        wash_package_id: '',
        washer_staff_id: '',
        vehicle_plate: '',
        vehicle_type: '',
        booking_time: '',
        add_on_service: '',
        add_on_cost: '0',
        service_status: 'pending',
    });

    useEffect(() => {
        if (openForm === 'wash-package') {
            setPackageFormOpen(true);
        } else if (openForm === 'service-job') {
            setJobFormOpen(true);
        }
    }, [openForm]);

    const startNewPackage = () => {
        setEditingPackage(null);
        packageForm.reset();
        packageForm.clearErrors();
        setPackageFormOpen(true);
    };

    const editPackage = (pkg: WashPackage) => {
        setEditingPackage(pkg);
        packageForm.setData({
            name: pkg.name,
            price: String(pkg.price),
            description: pkg.description ?? '',
            delete: '',
        });
        packageForm.clearErrors();
        setPackageFormOpen(true);
    };

    const savePackage = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                packageForm.reset();
                setEditingPackage(null);
                setPackageFormOpen(false);
            },
        };

        if (editingPackage) {
            packageForm.put(route('wash-packages.update', editingPackage.id), options);
        } else {
            packageForm.post(route('wash-packages.store'), options);
        }
    };

    const deletePackage = (pkg: WashPackage) => {
        if (!window.confirm(`Delete the "${pkg.name}" package?`)) return;
        packageForm.delete(route('wash-packages.destroy', pkg.id), { preserveScroll: true });
    };

    const startNewJob = () => {
        setEditingJob(null);
        jobForm.reset();
        jobForm.clearErrors();
        setJobFormOpen(true);
    };

    const editJob = (job: ServiceJob) => {
        setEditingJob(job);
        jobForm.setData({
            customer_id: String(job.customer_id),
            wash_package_id: String(job.wash_package_id),
            washer_staff_id: job.washer_staff_id ? String(job.washer_staff_id) : '',
            vehicle_plate: job.vehicle_plate,
            vehicle_type: job.vehicle_type,
            booking_time: toDateTimeLocal(job.booking_time),
            add_on_service: job.add_on_service ?? '',
            add_on_cost: String(job.add_on_cost ?? 0),
            service_status: job.service_status,
        });
        jobForm.clearErrors();
        setJobFormOpen(true);
    };

    const saveJob = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                jobForm.reset();
                setEditingJob(null);
                setJobFormOpen(false);
            },
        };

        if (editingJob) {
            jobForm.put(route('service-jobs.update', editingJob.id), options);
        } else {
            jobForm.post(route('service-jobs.store'), options);
        }
    };

    const deleteJob = (job: ServiceJob) => {
        if (!window.confirm(`Delete the booking for ${job.vehicle_plate}?`)) return;
        jobForm.delete(route('service-jobs.destroy', job.id), { preserveScroll: true });
    };

    const saveCustomer = (event: FormEvent) => {
        event.preventDefault();
        customerForm.post(route('customers.store'), {
            preserveScroll: true,
            onSuccess: () => {
                customerForm.reset();
                setCustomerFormOpen(false);
            },
        });
    };

    const saveStaff = (event: FormEvent) => {
        event.preventDefault();
        staffForm.post(route('washer-staff.store'), {
            preserveScroll: true,
            onSuccess: () => {
                staffForm.reset();
                setStaffFormOpen(false);
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl bg-blue-50/40 p-6 dark:bg-slate-950">
                <div className="grid auto-rows-min gap-4 md:grid-cols-4">
                    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Wash Packages</p>
                        <p className="mt-3 text-3xl font-bold text-slate-800 dark:text-slate-100">{summary.packageCount}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Service Jobs</p>
                        <p className="mt-3 text-3xl font-bold text-slate-800 dark:text-slate-100">{summary.serviceJobCount}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Pending Jobs</p>
                        <p className="mt-3 text-3xl font-bold text-slate-800 dark:text-slate-100">{summary.pendingJobCount}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Revenue</p>
                        <p className="mt-3 text-3xl font-bold text-slate-800 dark:text-slate-100">${Number(summary.totalRevenue).toFixed(2)}</p>
                    </div>
                </div>

                <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Wash Packages</h2>
                            <p className="text-sm text-slate-500">Create, edit, or remove packages.</p>
                        </div>
                        <button
                            type="button"
                            onClick={startNewPackage}
                            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            Add package
                        </button>
                    </div>

                    {packageFormOpen && (
                        <form onSubmit={savePackage} className="mb-6 grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-3 dark:bg-slate-800">
                            <label className="text-sm">
                                Name
                                <input
                                    required
                                    value={packageForm.data.name}
                                    onChange={(event) => packageForm.setData('name', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={packageForm.errors.name} />
                            </label>
                            <label className="text-sm">
                                Price
                                <input
                                    required
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={packageForm.data.price}
                                    onChange={(event) => packageForm.setData('price', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={packageForm.errors.price} />
                            </label>
                            <label className="text-sm">
                                Description
                                <input
                                    value={packageForm.data.description}
                                    onChange={(event) => packageForm.setData('description', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={packageForm.errors.description} />
                            </label>
                            <div className="flex gap-2 md:col-span-3">
                                <button
                                    disabled={packageForm.processing}
                                    className="rounded bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                                >
                                    {editingPackage ? 'Save changes' : 'Create package'}
                                </button>
                                <button type="button" onClick={() => setPackageFormOpen(false)} className="rounded border px-4 py-2 text-sm">
                                    Cancel
                                </button>
                            </div>
                            <FieldError message={packageForm.errors.delete} />
                        </form>
                    )}

                    {packageForm.errors.delete && !packageFormOpen && <FieldError message={packageForm.errors.delete} />}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b text-slate-500">
                                    <th className="p-2">Name</th>
                                    <th className="p-2">Price</th>
                                    <th className="p-2">Description</th>
                                    <th className="p-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {washPackages.data.map((pkg) => (
                                    <tr key={pkg.id} className="border-b last:border-0">
                                        <td className="p-2 font-medium">{pkg.name}</td>
                                        <td className="p-2">${Number(pkg.price).toFixed(2)}</td>
                                        <td className="p-2">{pkg.description ?? '—'}</td>
                                        <td className="flex gap-2 p-2">
                                            <button type="button" onClick={() => editPackage(pkg)} className="text-blue-600 hover:underline">
                                                Edit
                                            </button>
                                            <button type="button" onClick={() => deletePackage(pkg)} className="text-red-600 hover:underline">
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {washPackages.data.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="p-4 text-center text-slate-500">
                                            No packages yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={washPackages.links} />
                </section>

                <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-blue-900/30 dark:bg-slate-900">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Service Jobs</h2>
                            <p className="text-sm text-slate-500">Schedule and manage customer bookings.</p>
                        </div>
                        <button
                            type="button"
                            onClick={startNewJob}
                            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            Add service job
                        </button>
                    </div>

                    <div className="mb-4">
                        <button
                            type="button"
                            onClick={() => setCustomerFormOpen((isOpen) => !isOpen)}
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            {customerFormOpen ? 'Cancel adding customer' : '+ Add customer'}
                        </button>
                        {customerFormOpen && (
                            <form onSubmit={saveCustomer} className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-3 dark:bg-slate-800">
                                <label className="text-sm">
                                    Customer name
                                    <input
                                        required
                                        value={customerForm.data.name}
                                        onChange={(event) => customerForm.setData('name', event.target.value)}
                                        className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                    />
                                    <FieldError message={customerForm.errors.name} />
                                </label>
                                <label className="text-sm">
                                    Phone (optional)
                                    <input
                                        value={customerForm.data.phone}
                                        onChange={(event) => customerForm.setData('phone', event.target.value)}
                                        className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                    />
                                    <FieldError message={customerForm.errors.phone} />
                                </label>
                                <label className="text-sm">
                                    Email (optional)
                                    <input
                                        type="email"
                                        value={customerForm.data.email}
                                        onChange={(event) => customerForm.setData('email', event.target.value)}
                                        className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                    />
                                    <FieldError message={customerForm.errors.email} />
                                </label>
                                <div className="md:col-span-3">
                                    <button
                                        disabled={customerForm.processing}
                                        className="rounded bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                                    >
                                        Save customer
                                    </button>
                                </div>
                            </form>
                        )}
                        {customers.length === 0 && !customerFormOpen && (
                            <p className="mt-2 text-sm text-amber-700">No customers are saved yet. Add a customer to use the booking form.</p>
                        )}
                    </div>

                    <div className="mb-4">
                        <button
                            type="button"
                            onClick={() => setStaffFormOpen((isOpen) => !isOpen)}
                            className="text-sm font-medium text-blue-600 hover:underline"
                        >
                            {staffFormOpen ? 'Cancel adding staff' : '+ Add washer staff'}
                        </button>
                        {staffFormOpen && (
                            <form onSubmit={saveStaff} className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-3 dark:bg-slate-800">
                                <label className="text-sm">
                                    Washer staff name
                                    <input
                                        required
                                        value={staffForm.data.name}
                                        onChange={(event) => staffForm.setData('name', event.target.value)}
                                        className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                    />
                                    <FieldError message={staffForm.errors.name} />
                                </label>
                                <label className="text-sm">
                                    Status
                                    <select
                                        value={staffForm.data.status}
                                        onChange={(event) => staffForm.setData('status', event.target.value)}
                                        className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                    >
                                        <option value="available">Available</option>
                                        <option value="busy">Busy</option>
                                        <option value="off_duty">Off duty</option>
                                    </select>
                                    <FieldError message={staffForm.errors.status} />
                                </label>
                                <div className="flex items-end">
                                    <button
                                        disabled={staffForm.processing}
                                        className="rounded bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                                    >
                                        Save staff
                                    </button>
                                </div>
                            </form>
                        )}
                        {washerStaff.filter((staff) => staff.status !== 'off_duty').length === 0 && !staffFormOpen && (
                            <p className="mt-2 text-sm text-amber-700">
                                No assignable staff are saved yet. Add available staff to use the booking form.
                            </p>
                        )}
                    </div>

                    {jobFormOpen && (
                        <form onSubmit={saveJob} className="mb-6 grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-3 dark:bg-slate-800">
                            <label className="text-sm">
                                Customer
                                <select
                                    required
                                    value={jobForm.data.customer_id}
                                    onChange={(event) => jobForm.setData('customer_id', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                >
                                    <option value="">Select customer</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name}
                                        </option>
                                    ))}
                                </select>
                                <FieldError message={jobForm.errors.customer_id} />
                            </label>
                            <label className="text-sm">
                                Wash package
                                <select
                                    required
                                    value={jobForm.data.wash_package_id}
                                    onChange={(event) => jobForm.setData('wash_package_id', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                >
                                    <option value="">Select package</option>
                                    {packageOptions.map((pkg) => (
                                        <option key={pkg.id} value={pkg.id}>
                                            {pkg.name} (${Number(pkg.price).toFixed(2)})
                                        </option>
                                    ))}
                                </select>
                                <FieldError message={jobForm.errors.wash_package_id} />
                            </label>
                            <label className="text-sm">
                                Washer staff
                                <select
                                    required
                                    value={jobForm.data.washer_staff_id}
                                    onChange={(event) => jobForm.setData('washer_staff_id', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                >
                                    <option value="">Select staff</option>
                                    {washerStaff
                                        .filter((staff) => staff.status !== 'off_duty')
                                        .map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name}
                                            </option>
                                        ))}
                                </select>
                                <FieldError message={jobForm.errors.washer_staff_id} />
                            </label>
                            <label className="text-sm">
                                Vehicle plate
                                <input
                                    required
                                    value={jobForm.data.vehicle_plate}
                                    onChange={(event) => jobForm.setData('vehicle_plate', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={jobForm.errors.vehicle_plate} />
                            </label>
                            <label className="text-sm">
                                Vehicle type
                                <input
                                    required
                                    value={jobForm.data.vehicle_type}
                                    onChange={(event) => jobForm.setData('vehicle_type', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={jobForm.errors.vehicle_type} />
                            </label>
                            <label className="text-sm">
                                Booking time
                                <input
                                    required
                                    type="datetime-local"
                                    value={jobForm.data.booking_time}
                                    onChange={(event) => jobForm.setData('booking_time', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={jobForm.errors.booking_time} />
                            </label>
                            <label className="text-sm">
                                Add-on service
                                <input
                                    value={jobForm.data.add_on_service}
                                    onChange={(event) => jobForm.setData('add_on_service', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={jobForm.errors.add_on_service} />
                            </label>
                            <label className="text-sm">
                                Add-on cost
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={jobForm.data.add_on_cost}
                                    onChange={(event) => jobForm.setData('add_on_cost', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                />
                                <FieldError message={jobForm.errors.add_on_cost} />
                            </label>
                            <label className="text-sm">
                                Status
                                <select
                                    value={jobForm.data.service_status}
                                    onChange={(event) => jobForm.setData('service_status', event.target.value)}
                                    className="mt-1 w-full rounded border p-2 dark:bg-slate-900"
                                >
                                    <option value="pending">Pending</option>
                                    <option value="in_progress">In progress</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                                <FieldError message={jobForm.errors.service_status} />
                            </label>
                            <div className="flex gap-2 md:col-span-3">
                                <button
                                    disabled={jobForm.processing}
                                    className="rounded bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                                >
                                    {editingJob ? 'Save changes' : 'Create booking'}
                                </button>
                                <button type="button" onClick={() => setJobFormOpen(false)} className="rounded border px-4 py-2 text-sm">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b text-slate-500">
                                    <th className="p-2">Vehicle</th>
                                    <th className="p-2">Customer</th>
                                    <th className="p-2">Package</th>
                                    <th className="p-2">Washer</th>
                                    <th className="p-2">Booking time</th>
                                    <th className="p-2">Total</th>
                                    <th className="p-2">Status</th>
                                    <th className="p-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {serviceJobs.data.map((job) => (
                                    <tr key={job.id} className="border-b last:border-0">
                                        <td className="p-2 font-medium">
                                            {job.vehicle_plate}
                                            <br />
                                            <span className="font-normal text-slate-500">{job.vehicle_type}</span>
                                        </td>
                                        <td className="p-2">{job.customer?.name ?? '—'}</td>
                                        <td className="p-2">{job.wash_package?.name ?? '—'}</td>
                                        <td className="p-2">{job.washer_staff?.name ?? 'Unassigned'}</td>
                                        <td className="p-2">{new Date(job.booking_time).toLocaleString()}</td>
                                        <td className="p-2">${Number(job.grand_total).toFixed(2)}</td>
                                        <td className="p-2 capitalize">{job.service_status.replace('_', ' ')}</td>
                                        <td className="flex gap-2 p-2">
                                            <button type="button" onClick={() => editJob(job)} className="text-blue-600 hover:underline">
                                                Edit
                                            </button>
                                            <button type="button" onClick={() => deleteJob(job)} className="text-red-600 hover:underline">
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {serviceJobs.data.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="p-4 text-center text-slate-500">
                                            No service jobs yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={serviceJobs.links} />
                    {jobForm.errors.booking_time && !jobFormOpen && <FieldError message={jobForm.errors.booking_time} />}
                </section>

                <div className="flex justify-end gap-4 text-sm">
                    <Link href="/wash-packages" className="text-blue-600 hover:underline">
                        Package list
                    </Link>
                    <Link href="/service-jobs" className="text-blue-600 hover:underline">
                        Service job list
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
