import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';

interface WashPackage {
    id: number;
    name: string;
    category: 'car' | 'motorcycle';
    price: string | number;
    description: string | null;
}

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    washPackages: { data: WashPackage[]; links: PageLink[] };
    filters: { search: string };
    openForm: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Wash Packages', href: '/wash-packages' },
];

function ErrorText({ message }: { message?: string }) {
    return message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null;
}

export default function WashPackageIndex({ washPackages, filters, openForm }: Props) {
    const [editing, setEditing] = useState<WashPackage | null>(null);
    const [formOpen, setFormOpen] = useState(openForm);
    const form = useForm({ name: '', category: 'car', price: '', description: '', delete: '' });

    const startCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setFormOpen(true);
    };

    const startEdit = (pkg: WashPackage) => {
        setEditing(pkg);
        form.setData({ name: pkg.name, category: pkg.category, price: String(pkg.price), description: pkg.description ?? '', delete: '' });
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
        if (editing) form.put(route('wash-packages.update', editing.id), options);
        else form.post(route('wash-packages.store'), options);
    };

    const remove = (pkg: WashPackage) => {
        if (window.confirm(`Delete wash package "${pkg.name}"?`)) {
            form.delete(route('wash-packages.destroy', pkg.id), { preserveScroll: true });
        }
    };

    const search = (event: ChangeEvent<HTMLInputElement>) => {
        router.get('/wash-packages', { search: event.target.value }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Wash Packages" />
            <main className="min-h-full space-y-6 bg-slate-50/70 p-5 sm:p-8 dark:bg-slate-950">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Wash Packages</h1>
                        <p className="text-sm text-slate-500">Manage package names, prices, and descriptions.</p>
                    </div>
                    <button
                        type="button"
                        onClick={startCreate}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        Add package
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
                            Vehicle category
                            <select
                                required
                                value={form.data.category}
                                onChange={(event) => form.setData('category', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            >
                                <option value="car">Car</option>
                                <option value="motorcycle">Motorcycle</option>
                            </select>
                            <ErrorText message={form.errors.category} />
                        </label>
                        <label className="text-sm">
                            Price
                            <input
                                required
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.price}
                                onChange={(event) => form.setData('price', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.price} />
                        </label>
                        <label className="text-sm">
                            Description
                            <textarea
                                value={form.data.description}
                                onChange={(event) => form.setData('description', event.target.value)}
                                className="mt-1 w-full rounded border p-2 dark:bg-slate-950"
                            />
                            <ErrorText message={form.errors.description} />
                        </label>
                        <div className="flex gap-2 md:col-span-3">
                            <button
                                disabled={form.processing}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-50"
                            >
                                {editing ? 'Save changes' : 'Create package'}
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
                    placeholder="Search packages..."
                    className="border-input focus:border-primary focus:ring-primary/10 w-full max-w-sm rounded-xl border bg-white p-3 text-sm shadow-sm transition outline-none focus:ring-4"
                />
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b text-slate-500">
                                <th className="p-3">Name</th>
                                <th className="p-3">Vehicle category</th>
                                <th className="p-3">Price</th>
                                <th className="p-3">Description</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {washPackages.data.map((pkg) => (
                                <tr key={pkg.id} className="border-b last:border-0">
                                    <td className="p-3 font-medium">{pkg.name}</td>
                                    <td className="p-3 capitalize">{pkg.category}</td>
                                    <td className="p-3">${Number(pkg.price).toFixed(2)}</td>
                                    <td className="p-3">{pkg.description ?? '—'}</td>
                                    <td className="flex gap-3 p-3">
                                        <button type="button" onClick={() => startEdit(pkg)} className="text-primary font-medium hover:underline">
                                            Edit
                                        </button>
                                        <button type="button" onClick={() => remove(pkg)} className="text-red-600 hover:underline">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {washPackages.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-5 text-center text-slate-500">
                                        No wash packages found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <nav className="flex flex-wrap gap-2" aria-label="Wash package pages">
                    {washPackages.links.map((link, index) => (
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
