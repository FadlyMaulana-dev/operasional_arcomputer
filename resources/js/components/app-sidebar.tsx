import { Link, usePage, router } from '@inertiajs/react';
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
    CircleDot,
    MapPin,
    AlertTriangle,
    Repeat,
    ClipboardCheck,
    FileCheck2,
    PackageCheck,
    Layers
} from 'lucide-react';
import { useEffect } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { NavMain } from '@/components/nav-main';
import { historyLink, ownerTools } from '@/components/owner-navigation';
import { useSidebar } from '@/components/ui/sidebar';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavGroup, User } from '@/types';

// Susunan Menu Lengkap untuk Pemilik & Pengelola Operasional
const cekStok = { title: 'Cek Stok Antarcabang', href: '/stok-antarcabang', icon: Layers };

const pemilikNav: NavGroup[] = [
    { title: 'Ringkasan', items: [{ title: 'Dashboard Pemilik', href: dashboard(), icon: LayoutDashboard }] },
    { title: 'Persetujuan', items: [
        { title: 'Pengajuan kebutuhan', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
        { title: 'Pesanan pembelian', href: '/pengadaan?tab=persetujuan', icon: FileCheck2 },
        { title: 'Transfer dan selisih', href: '/stok?tab=transfer', icon: Repeat },
        { title: 'Koreksi stok opname', href: '/stok?tab=opname', icon: ClipboardCheck },
        historyLink,
    ] },
    ...ownerTools,
];

const adminNav: NavGroup[] = [
    {
        items: [{ title: 'Dashboard Admin', href: dashboard(), icon: LayoutDashboard }]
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
            cekStok,
            { title: 'Peringatan Stok Minimum', href: '/stok?tab=kritis', icon: AlertTriangle },
            { title: 'Distribusi Internal', href: '/stok?tab=distribusi', icon: Warehouse },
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
    },
    {
        title: 'OPERASIONAL & KASIR',
        items: [
            { title: 'Kasir Penjualan', href: '/penjualan', icon: ShoppingCart },
            { title: 'Tagihan Servis', href: '/penjualan?tab=tagihan-servis', icon: ClipboardList },
            { title: 'Layanan Servis', href: '/servis', icon: Wrench },
            { title: 'Riwayat Servis', href: '/servis/riwayat', icon: ClipboardList },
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
            cekStok,
            { title: 'Peringatan Stok Minimum', href: '/stok?tab=kritis', icon: AlertTriangle },
            { title: 'Distribusi Internal', href: '/stok?tab=distribusi', icon: Warehouse },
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
            { title: 'Tagihan Servis', href: '/penjualan?tab=tagihan-servis', icon: ClipboardList },
            { title: 'Data Pelanggan', href: '/pelanggan', icon: UserCheck },
            { title: 'Cek Ketersediaan Stok', href: '/stok?tab=semua', icon: Warehouse },
            cekStok,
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
            { title: 'Riwayat Servis', href: '/servis/riwayat', icon: ClipboardList },
            { title: 'Data Pelanggan', href: '/pelanggan', icon: UserCheck },
            { title: 'Cek Stok Sparepart', href: '/stok?tab=semua', icon: Warehouse },
            cekStok,
            { title: 'Pengajuan Sparepart', href: '/pengadaan?tab=pengajuan', icon: ClipboardList },
        ]
    }
];

function getNavGroups(role: string): NavGroup[] {
    switch (role?.toLowerCase()) {
        case 'pemilik': return pemilikNav;
        case 'admin': return adminNav;
        case 'gudang': return gudangNav;
        case 'penjualan': return penjualanNav;
        case 'service':
        case 'servise': return servisNav;
        default: return [];
    }
}

export function AppSidebar() {
    const { auth } = usePage().props;
    const user = auth.user as User;
    const { setOpenMobile } = useSidebar();
    useEffect(() => router.on('navigate', () => setOpenMobile(false)), [setOpenMobile]);

    const navGroups = getNavGroups(user?.role as string);

    return (
        <Sidebar
            collapsible="icon"
            variant="sidebar"
            className="border-r border-slate-200 bg-white [&_[data-sidebar=sidebar]]:bg-white [&_[data-sidebar=sidebar]]:text-slate-900 [&_[data-sidebar=sidebar]]:overflow-hidden"
        >
            {/* Header Brand */}
            <SidebarHeader className="border-b border-slate-100 p-4 bg-white group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:items-center">
                <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
                    <AppLogoIcon alt="" className="size-10 shrink-0 group-data-[collapsible=icon]:size-8" />
                    <div className="flex flex-col text-left overflow-hidden group-data-[collapsible=icon]:hidden">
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
            <SidebarContent className="px-3 py-4 bg-white overflow-y-auto overflow-x-hidden group-data-[collapsible=icon]:px-1.5">
                <NavMain groups={navGroups} />
            </SidebarContent>

            <SidebarFooter className="border-t border-slate-100 bg-white p-3 group-data-[collapsible=icon]:p-1">
                <div className="flex justify-between gap-1 group-data-[collapsible=icon]:flex-col">
                    <Link href="/settings/profile" title="Pengaturan" className="flex items-center gap-2 rounded-lg p-2 text-xs font-medium text-slate-600 hover:bg-slate-100">
                        <Settings className="size-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Pengaturan</span>
                    </Link>
                    <Link href="/logout" method="post" as="button" title="Keluar" className="flex items-center gap-2 rounded-lg p-2 text-xs font-medium text-red-600 hover:bg-red-50">
                        <LogOut className="size-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Keluar</span>
                    </Link>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
