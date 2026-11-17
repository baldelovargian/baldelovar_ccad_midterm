import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CalendarCheck, CarFront, Droplets, MapPin, Sparkles, Waves } from 'lucide-react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const currentUser = auth?.user ?? null;
    const portalHref = currentUser
        ? currentUser.role === 'admin'
            ? route('dashboard')
            : currentUser.role === 'staff'
              ? route('staff-portal.index')
              : route('customer-portal.index')
        : route('register');

    return (
        <>
            <Head title="FreshLane | Car wash, made easy">
                <meta
                    name="description"
                    content="Book your next car wash with FreshLane. Choose a package, pick a time, and let our team handle the shine."
                />
            </Head>
            <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute -top-56 left-1/4 size-[38rem] rounded-full bg-cyan-400/10 blur-3xl" />
                    <div className="absolute top-72 -right-52 size-[34rem] rounded-full bg-blue-500/10 blur-3xl" />
                </div>
                <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
                    <header className="flex items-center justify-between border-b border-white/10 py-5">
                        <Link href={route('home')} className="inline-flex items-center gap-3">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950 shadow-lg shadow-cyan-950/30">
                                <Droplets className="size-6" />
                            </span>
                            <span>
                                <span className="block text-lg font-bold tracking-tight">FreshLane</span>
                                <span className="block text-[10px] font-semibold tracking-[0.2em] text-slate-400">AUTO CARE, MADE EASY</span>
                            </span>
                        </Link>
                        <nav className="flex items-center gap-3">
                            {currentUser ? (
                                <Link
                                    href={portalHref}
                                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100"
                                >
                                    Open your portal <ArrowRight className="size-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:text-white"
                                    >
                                        Log in
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-950/20 transition hover:bg-cyan-200"
                                    >
                                        Get started <ArrowRight className="size-4" />
                                    </Link>
                                </>
                            )}
                        </nav>
                    </header>

                    <section className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-28">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-cyan-200">
                                <Sparkles className="size-4" /> YOUR CAR, FRESH AGAIN
                            </div>
                            <h1 className="mt-7 max-w-2xl text-5xl leading-[1.08] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                                A cleaner car starts with an <span className="text-cyan-300">easier booking.</span>
                            </h1>
                            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                                Pick a wash package, choose a time, and leave the rest to our team. Your next fresh start is only a few clicks away.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link
                                    href={portalHref}
                                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-5 py-3.5 text-sm font-semibold text-slate-950 shadow-xl shadow-cyan-950/25 transition hover:-translate-y-0.5 hover:bg-cyan-200"
                                >
                                    {currentUser ? 'Book a wash' : 'Create your account'}
                                    <ArrowRight className="size-4" />
                                </Link>
                                <a
                                    href="#how-it-works"
                                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08]"
                                >
                                    See how it works
                                </a>
                            </div>
                            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400">
                                <span className="inline-flex items-center gap-2">
                                    <CalendarCheck className="size-4 text-cyan-300" /> Easy online scheduling
                                </span>
                                <span className="inline-flex items-center gap-2">
                                    <MapPin className="size-4 text-cyan-300" /> Convenient pickup details
                                </span>
                            </div>
                        </div>

                        <div className="relative mx-auto w-full max-w-lg">
                            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-cyan-300/20 via-blue-500/10 to-transparent blur-2xl" />
                            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-slate-800 to-slate-900 p-6 shadow-2xl shadow-black/30 sm:p-8">
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                                        <span className="size-1.5 rounded-full bg-cyan-300" /> FRESH LANE SERVICE
                                    </span>
                                    <Waves className="size-5 text-cyan-300" />
                                </div>
                                <div className="relative mt-8 flex aspect-[1.2] items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-950 via-slate-800 to-blue-950">
                                    <div className="absolute size-64 rounded-full border border-cyan-100/10" />
                                    <div className="absolute size-48 rounded-full border border-cyan-100/10" />
                                    <div className="absolute size-32 rounded-full bg-cyan-300/10 blur-2xl" />
                                    <CarFront
                                        className="relative size-36 text-cyan-100 drop-shadow-[0_0_30px_rgba(103,232,249,0.28)] sm:size-44"
                                        strokeWidth={1.1}
                                    />
                                    <span className="absolute right-4 bottom-4 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur">
                                        Ready when you are
                                    </span>
                                </div>
                                <div className="mt-6 flex items-end justify-between gap-4">
                                    <div>
                                        <p className="text-sm text-slate-400">Your next appointment</p>
                                        <p className="mt-1 text-lg font-semibold">One simple booking away</p>
                                    </div>
                                    <span className="flex size-11 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950">
                                        <ArrowRight className="size-5" />
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section id="how-it-works" className="border-t border-white/10 py-12 sm:py-16">
                        <div className="mb-8 max-w-xl">
                            <p className="text-sm font-semibold tracking-wider text-cyan-300">A SMOOTHER ROUTINE</p>
                            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Car care that fits your day.</h2>
                        </div>
                        <div className="grid gap-4 pb-14 md:grid-cols-3">
                            {[
                                { step: '01', title: 'Choose your wash', text: 'Find the right package for your car or motorcycle.', icon: Droplets },
                                { step: '02', title: 'Pick a time', text: 'Schedule an appointment that works for you.', icon: CalendarCheck },
                                {
                                    step: '03',
                                    title: 'Enjoy the shine',
                                    text: 'Track your booking while our team handles the details.',
                                    icon: CarFront,
                                },
                            ].map(({ step, title, text, icon: Icon }) => (
                                <article
                                    key={step}
                                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-1 hover:border-cyan-200/30 hover:bg-white/[0.06] sm:p-6"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold tracking-widest text-cyan-300">{step}</span>
                                        <span className="flex size-10 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
                                            <Icon className="size-5" />
                                        </span>
                                    </div>
                                    <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
                                </article>
                            ))}
                        </div>
                    </section>

                    <footer className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                        <span>FreshLane · Auto care, made easy.</span>
                        <span>Book better. Drive brighter.</span>
                    </footer>
                </div>
            </main>
        </>
    );
}
