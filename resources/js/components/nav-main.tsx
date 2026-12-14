import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavGroup } from '@/types';

export function NavMain({ groups = [] }: { groups: NavGroup[] }) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <div className="space-y-4">
            {groups.map((group, index) => (
                <SidebarGroup key={index} className="p-0">
                    {group.title && (
                        <SidebarGroupLabel className="px-3 pb-1.5 pt-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase select-none flex items-center gap-1.5 group-data-[collapsible=icon]:hidden">
                            <span>{group.title}</span>
                        </SidebarGroupLabel>
                    )}
                    <SidebarMenu className="gap-1 px-1 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
                        {group.items.map((item) => {
                            const active = isCurrentUrl(item.href);
                            const Icon = item.icon;

                            return (
                                <SidebarMenuItem key={item.title} className="w-full group-data-[collapsible=icon]:w-auto">
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 group group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 ${
                                            active
                                                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20 hover:bg-blue-600 hover:text-white data-[active=true]:bg-blue-600 data-[active=true]:text-white'
                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:bg-slate-200/70'
                                        }`}
                                    >
                                        <Link href={item.href} prefetch className="flex items-center gap-3">
                                            {Icon && (
                                                <Icon
                                                    className={`w-4 h-4 shrink-0 transition-colors ${
                                                        active
                                                            ? 'text-white'
                                                            : 'text-slate-400 group-hover:text-slate-700'
                                                    }`}
                                                />
                                            )}
                                            <span className="truncate tracking-tight group-data-[collapsible=icon]:hidden">
                                                {item.title}
                                            </span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </div>
    );
}
