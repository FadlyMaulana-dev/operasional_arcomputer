import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType, User } from '@/types';
import { usePage, Link } from '@inertiajs/react';
import { Bell, ChevronDown, LogOut, Settings } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage().props;
    const user = auth.user as User;

    return (
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6 bg-white">
            <div className="flex items-center gap-4">
                <SidebarTrigger className="-ml-2 text-slate-500 hover:text-slate-700" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex items-center gap-4">
                {/* Notification Bell */}
                <button className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors border border-slate-200 shadow-sm">
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                </button>

                {/* User Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-3 p-1.5 pr-3 rounded-full border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors focus:outline-none">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-slate-200 text-slate-700 font-bold">
                                {user.username?.substring(0, 1).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col text-left">
                            <span className="text-sm font-bold text-slate-900 leading-none mb-1">
                                {user.username}
                            </span>
                            <span className="text-[10px] text-slate-500 capitalize leading-none">
                                {user.role} Sistem
                            </span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-slate-400 ml-1" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                            <Link href="/settings/profile" className="flex items-center gap-2 cursor-pointer w-full">
                                <Settings className="w-4 h-4" />
                                <span>Pengaturan</span>
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/logout" method="post" as="button" className="flex items-center gap-2 cursor-pointer w-full text-red-600 focus:text-red-600 focus:bg-red-50">
                                <LogOut className="w-4 h-4" />
                                <span>Keluar</span>
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
