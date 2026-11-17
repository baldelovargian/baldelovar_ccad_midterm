import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface Registration {
    id: number;
    name: string;
    email: string;
    role: 'customer' | 'staff';
    approval_status: 'pending' | 'rejected';
    created_at: string;
}

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    registrations: { data: Registration[]; links: PageLink[] };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Registrations', href: '/admin/registrations' },
];

export default function RegistrationsIndex({ registrations }: Props) {
    const [notice, setNotice] = useState('');

    const approve = (registration: Registration) => {
        router.patch(
            route('admin.registrations.approve', registration.id),
            {},
            { preserveScroll: true, onSuccess: () => setNotice(`${registration.name}'s account was approved.`) },
        );
    };

    const reject = (registration: Registration) => {
        if (!window.confirm(`Reject ${registration.name}'s registration?`)) {
            return;
        }

        router.patch(
            route('admin.registrations.reject', registration.id),
            {},
            { preserveScroll: true, onSuccess: () => setNotice(`${registration.name}'s account was rejected.`) },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Registrations" />
            <main className="min-h-full space-y-6 bg-slate-50/70 p-5 sm:p-8 dark:bg-slate-950">
                <header>
                    <h1 className="text-2xl font-bold">Registration approvals</h1>
                    <p className="text-sm text-slate-500">Approve new accounts before they can log in. Rejected registrations are kept for review.</p>
                </header>

                {notice && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 shadow-sm">
                        {notice}
                    </p>
                )}

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b text-slate-500">
                                <th className="p-3">Name</th>
                                <th className="p-3">Email</th>
                                <th className="p-3">Account type</th>
                                <th className="p-3">Submitted</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {registrations.data.map((registration) => (
                                <tr key={registration.id} className="border-b last:border-0">
                                    <td className="p-3 font-medium">{registration.name}</td>
                                    <td className="p-3">{registration.email}</td>
                                    <td className="p-3 capitalize">{registration.role}</td>
                                    <td className="p-3">{new Date(registration.created_at).toLocaleDateString()}</td>
                                    <td className="p-3 capitalize">{registration.approval_status}</td>
                                    <td className="flex flex-wrap gap-3 p-3">
                                        <button type="button" onClick={() => approve(registration)} className="text-green-700 hover:underline">
                                            Approve
                                        </button>
                                        {registration.approval_status === 'pending' && (
                                            <button type="button" onClick={() => reject(registration)} className="text-red-600 hover:underline">
                                                Reject
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {registrations.data.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-5 text-center text-slate-500">
                                        No registrations are waiting for review.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <nav className="flex flex-wrap gap-2" aria-label="Registration pages">
                    {registrations.links.map((link, index) => (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url ?? '#'}
                            className={`border-input rounded-lg border px-3 py-1.5 text-sm transition ${link.active ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-sm' : 'hover:bg-muted bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-100'} ${link.url ? '' : 'pointer-events-none border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}`}
                        >
                            {link.label.replace('&laquo;', '«').replace('&raquo;', '»')}
                        </Link>
                    ))}
                </nav>
            </main>
        </AppLayout>
    );
}
