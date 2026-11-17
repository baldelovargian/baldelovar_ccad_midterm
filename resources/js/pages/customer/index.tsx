import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';

interface Customer {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
}

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    customers: { data: Customer[]; links: PageLink[] };
    filters: { search: string };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Customers', href: '/customers' },
];

function ErrorText({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

export default function CustomerIndex({ customers, filters }: Props) {
    const [editing, setEditing] = useState<Customer | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const form = useForm({ name: '', phone: '', email: '', delete: '' });

    const startCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setFormOpen(true);
    };

    const startEdit = (customer: Customer) => {
        setEditing(customer);
        form.setData({
            name: customer.name,
            phone: customer.phone ?? '',
            email: customer.email ?? '',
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
        if (editing) form.put(route('customers.update', editing.id), options);
        else form.post(route('customers.store'), options);
    };

    const remove = (customer: Customer) => {
        if (window.confirm(`Delete customer "${customer.name}"?`)) {
            form.delete(route('customers.destroy', customer.id), { preserveScroll: true });
        }
    };

    const search = (event: ChangeEvent<HTMLInputElement>) => {
        router.get('/customers', { search: event.target.value }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Customers" />
            <main className="min-h-full space-y-6 bg-slate-50/70 p-5 sm:p-8 dark:bg-slate-950">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Customers</h1>
                        <p className="text-sm text-slate-500">Manage customer records used for bookings.</p>
                    </div>
                    <button
                        type="button"
                        onClick={startCreate}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        Add customer
                    </button>
                </header>

                {formOpen && (
                    <form
                        onSubmit={submit}
                        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <label className="text-sm">
                            Name
                            <input
                                required
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.name} />
                        </label>
                        <label className="text-sm">
                            Phone
                            <input
                                type="tel"
                                inputMode="numeric"
                                pattern="[0-9]{11}"
                                maxLength={11}
                                required
                                value={form.data.phone}
                                onChange={(event) => form.setData('phone', event.target.value.replace(/\D/g, '').slice(0, 11))}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <span className="text-xs text-slate-500">Enter exactly 11 digits.</span>
                            <ErrorText message={form.errors.phone} />
                        </label>
                        <label className="text-sm">
                            Email
                            <input
                                type="email"
                                value={form.data.email}
                                onChange={(event) => form.setData('email', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.email} />
                        </label>
                        <div className="flex gap-2 md:col-span-3">
                            <button
                                disabled={form.processing}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50"
                            >
                                {editing ? 'Save changes' : 'Create customer'}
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
                <ErrorText message={form.errors.delete} />

                <input
                    type="search"
                    defaultValue={filters.search}
                    onChange={search}
                    placeholder="Search customers..."
                    className="border-input focus:border-primary focus:ring-primary/10 w-full max-w-sm rounded-xl border bg-white p-3 text-sm shadow-sm transition outline-none focus:ring-4"
                />
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b text-slate-500">
                                <th className="p-3">Name</th>
                                <th className="p-3">Phone</th>
                                <th className="p-3">Email</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.data.map((customer) => (
                                <tr key={customer.id} className="border-b last:border-0">
                                    <td className="p-3 font-medium">{customer.name}</td>
                                    <td className="p-3">{customer.phone ?? '—'}</td>
                                    <td className="p-3">{customer.email ?? '—'}</td>
                                    <td className="flex gap-3 p-3">
                                        <button
                                            type="button"
                                            onClick={() => startEdit(customer)}
                                            className="text-primary font-medium hover:underline"
                                        >
                                            Edit
                                        </button>
                                        <button type="button" onClick={() => remove(customer)} className="text-red-600 hover:underline">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {customers.data.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-5 text-center text-slate-500">
                                        No customers found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <nav className="flex flex-wrap gap-2" aria-label="Customer pages">
                    {customers.links.map((link, index) => (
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
