import {
    FileSpreadsheet,
    History,
    PackageSearch,
    Tags,
    Users,
} from 'lucide-react';

export const historyLink = {
    title: 'Riwayat keputusan',
    href: '/pemilik/riwayat-keputusan',
    icon: History,
};

export const ownerTools = [
    {
        title: 'Pengaturan toko',
        items: [
            {
                title: 'Batas stok minimum',
                href: '/stok?tab=semua',
                icon: PackageSearch,
            },
            {
                title: 'Ketentuan diskon',
                href: '/penjualan?tab=diskon',
                icon: Tags,
            },
            { title: 'Data pengguna', href: '/pengguna', icon: Users },
        ],
    },
    {
        title: 'Laporan terperinci',
        items: [
            {
                title: 'Penjualan',
                href: '/laporan/penjualan',
                icon: FileSpreadsheet,
            },
            {
                title: 'Pembelian',
                href: '/laporan/pembelian',
                icon: FileSpreadsheet,
            },
            { title: 'Servis', href: '/laporan/servis', icon: FileSpreadsheet },
            {
                title: 'Stok dan aset',
                href: '/laporan/stok',
                icon: FileSpreadsheet,
            },
        ],
    },
];
