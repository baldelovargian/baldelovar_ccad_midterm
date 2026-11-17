import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';

interface WasherStaff {
    id: number;
    name: string;
    phone: string | null;
    description: string | null;
    status: 'available' | 'busy' | 'off_duty';
    user: Account | null;
}

interface Account {
    id: number;
    name: string;
    email: string;
}

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    washerStaff: { data: WasherStaff[]; links: PageLink[] };
    accounts: Account[];
    filters: { search: string };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Washer Staff', href: '/washer-staff' },
];

function ErrorText({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

export default function WasherStaffIndex({ washerStaff, accounts, filters }: Props) {
    const [editing, setEditing] = useState<WasherStaff | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const form = useForm({ name: '', phone: '', description: '', status: 'available', user_id: '', delete: '' });

    const startCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setFormOpen(true);
    };

    const startEdit = (staff: WasherStaff) => {
        setEditing(staff);
        form.setData({
            name: staff.name,
            phone: staff.phone ?? '',
            description: staff.description ?? '',
            status: staff.status,
            user_id: staff.user ? String(staff.user.id) : '',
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
        if (editing) form.put(route('washer-staff.update', editing.id), options);
        else form.post(route('washer-staff.store'), options);
    };

    const remove = (staff: WasherStaff) => {
        if (window.confirm(`Delete washer staff "${staff.name}"? Existing jobs will become unassigned.`)) {
            form.delete(route('washer-staff.destroy', staff.id), { preserveScroll: true });
        }
    };

    const search = (event: ChangeEvent<HTMLInputElement>) => {
        router.get('/washer-staff', { search: event.target.value }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Washer Staff" />
            <main className="min-h-full space-y-6 bg-slate-50/70 p-5 sm:p-8 dark:bg-slate-950">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Washer Staff</h1>
                        <p className="text-sm text-slate-500">Manage staff names and availability.</p>
                    </div>
                    <button
                        type="button"
                        onClick={startCreate}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        Add washer staff
                    </button>
                </header>

                {formOpen && (
                    <form
                        onSubmit={submit}
                        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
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
                            Phone number
                            <input
                                required
                                type="tel"
                                inputMode="numeric"
                                pattern="[0-9]{11}"
                                maxLength={11}
                                value={form.data.phone}
                                onChange={(event) => form.setData('phone', event.target.value.replace(/\D/g, '').slice(0, 11))}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <span className="text-xs text-slate-500">Enter exactly 11 digits.</span>
                            <ErrorText message={form.errors.phone} />
                        </label>
                        <label className="text-sm">
                            Status
                            <select
                                value={form.data.status}
                                onChange={(event) => form.setData('status', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="available">Available</option>
                                <option value="busy">Busy</option>
                                <option value="off_duty">Off duty</option>
                            </select>
                            <ErrorText message={form.errors.status} />
                        </label>
                        <label className="text-sm md:col-span-2">
                            Customer-visible description
                            <textarea
                                maxLength={1000}
                                value={form.data.description}
                                onChange={(event) => form.setData('description', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.description} />
                        </label>
                        <label className="text-sm md:col-span-2">
                            Portal login
                            <select
                                value={form.data.user_id}
                                onChange={(event) => form.setData('user_id', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="">No staff portal account</option>
                                {editing?.user && !accounts.some((account) => account.id === editing.user?.id) && (
                                    <option value={editing.user.id}>
                                        {editing.user.name} ({editing.user.email})
                                    </option>
                                )}
                                {accounts.map((account) => (
                                    <option key={account.id} value={account.id}>
                                        {account.name} ({account.email})
                                    </option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-slate-500">Select an existing customer account. It will become a staff login.</p>
                            <ErrorText message={form.errors.user_id} />
                        </label>
                        <div className="flex gap-2 md:col-span-2">
                            <button
                                disabled={form.processing}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50"
                            >
                                {editing ? 'Save changes' : 'Create staff'}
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
                    placeholder="Search staff..."
                    className="border-input focus:border-primary focus:ring-primary/10 w-full max-w-sm rounded-xl border bg-white p-3 text-sm shadow-sm transition outline-none focus:ring-4"
                />
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b text-slate-500">
                                <th className="p-3">Name</th>
                                <th className="p-3">Phone</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Portal account</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {washerStaff.data.map((staff) => (
                                <tr key={staff.id} className="border-b last:border-0">
                                    <td className="p-3 font-medium">{staff.name}</td>
                                    <td className="p-3">{staff.phone ?? '—'}</td>
                                    <td className="p-3 capitalize">{staff.status.replace('_', ' ')}</td>
                                    <td className="p-3">{staff.user ? `${staff.user.name} (${staff.user.email})` : 'Not linked'}</td>
                                    <td className="flex gap-3 p-3">
                                        <button type="button" onClick={() => startEdit(staff)} className="text-primary font-medium hover:underline">
                                            {staff.user ? 'Edit' : 'Link account'}
                                        </button>
                                        <button type="button" onClick={() => remove(staff)} className="text-red-600 hover:underline">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {washerStaff.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-5 text-center text-slate-500">
                                        No washer staff found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <nav className="flex flex-wrap gap-2" aria-label="Washer staff pages">
                    {washerStaff.links.map((link, index) => (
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
