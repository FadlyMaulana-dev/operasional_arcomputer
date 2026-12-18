import { NotifikasiOperasional } from '@/components/notifikasi-operasional';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType, User } from '@/types';
import { usePage, Link } from '@inertiajs/react';
import { ChevronDown, LogOut, Settings } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

function getRoleBadgeStyle(role: string) {
    switch (role?.toLowerCase()) {
        case 'admin':
            return { label: 'Admin', color: 'bg-sky-50 text-sky-700 border-sky-200' };
        case 'pemilik':
            return { label: 'Pemilik Toko', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
        case 'gudang':
            return { label: 'Staf Gudang (Karyawan)', color: 'bg-blue-50 text-blue-700 border-blue-200' };
        case 'penjualan':
            return { label: 'Kasir Penjualan', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
        case 'service':
        case 'servise':
            return { label: 'Teknisi Servis', color: 'bg-amber-50 text-amber-700 border-amber-200' };
        default:
            return { label: role || 'Karyawan', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
}

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage().props;
    const user = auth.user as User;
    const roleBadge = getRoleBadgeStyle(user.role as string);

    return (
        <header className="sticky top-0 z-30 flex h-16 md:static md:z-auto shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-6 bg-white text-slate-900">
            <div className="flex min-w-0 items-center gap-3">
                <SidebarTrigger aria-label="Buka atau tutup menu" className="-ml-2 size-11 md:size-7 text-slate-500 hover:text-slate-700" />
                <div className="hidden min-w-0 md:block">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
                <span className="truncate text-sm font-semibold md:hidden">{breadcrumbs.at(-1)?.title}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <NotifikasiOperasional key={user.username} />

                {/* User Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`Menu akun ${user.username}`} className="flex items-center gap-1 sm:gap-3 p-1.5 sm:pr-3 rounded-full border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors focus:outline-none">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-slate-200 text-slate-700 font-bold">
                                {user.username?.substring(0, 1).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="hidden flex-col text-left sm:flex">
                            <span className="max-w-40 truncate text-sm font-bold text-slate-900 leading-none mb-1">
                                {user.username}
                            </span>
                            <span className={`w-fit rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none ${roleBadge.color}`}>
                                {roleBadge.label} · {String(user.id_cabang || 'Semua cabang')}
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
