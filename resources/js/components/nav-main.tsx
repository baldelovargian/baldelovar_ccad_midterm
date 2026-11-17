import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({ items = [] }: { items: NavItem[] }) {
    const page = usePage();
    const [currentUrl, currentHash] = page.url.split('#');
    const currentPath = currentUrl.split('?')[0];

    return (
        <SidebarGroup className="px-3 py-3">
            <SidebarGroupLabel className="text-sidebar-foreground/55 px-2 text-[11px] font-semibold tracking-wider">WORKSPACE</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => {
                    const isActive = currentPath === item.url || currentPath.startsWith(`${item.url}/`);

                    return (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={isActive}
                                className="h-10 rounded-lg px-3 text-sm font-medium transition-colors data-[active=true]:bg-sky-600 data-[active=true]:text-white data-[active=true]:shadow-sm data-[active=true]:hover:bg-sky-700 data-[active=true]:hover:text-white dark:data-[active=true]:bg-sky-500 dark:data-[active=true]:text-slate-950 dark:data-[active=true]:hover:bg-sky-400 dark:data-[active=true]:hover:text-slate-950"
                            >
                                <Link href={item.url} prefetch>
                                    {item.icon && <item.icon className="size-[18px]" />}
                                    <span>{item.title}</span>
                                </Link>
                            </SidebarMenuButton>
                            {item.items && item.items.length > 0 && (
                                <SidebarMenuSub>
                                    {item.items.map((subItem) => (
                                        <SidebarMenuSubItem key={subItem.title}>
                                            <SidebarMenuSubButton asChild isActive={currentHash === subItem.url.slice(1)}>
                                                <a href={subItem.url}>
                                                    {subItem.icon && <subItem.icon />}
                                                    <span>{subItem.title}</span>
                                                </a>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuSubItem>
                                    ))}
                                </SidebarMenuSub>
                            )}
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );
}
