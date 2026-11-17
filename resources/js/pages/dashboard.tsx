import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, BriefcaseBusiness, CarFront, CircleDollarSign, Package, UserRound, Users } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

interface DashboardProps {
    summary: {
        packageCount: number;
        serviceJobCount: number;
        pendingJobCount: number;
        unassignedJobCount: number;
        totalRevenue: string | number;
    };
}

export default function Dashboard({ summary }: DashboardProps) {
    const stats = [
        { label: 'Wash packages', value: summary.packageCount, icon: Package, tone: 'sky' },
        { label: 'Service jobs', value: summary.serviceJobCount, icon: CarFront, tone: 'violet' },
        { label: 'Pending jobs', value: summary.pendingJobCount, icon: BriefcaseBusiness, tone: 'amber' },
        { label: 'Awaiting assignment', value: summary.unassignedJobCount, icon: Users, tone: 'sky' },
        {
            label: 'Total revenue',
            value: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(summary.totalRevenue)),
            icon: CircleDollarSign,
            tone: 'emerald',
        },
    ];

    const sections = [
        { title: 'Wash packages', description: 'Update services and pricing.', href: '/wash-packages', icon: Package },
        {
            title: 'Service jobs',
            description: `${summary.unassignedJobCount} booking${summary.unassignedJobCount === 1 ? '' : 's'} awaiting washer assignment.`,
            href: '/service-jobs',
            icon: CarFront,
        },
        { title: 'Customers', description: 'Keep customer records up to date.', href: '/customers', icon: Users },
        { title: 'Washer staff', description: 'Manage your team and staff details.', href: '/washer-staff', icon: UserRound },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <main className="bg-background motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 min-h-full flex-1 p-5 motion-safe:duration-500 sm:p-8">
                <div className="mx-auto flex max-w-7xl flex-col gap-8">
                    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-primary text-sm font-semibold tracking-wide">BUSINESS OVERVIEW</p>
                            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Dashboard</h1>
                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">A quick look at your car wash operations.</p>
                        </div>
                        <Link
                            href="/service-jobs/create"
                            className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-primary inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg px-4 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:self-auto"
                        >
                            New service job
                            <ArrowRight className="size-4" />
                        </Link>
                    </section>

                    <section aria-label="Business statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                        {stats.map(({ label, value, icon: Icon, tone }) => (
                            <article key={label} className="border-border bg-card rounded-2xl border p-5 shadow-sm shadow-slate-900/[0.05]">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
                                        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{value}</p>
                                    </div>
                                    <span
                                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                                            tone === 'sky'
                                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300'
                                                : tone === 'violet'
                                                  ? 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300'
                                                  : tone === 'amber'
                                                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300'
                                                    : tone === 'emerald'
                                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'
                                                      : 'bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300'
                                        }`}
                                    >
                                        <Icon className="size-5" />
                                    </span>
                                </div>
                            </article>
                        ))}
                    </section>

                    <section>
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-slate-950 dark:text-white">Quick access</h2>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Go directly to the areas you use to run your business.</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {sections.map(({ title, description, href, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className="group border-border bg-card hover:border-primary/40 focus-visible:outline-primary rounded-2xl border p-5 shadow-sm shadow-slate-900/[0.05] transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition group-hover:bg-sky-50 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-sky-400/10 dark:group-hover:text-sky-300">
                                            <Icon className="size-5" />
                                        </span>
                                        <ArrowRight className="size-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-sky-700 dark:group-hover:text-sky-300" />
                                    </div>
                                    <h3 className="mt-5 font-semibold text-slate-950 dark:text-white">{title}</h3>
                                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
                                </Link>
                            ))}
                        </div>
                    </section>
                </div>
            </main>
        </AppLayout>
    );
}
