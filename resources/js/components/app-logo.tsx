import { Waves } from 'lucide-react';

export default function AppLogo() {
    return (
        <>
            <div className="bg-primary text-primary-foreground flex aspect-square size-9 items-center justify-center rounded-xl shadow-sm">
                <Waves className="size-5" strokeWidth={2.25} />
            </div>
            <div className="ml-2 grid flex-1 text-left group-data-[collapsible=icon]:hidden">
                <span className="truncate text-sm leading-tight font-semibold tracking-tight">FreshLane</span>
                <span className="text-sidebar-foreground/65 mt-1 truncate text-xs leading-tight">Wash service operations</span>
            </div>
        </>
    );
}
