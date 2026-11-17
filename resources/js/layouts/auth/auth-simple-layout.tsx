import { Link } from '@inertiajs/react';
import { ArrowUpRight, Check, Droplets, Sparkles } from 'lucide-react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-slate-950 p-4 sm:p-8">
            <div className="pointer-events-none absolute -top-40 -left-32 size-[32rem] rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="pointer-events-none absolute -right-36 -bottom-48 size-[34rem] rounded-full bg-blue-500/10 blur-3xl" />
            <div className="relative w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl shadow-black/30 md:grid md:min-h-[640px] md:grid-cols-[0.9fr_1.1fr]">
                <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 p-10 text-white md:flex lg:p-12">
                    <div className="absolute -right-24 -bottom-16 size-80 rounded-full border-[48px] border-cyan-300/10" />
                    <div className="absolute right-8 bottom-12 size-48 rounded-full border border-white/10" />
                    <Link href={route('home')} className="relative z-10 inline-flex items-center gap-3">
                        <span className="flex size-11 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950 shadow-lg shadow-cyan-950/30">
                            <Droplets className="size-6" />
                        </span>
                        <span>
                            <span className="block text-lg font-bold tracking-tight">FreshLane</span>
                            <span className="block text-xs text-slate-300">AUTO CARE, MADE EASY</span>
                        </span>
                    </Link>
                    <div className="relative z-10 max-w-md">
                        <p className="flex items-center gap-2 text-sm font-semibold tracking-wider text-cyan-300">
                            <Sparkles className="size-4" /> YOUR NEXT WASH, WITHOUT THE HASSLE
                        </p>
                        <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-tight lg:text-5xl">
                            More shine.
                            <br />
                            Less waiting.
                        </h2>
                        <p className="mt-5 max-w-sm leading-7 text-slate-300">
                            Book a wash, follow your appointment, and let our team take care of the details.
                        </p>
                        <div className="mt-8 flex items-center gap-2 text-sm font-medium text-cyan-200">
                            Simple booking <ArrowUpRight className="size-4" />
                        </div>
                    </div>
                    <p className="relative z-10 text-xs text-slate-400">A brighter way to care for your ride.</p>
                </aside>

                <main className="auth-form-panel flex items-center px-6 py-10 text-slate-950 sm:px-10 md:px-12">
                    <div className="mx-auto w-full max-w-md">
                        <Link href={route('home')} className="mb-8 inline-flex items-center gap-3 md:hidden">
                            <span className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-xl">
                                <Droplets className="size-5" />
                            </span>
                            <span className="font-bold tracking-tight">FreshLane</span>
                        </Link>
                        <div className="space-y-2">
                            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
                            <p className="text-sm leading-6 text-slate-500">{description}</p>
                        </div>
                        <div className="mt-8">{children}</div>
                        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                            <Check className="text-primary size-3.5" /> Secure access to your FreshLane account
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
