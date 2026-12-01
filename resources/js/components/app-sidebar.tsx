import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Bell, CalendarDays, Car, Clock3, LayoutDashboard, Package, PlusCircle, UserCheck, UserRound, Users } from 'lucide-react';
import AppLogo from './app-logo';

const adminNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        url: '/dashboard',
        icon: LayoutDashboard,
    },
    {
        title: 'Wash Packages',
        url: '/wash-packages',
        icon: Package,
    },
    {
        title: 'Service Jobs',
        url: '/service-jobs',
        icon: Car,
    },
    {
        title: 'Customers',
        url: '/customers',
        icon: Users,
    },
    {
        title: 'Washer Staff',
        url: '/washer-staff',
        icon: UserRound,
    },
    {
        title: 'Registrations',
        url: '/admin/registrations',
        icon: UserCheck,
    },
];

const customerNavItems: NavItem[] = [
    {
        title: 'Overview',
        url: '/customer-portal?section=overview',
        icon: LayoutDashboard,
    },
    {
        title: 'History',
        url: '/customer-portal?section=history',
        icon: Clock3,
    },
    {
        title: 'Appointments',
        url: '/customer-portal?section=appointments',
        icon: CalendarDays,
    },
    {
        title: 'Book a Wash',
        url: '/customer-portal?section=book',
        icon: PlusCircle,
    },
];

const staffNavItems: NavItem[] = [
    {
        title: 'Overview',
        url: '/staff-portal',
        icon: LayoutDashboard,
        items: [
            { title: 'Assigned appointments', url: '#assigned-appointments', icon: CalendarDays },
            { title: 'Notifications', url: '#assignment-notifications', icon: Bell },
        ],
    },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth: { user: { role: string } | null } }>().props;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link
                                href={auth.user?.role === 'admin' ? '/dashboard' : auth.user?.role === 'staff' ? '/staff-portal' : '/customer-portal'}
                                prefetch
                            >
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {auth.user?.role === 'admin' && <NavMain items={adminNavItems} />}
                {auth.user?.role === 'customer' && <NavMain items={customerNavItems} />}
                {auth.user?.role === 'staff' && <NavMain items={staffNavItems} />}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
