import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    Wrench,
    Users,
    Settings,
    LogOut,
    Truck,
    UserCheck,
    Tags,
    FileSpreadsheet,
    ArrowLeftRight,
    Warehouse,
    ClipboardList,
    Cpu,
    CircleDot,
    MapPin,
    AlertTriangle,
    Repeat,
    ClipboardCheck,
    FileCheck2,
    PackageCheck,
    Layers
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavGroup, User } from '@/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

// Susunan Menu Lengkap untuk Pemilik & Pengelola Operasional
const pemilikNav: NavGroup[] = [
    {
        items: [{ title: 'Dashboard Gudang & Bisnis', href: dashboard(), icon: LayoutDashboard }]
    },
    {
        title: 'DATA MASTER',
        items: [
            { title: 'Barang', href: '/barang', icon: Package },
            { title: 'Kategori Barang', href: '/kategori', icon: Tags },
            { title: 'Supplier', href: '/supplier', icon: Truck },
            { title: 'Lokasi Penyimpanan', href: '/lokasi', icon: MapPin },
            { title: 'Data Pengguna', href: '/pengguna', icon: Users },
            { title: 'Data Pelanggan', href: '/pelanggan', icon: UserCheck },
        ]
    },
    {
        title: 'PERSEDIAAN',
        items: [
            { title: 'Stok Multi-Lokasi', href: '/stok?tab=semua', icon: Warehouse },
            { title: 'Peringatan Stok Minimum', href: '/stok?tab=kritis', icon: AlertTriangle },
            { title: 'Transfer Barang', href: '/stok?tab=transfer', icon: Repeat },
            { title: 'Stock Opname', href: '/stok?tab=opname', icon: ClipboardCheck },
            { title: 'Riwayat Mutasi Stok', href: '/mutasi-stok', icon: ArrowLeftRight },
        ]
    },
    {
        title: 'PENGADAAN',
        items: [
            { title: 'Pengajuan Kebutuhan', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
            { title: 'Persetujuan Pembelian', href: '/pengadaan?tab=persetujuan', icon: FileCheck2 },
            { title: 'Pesanan Pembelian / PO', href: '/pengadaan?tab=po', icon: Layers },
            { title: 'Penerimaan Barang', href: '/pengadaan?tab=penerimaan', icon: PackageCheck },
        ]
    },
    {
        title: 'OPERASIONAL & KASIR',
        items: [
            { title: 'Kasir Penjualan', href: '/penjualan', icon: ShoppingCart },
            { title: 'Layanan Servis', href: '/servis', icon: Wrench },
        ]
    },
    {
        title: 'LAPORAN OPERASIONAL',
        items: [
            { title: 'Lap. Penjualan', href: '/laporan/penjualan', icon: FileSpreadsheet },
            { title: 'Lap. Pembelian', href: '/laporan/pembelian', icon: FileSpreadsheet },
            { title: 'Lap. Servis', href: '/laporan/servis', icon: FileSpreadsheet },
            { title: 'Lap. Stok & Aset', href: '/laporan/stok', icon: FileSpreadsheet },
        ]
    }
];

// Menu Khusus Staf Gudang / Pengelola Barang
const gudangNav: NavGroup[] = [
    {
        items: [{ title: 'Dashboard Gudang', href: dashboard(), icon: LayoutDashboard }]
    },
    {
        title: 'DATA MASTER',
        items: [
            { title: 'Barang', href: '/barang', icon: Package },
            { title: 'Kategori Barang', href: '/kategori', icon: Tags },
            { title: 'Supplier', href: '/supplier', icon: Truck },
            { title: 'Lokasi Penyimpanan', href: '/lokasi', icon: MapPin },
        ]
    },
    {
        title: 'PERSEDIAAN',
        items: [
            { title: 'Stok Multi-Lokasi', href: '/stok?tab=semua', icon: Warehouse },
            { title: 'Peringatan Stok Minimum', href: '/stok?tab=kritis', icon: AlertTriangle },
            { title: 'Transfer Barang', href: '/stok?tab=transfer', icon: Repeat },
            { title: 'Stock Opname', href: '/stok?tab=opname', icon: ClipboardCheck },
            { title: 'Riwayat Mutasi Stok', href: '/mutasi-stok', icon: ArrowLeftRight },
        ]
    },
    {
        title: 'PENGADAAN',
        items: [
            { title: 'Pengajuan Kebutuhan', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
            { title: 'Pesanan Pembelian / PO', href: '/pengadaan?tab=po', icon: Layers },
            { title: 'Penerimaan Barang', href: '/pengadaan?tab=penerimaan', icon: PackageCheck },
        ]
    }
];

// Menu Kasir Penjualan
const penjualanNav: NavGroup[] = [
    {
        items: [{ title: 'Dashboard Kasir', href: dashboard(), icon: LayoutDashboard }]
    },
    {
        title: 'TRANSAKSI KASIR',
        items: [
            { title: 'Penjualan Kasir', href: '/penjualan', icon: ShoppingCart },
            { title: 'Data Pelanggan', href: '/pelanggan', icon: UserCheck },
            { title: 'Cek Ketersediaan Stok', href: '/stok?tab=semua', icon: Warehouse },
            { title: 'Pengajuan Kebutuhan', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
        ]
    }
];

// Menu Teknisi Servis
const servisNav: NavGroup[] = [
    {
        items: [{ title: 'Dashboard Servis', href: dashboard(), icon: LayoutDashboard }]
    },
    {
        title: 'LAYANAN SERVIS',
        items: [
            { title: 'Antrean & Servis', href: '/servis', icon: Wrench },
            { title: 'Data Pelanggan', href: '/pelanggan', icon: UserCheck },
            { title: 'Cek Stok Sparepart', href: '/stok?tab=semua', icon: Warehouse },
            { title: 'Pengajuan Sparepart', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
        ]
    }
];

function getNavGroups(role: string): NavGroup[] {
    switch (role?.toLowerCase()) {
        case 'pemilik': return pemilikNav;
        case 'gudang': return gudangNav;
        case 'penjualan': return penjualanNav;
        case 'service':
        case 'servise': return servisNav;
        default: return pemilikNav;
    }
}

function getRoleBadgeStyle(role: string) {
    switch (role?.toLowerCase()) {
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

export function AppSidebar() {
    const { auth } = usePage().props;
    const user = auth.user as User;
    const navGroups = getNavGroups(user?.role as string);
    const roleBadge = getRoleBadgeStyle(user?.role as string);

    return (
        <Sidebar collapsible="icon" variant="sidebar" className="border-r border-slate-200 bg-white">
            {/* Header Brand */}
            <SidebarHeader className="border-b border-slate-100 p-4">
                <div className="flex items-center gap-3">
                    <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white font-extrabold shadow-md shadow-blue-500/20">
                        <Cpu className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col text-left overflow-hidden">
                        <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-black tracking-tight text-slate-900 leading-none">
                                AR COMPUTER
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                            <CircleDot className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold truncate">
                                SISTEM OPERASIONAL
                            </span>
                        </div>
                    </div>
                </div>
            </SidebarHeader>

            {/* Navigation Menus */}
            <SidebarContent className="px-3 py-4 bg-white overflow-y-auto">
                <NavMain groups={navGroups} />
            </SidebarContent>

            {/* Compact Footer with User Info */}
            <SidebarFooter className="border-t border-slate-100 p-3 bg-slate-50/50">
                <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-white border border-slate-200/70 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="h-8 w-8 rounded-lg border border-slate-200 shrink-0">
                            <AvatarFallback className="bg-slate-100 text-slate-800 font-bold text-xs">
                                {user?.username?.substring(0, 2).toUpperCase() || 'AR'}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-slate-900 truncate leading-none">
                                {user?.username}
                            </span>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded mt-1 border leading-tight truncate w-fit ${roleBadge.color}`}>
                                {roleBadge.label}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        <Link
                            href="/settings/profile"
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                            title="Pengaturan"
                        >
                            <Settings className="w-4 h-4" />
                        </Link>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Keluar"
                        >
                            <LogOut className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
