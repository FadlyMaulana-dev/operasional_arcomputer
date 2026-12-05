import { Head, Link, usePage, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { useState } from 'react';
import type { User } from '@/types';
import {
    AlertTriangle,
    Repeat,
    ClipboardList,
    PackageCheck,
    MapPin,
    ArrowRight,
    TrendingUp,
    TrendingDown,
    Filter,
    Clock,
    RefreshCw,
    ShieldAlert,
    CheckCircle2,
    XCircle,
    Building2,
    Package,
    Warehouse,
    ShoppingBag,
    DollarSign,
    Receipt,
    Users,
    Wrench,
    Shield,
    Laptop,
    CheckCircle,
    AlertCircle,
    PlusCircle,
    Activity,
    CreditCard,
    FileText,
    Sparkles,
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';

type RoleTab = 'pemilik' | 'gudang' | 'penjualan' | 'service';

export default function Dashboard() {
    const {
        auth,
        stats,
        stokPerLokasi = [],
        barangDiBawahMinimum = [],
        pembelianBelumDiterima = [],
        transferDalamPengiriman = [],
        transferBerselisih = [],
        usulanMenungguPersetujuan = [],
        lokasiList = [],
        gudangPusat,
        charts,
        penjualanTerbaru = [],
        produkTerlaris = [],
        servisTerbaru = [],
        filters = {},
        currentDate,
        userRole = 'pemilik'
    } = usePage().props as any;

    const user = auth.user as User;

    // Normalisasikan default tab sesuai peran pengguna
    const getInitialTab = (): RoleTab => {
        if (userRole === 'service' || userRole === 'teknisi') return 'service';
        if (userRole === 'penjualan' || userRole === 'kasir') return 'penjualan';
        if (userRole === 'gudang') return 'gudang';
        return 'pemilik';
    };

    const [activeTab, setActiveTab] = useState<RoleTab>(getInitialTab());

    // Filter lokasi state
    const [selectedLokasi, setSelectedLokasi] = useState<string>(filters?.lokasi || 'semua');

    // Modal Persetujuan Pemilik
    const [approvalModal, setApprovalModal] = useState<any>(null);
    const [approvalForm, setApprovalForm] = useState({ status: 'disetujui', catatan: '' });

    const handleFilterLokasi = (lokasiId: string) => {
        setSelectedLokasi(lokasiId);
        router.get('/dashboard', { lokasi: lokasiId }, { preserveState: true, preserveScroll: true });
    };

    const handleSimpanApproval = (e: React.FormEvent) => {
        e.preventDefault();
        if (!approvalModal) return;
        router.post(`/pengadaan/po/${approvalModal.id_pembelian}/approve`, approvalForm, {
            onSuccess: () => setApprovalModal(null)
        });
    };

    const displayStats = stats || {
        totalBarang: 0,
        stokKritis: 0,
        menungguPersetujuan: 0,
        pengajuanMenunggu: 0,
        pembelianBelumDiterima: 0,
        transferDalamPengiriman: 0,
        transferBerselisih: 0,
        totalOmset: 0,
        totalPengadaan: 0,
        totalNilaiAset: 0,
        totalBiayaJasaServis: 0,
        totalTransaksiPenjualan: 0,
        totalPelanggan: 0,
        totalServis: 0,
        servisDalamProses: 0,
        servisMenunggu: 0,
        servisSelesai: 0,
    };

    const displayCharts = charts || {
        pergerakanStok: [],
        kategori: [],
        totalJenisBarang: 0
    };

    const formatRupiah = (num: number) => {
        return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
    };

    const roleBadges: Record<RoleTab, { label: string; icon: any; color: string; bg: string; border: string }> = {
        pemilik: {
            label: 'Pemilik (Eksekutif)',
            icon: Shield,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
            border: 'border-indigo-200'
        },
        gudang: {
            label: 'Gudang & Persediaan',
            icon: Warehouse,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
            border: 'border-blue-200'
        },
        penjualan: {
            label: 'Kasir & Penjualan',
            icon: ShoppingBag,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
            border: 'border-emerald-200'
        },
        service: {
            label: 'Teknisi & Servis',
            icon: Wrench,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
            border: 'border-amber-200'
        }
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'AR Computer', href: '/dashboard' }, { title: 'Dashboard', href: '/dashboard' }]}>
            <Head title={`Dashboard ${roleBadges[activeTab].label}`} />
            
            <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8 bg-slate-50/70 min-h-[calc(100vh-4rem)]">

                {/* Top Control Bar: Header & Role Switcher */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                                Dashboard Operasional AR Computer
                            </h1>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                Peran Akun: <strong className="capitalize text-slate-900">{userRole}</strong>
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>Pembaruan sistem: <strong className="text-slate-700">{currentDate}</strong></span>
                        </div>
                    </div>

                    {/* Role View Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
                        {(['pemilik', 'gudang', 'penjualan', 'service'] as RoleTab[]).map((tab) => {
                            const badge = roleBadges[tab];
                            const Icon = badge.icon;
                            const isActive = activeTab === tab;
                            return (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                                        isActive
                                            ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                                    }`}
                                >
                                    <Icon className={`w-3.5 h-3.5 ${isActive ? badge.color : 'text-slate-400'}`} />
                                    <span>{badge.label}</span>
                                    {tab === 'pemilik' && displayStats.menungguPersetujuan > 0 && (
                                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                                    )}
                                    {tab === 'gudang' && displayStats.stokKritis > 0 && (
                                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ======================================================== */}
                {/* 1. VIEW DASHBOARD PEMILIK (EKSEKUTIF & KEUANGAN)         */}
                {/* ======================================================== */}
                {activeTab === 'pemilik' && (
                    <div className="space-y-6">
                        {/* 4 Kartu Metrik Finansial & Bisnis */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                        <DollarSign className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        Total Omset
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">OMSET PENJUALAN</h3>
                                    <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                                        {formatRupiah(displayStats.totalOmset)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">{displayStats.totalTransaksiPenjualan} transaksi tercatat</p>
                                </div>
                                <Link href="/penjualan" className="flex items-center text-xs font-semibold text-emerald-600 mt-4 hover:underline">
                                    Rincian Penjualan <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                        <Package className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        Persediaan
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">ESTIMASI NILAI ASET</h3>
                                    <div className="text-xl sm:text-2xl font-black text-indigo-700 mt-1">
                                        {formatRupiah(displayStats.totalNilaiAset)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">{displayStats.totalBarang} SKU aktif di semua lokasi</p>
                                </div>
                                <Link href="/stok?tab=semua" className="flex items-center text-xs font-semibold text-indigo-600 mt-4 hover:underline">
                                    Lihat Persediaan <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                        <Wrench className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                        Jasa Servis
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">PENDAPATAN SERVIS</h3>
                                    <div className="text-xl sm:text-2xl font-black text-blue-700 mt-1">
                                        {formatRupiah(displayStats.totalBiayaJasaServis)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">{displayStats.totalServis} unit servis terdaftar</p>
                                </div>
                                <Link href="/servis" className="flex items-center text-xs font-semibold text-blue-600 mt-4 hover:underline">
                                    Pantau Servis <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                        <ClipboardList className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                        Pengadaan
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">TOTAL BELANJA PO</h3>
                                    <div className="text-xl sm:text-2xl font-black text-purple-700 mt-1">
                                        {formatRupiah(displayStats.totalPengadaan)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">PO Disetujui & Selesai</p>
                                </div>
                                <Link href="/pengadaan" className="flex items-center text-xs font-semibold text-purple-600 mt-4 hover:underline">
                                    Kelola Pengadaan <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>
                        </div>

                        {/* Panel Otorisasi Usulan Pembelian */}
                        {usulanMenungguPersetujuan.length > 0 && (
                            <div className="bg-white rounded-2xl border border-indigo-200 shadow-xs overflow-hidden">
                                <div className="px-6 py-4 bg-indigo-50/70 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                                            <ClipboardList className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h2 className="font-bold text-indigo-950 text-sm">Usulan Pembelian Menunggu Persetujuan Anda (Pemilik Toko)</h2>
                                            <p className="text-xs text-indigo-700">Tinjau rincian barang, supplier, dan anggaran sebelum otorisasi.</p>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 bg-indigo-600 text-white text-xs font-extrabold rounded-full shadow-xs self-start sm:self-center">
                                        {usulanMenungguPersetujuan.length} Menunggu Keputusan
                                    </span>
                                </div>

                                <div className="divide-y divide-slate-100">
                                    {usulanMenungguPersetujuan.map((po: any) => (
                                        <div key={po.id_pembelian} className="p-5 hover:bg-indigo-50/20 transition">
                                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                                <div className="flex-1 space-y-2">
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-mono font-extrabold text-indigo-900 text-sm">{po.id_pembelian}</span>
                                                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                                                            Menunggu Keputusan
                                                        </span>
                                                        <span className="text-xs text-slate-400">Diajukan: {po.tanggal_pembelian}</span>
                                                    </div>
                                                    <div className="text-xs text-slate-600">
                                                        <span>Supplier: <strong className="text-slate-900">{po.nama_supplier || 'Supplier'}</strong></span>
                                                        <span className="mx-2 text-slate-300">•</span>
                                                        <span>Diajukan oleh: <strong className="text-slate-800">{po.diajukan_oleh || 'Staf Gudang'}</strong></span>
                                                    </div>
                                                    {po.items && po.items.length > 0 && (
                                                        <div className="flex flex-wrap gap-2 pt-1">
                                                            {po.items.map((item: any, idx: number) => (
                                                                <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">
                                                                    {item.nama_barang} &times; <strong>{item.jumlah}</strong> {item.satuan || 'Pcs'}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                    {po.catatan && (
                                                        <p className="text-xs text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                            {po.catatan}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex flex-col items-end gap-3 shrink-0">
                                                    <div className="text-right">
                                                        <div className="text-[11px] text-slate-400 uppercase tracking-wide">Total Anggaran</div>
                                                        <div className="text-xl font-black text-indigo-900">
                                                            {formatRupiah(po.total_pembelian)}
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => {
                                                                setApprovalModal(po);
                                                                setApprovalForm({ status: 'ditolak', catatan: '' });
                                                            }}
                                                            className="px-4 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                                                        >
                                                            <XCircle className="w-4 h-4" /> Tolak
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setApprovalModal(po);
                                                                setApprovalForm({ status: 'disetujui', catatan: '' });
                                                            }}
                                                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                                                        >
                                                            <CheckCircle2 className="w-4 h-4" /> Setujui Pembelian
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Grafik Pergerakan Stok & Komposisi Kategori */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base md:text-lg">Pergerakan Stok 7 Hari Terakhir</h3>
                                            <p className="text-xs text-slate-500">Unit masuk & keluar fisik yang telah dikonfirmasi mutasinya</p>
                                        </div>
                                        <div className="flex items-center gap-3 text-xs">
                                            <div className="flex items-center gap-1.5">
                                                <span className="w-3 h-3 rounded-sm bg-emerald-500"></span>
                                                <span className="text-slate-600 font-semibold">Unit Masuk</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span className="w-3 h-3 rounded-sm bg-rose-500"></span>
                                                <span className="text-slate-600 font-semibold">Unit Keluar</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="h-68 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={displayCharts.pergerakanStok} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                                <Tooltip
                                                    formatter={(value: any, name: any) => [
                                                        `${value} Unit`,
                                                        name === 'masuk' ? 'Unit Masuk' : 'Unit Keluar'
                                                    ]}
                                                />
                                                <Bar dataKey="masuk" fill="#10b981" radius={[4, 4, 0, 0]} name="masuk" />
                                                <Bar dataKey="keluar" fill="#f43f5e" radius={[4, 4, 0, 0]} name="keluar" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <Link
                                    href="/mutasi-stok"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1"
                                >
                                    Buka Riwayat Mutasi Lengkap <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base">Komposisi Kategori</h3>
                                            <p className="text-xs text-slate-500">Jumlah Jenis Barang Aktif</p>
                                        </div>
                                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                            {displayCharts.totalJenisBarang} SKU
                                        </span>
                                    </div>

                                    <div className="h-48 flex items-center justify-center">
                                        {displayCharts.kategori.length > 0 ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={displayCharts.kategori}
                                                        cx="50%"
                                                        cy="50%"
                                                        innerRadius={45}
                                                        outerRadius={75}
                                                        paddingAngle={3}
                                                        dataKey="value"
                                                    >
                                                        {displayCharts.kategori.map((entry: any, index: number) => (
                                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip formatter={(val: any) => [`${val} SKU`, 'Jumlah']} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        ) : (
                                            <div className="text-xs text-slate-400">Belum ada data kategori</div>
                                        )}
                                    </div>

                                    <div className="space-y-2 mt-2">
                                        {displayCharts.kategori.slice(0, 5).map((item: any, idx: number) => (
                                            <div key={idx} className="flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                                                    <span className="text-slate-700 font-medium truncate max-w-[150px]">{item.name}</span>
                                                </div>
                                                <span className="font-bold text-slate-900">{item.value} SKU</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <Link
                                    href="/kategori"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1"
                                >
                                    Kelola Kategori <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 2. VIEW DASHBOARD GUDANG (LOGISTIK & PERSEDIAAN)         */}
                {/* ======================================================== */}
                {activeTab === 'gudang' && (
                    <div className="space-y-6">
                        {/* Filter Lokasi & Shortcut Aksi Gudang */}
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                            <div className="flex items-center gap-2">
                                <Filter className="w-4 h-4 text-slate-500" />
                                <span className="text-xs font-bold text-slate-700">Filter Lokasi Gudang:</span>
                                <select
                                    value={selectedLokasi}
                                    onChange={(e) => handleFilterLokasi(e.target.value)}
                                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                                >
                                    <option value="semua">Semua Lokasi Penyimpanan</option>
                                    {lokasiList.map((loc: any) => (
                                        <option key={loc.id_toko} value={loc.id_toko}>
                                            {loc.nama_toko} {loc.is_pusat ? '(Pusat)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center gap-2">
                                <Link
                                    href="/pengadaan?tab=pengajuan"
                                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-xs"
                                >
                                    + Pengajuan Kebutuhan
                                </Link>
                                <Link
                                    href="/stok?tab=transfer"
                                    className="px-3 py-2 bg-blue-600 rounded-xl text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
                                >
                                    Transfer Antarlokasi
                                </Link>
                            </div>
                        </div>

                        {/* 5 Kartu Operasional Gudang */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            <Link
                                href="/stok?tab=kritis"
                                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition">
                                            <AlertTriangle className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                            Prioritas
                                        </span>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">STOK &le; MINIMUM</h3>
                                    <div className="text-2xl font-black text-amber-600 mt-1">{displayStats.stokKritis}</div>
                                    <p className="text-xs text-slate-500 mt-0.5">Barang perlu diajukan</p>
                                </div>
                                <div className="flex items-center text-xs font-semibold text-amber-600 mt-4">
                                    Buka Peringatan <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" />
                                </div>
                            </Link>

                            <Link
                                href="/pengadaan?tab=persetujuan"
                                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition">
                                            <ClipboardList className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                            Otorisasi
                                        </span>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">MENUNGGU KEPUTUSAN</h3>
                                    <div className="text-2xl font-black text-indigo-600 mt-1">{displayStats.menungguPersetujuan}</div>
                                    <p className="text-xs text-slate-500 mt-0.5">Usulan PO pada Pemilik</p>
                                </div>
                                <div className="flex items-center text-xs font-semibold text-indigo-600 mt-4">
                                    Tinjau Usulan <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" />
                                </div>
                            </Link>

                            <Link
                                href="/pengadaan?tab=po"
                                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition">
                                            <PackageCheck className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Pengadaan
                                        </span>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">PO BELUM SELESAI</h3>
                                    <div className="text-2xl font-black text-emerald-600 mt-1">{displayStats.pembelianBelumDiterima}</div>
                                    <p className="text-xs text-slate-500 mt-0.5">Disetujui / parsial diterima</p>
                                </div>
                                <div className="flex items-center text-xs font-semibold text-emerald-600 mt-4">
                                    Pantau PO <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" />
                                </div>
                            </Link>

                            <Link
                                href="/stok?tab=transfer&filter=pengiriman"
                                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition">
                                            <Repeat className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                            Logistik
                                        </span>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">TRANSFER TRANSIT</h3>
                                    <div className="text-2xl font-black text-blue-600 mt-1">{displayStats.transferDalamPengiriman}</div>
                                    <p className="text-xs text-slate-500 mt-0.5">Sedang dalam perjalanan</p>
                                </div>
                                <div className="flex items-center text-xs font-semibold text-blue-600 mt-4">
                                    Lacak Kiriman <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" />
                                </div>
                            </Link>

                            <Link
                                href="/stok?tab=transfer&filter=selisih"
                                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition">
                                            <ShieldAlert className="w-5 h-5" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                            Perlu Solusi
                                        </span>
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">TRANSFER BERSELISIH</h3>
                                    <div className="text-2xl font-black text-rose-600 mt-1">{displayStats.transferBerselisih}</div>
                                    <p className="text-xs text-slate-500 mt-0.5">Butuh penyesuaian stok</p>
                                </div>
                                <div className="flex items-center text-xs font-semibold text-rose-600 mt-4">
                                    Selesaikan Selisih <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition" />
                                </div>
                            </Link>
                        </div>

                        {/* Baris Ringkasan Rinci: Stok Per Lokasi & Kritis & Transfer */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Ringkasan Stok per Lokasi */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base">Stok Per Lokasi</h3>
                                            <p className="text-xs text-slate-500">Sebaran total unit di gudang & cabang</p>
                                        </div>
                                        <Link href="/lokasi" className="text-xs font-semibold text-blue-600 hover:underline">
                                            Atur Lokasi
                                        </Link>
                                    </div>

                                    <div className="space-y-3">
                                        {stokPerLokasi.map((lok: any) => (
                                            <Link
                                                key={lok.id}
                                                href={lok.link}
                                                className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-200 transition flex items-center justify-between group"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-2 rounded-lg border ${lok.is_pusat ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-slate-200 text-slate-600'}`}>
                                                        <Warehouse className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-xs text-slate-900 group-hover:text-blue-600 transition flex items-center gap-1.5">
                                                            {lok.nama}
                                                            {lok.is_pusat && (
                                                                <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[9px] font-extrabold rounded">
                                                                    PUSAT
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-slate-500">{lok.jenis}</div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-black text-sm text-slate-900">{lok.total_unit.toLocaleString('id-ID')}</div>
                                                    <div className="text-[10px] text-slate-400">Total Unit</div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                                <Link
                                    href="/stok?tab=semua"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1"
                                >
                                    Buka Tabel Multi-Lokasi <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            {/* Barang di Bawah Batas Minimum */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base">Perlu Pengadaan Segera</h3>
                                            <p className="text-xs text-slate-500">Stok berada di bawah batas minimum</p>
                                        </div>
                                        <Link href="/stok?tab=kritis" className="text-xs font-semibold text-amber-600 hover:underline">
                                            Lihat Semua ({displayStats.stokKritis})
                                        </Link>
                                    </div>

                                    <div className="space-y-2.5">
                                        {barangDiBawahMinimum.length > 0 ? (
                                            barangDiBawahMinimum.map((b: any) => (
                                                <div key={b.id_barang} className="p-3 rounded-xl border border-amber-100 bg-amber-50/30 flex items-center justify-between text-xs">
                                                    <div>
                                                        <div className="font-bold text-slate-900">{b.nama_barang}</div>
                                                        <div className="text-[10px] text-slate-500 font-mono">Min: {b.stok_minimum} • {b.nama_kategori}</div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="font-black text-rose-600 text-sm">{b.total_stok} {b.satuan || 'Pcs'}</div>
                                                        <Link
                                                            href={`/pengadaan?tab=pengajuan`}
                                                            className="text-[10px] font-bold text-blue-600 hover:underline"
                                                        >
                                                            Ajukan Beli &rarr;
                                                        </Link>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-12 text-center text-slate-400 text-xs">
                                                Semua stok barang aman di atas batas minimum.
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <Link
                                    href="/stok?tab=kritis"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-amber-600 flex items-center justify-center gap-1"
                                >
                                    Buka Peringatan Stok Minimum <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            {/* Transfer Transit & Berselisih */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base">Transfer & Transit</h3>
                                            <p className="text-xs text-slate-500">Logistik pengiriman antarlokasi</p>
                                        </div>
                                        <Link href="/stok?tab=transfer" className="text-xs font-semibold text-purple-600 hover:underline">
                                            Semua Transfer
                                        </Link>
                                    </div>

                                    <div className="space-y-2.5">
                                        {transferBerselisih.map((trf: any) => (
                                            <div key={trf.id_transfer} className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 flex items-center justify-between text-xs">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-rose-700">{trf.id_transfer}</span>
                                                        <span className="px-1.5 py-0.2 bg-rose-100 text-rose-800 text-[9px] font-bold rounded">
                                                            Selisih: {trf.selisih}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-slate-800 font-semibold">{trf.nama_barang}</div>
                                                    <div className="text-[10px] text-slate-500">{trf.lokasi_asal} &rarr; {trf.lokasi_tujuan}</div>
                                                </div>
                                                <div className="text-right">
                                                    <Link
                                                        href={`/stok?tab=transfer&filter=selisih`}
                                                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg transition"
                                                    >
                                                        Tindak Lanjut
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}

                                        {transferDalamPengiriman.map((trf: any) => (
                                            <div key={trf.id_transfer} className="p-3 rounded-xl border border-blue-100 bg-blue-50/30 flex items-center justify-between text-xs">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-blue-700">{trf.id_transfer}</span>
                                                        <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[9px] font-bold rounded">
                                                            Transit
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-slate-800 font-semibold">{trf.nama_barang}</div>
                                                    <div className="text-[10px] text-slate-500">{trf.lokasi_asal} &rarr; {trf.lokasi_tujuan}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-blue-900">{trf.jumlah_kirim} Unit</div>
                                                    <Link
                                                        href="/stok?tab=transfer"
                                                        className="text-[10px] font-bold text-blue-600 hover:underline"
                                                    >
                                                        Terima &rarr;
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}

                                        {transferBerselisih.length === 0 && transferDalamPengiriman.length === 0 && (
                                            <div className="py-12 text-center text-slate-400 text-xs">
                                                Tidak ada transfer berselisih atau transit saat ini.
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <Link
                                    href="/stok?tab=transfer"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1"
                                >
                                    Kelola Transfer Antarlokasi <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 3. VIEW DASHBOARD KASIR (PENJUALAN & PELANGGAN)          */}
                {/* ======================================================== */}
                {activeTab === 'penjualan' && (
                    <div className="space-y-6">
                        {/* 4 Kartu Metrik Kasir */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                        <ShoppingBag className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        Kasir POS
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">TOTAL TRANSAKSI</h3>
                                    <div className="text-2xl font-black text-slate-900 mt-1">
                                        {displayStats.totalTransaksiPenjualan} Transaksi
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Penjualan tercatat di sistem</p>
                                </div>
                                <Link href="/penjualan" className="flex items-center text-xs font-semibold text-emerald-600 mt-4 hover:underline">
                                    Buka Kasir <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                        <DollarSign className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                        Penerimaan
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">TOTAL OMSET KASIR</h3>
                                    <div className="text-2xl font-black text-blue-700 mt-1">
                                        {formatRupiah(displayStats.totalOmset)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Pendapatan kotor penjualan</p>
                                </div>
                                <span className="text-xs font-medium text-slate-400 mt-4">Tunai, Transfer, & QRIS</span>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                        <Users className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                        Pelanggan
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">PELANGGAN TERDAFTAR</h3>
                                    <div className="text-2xl font-black text-purple-700 mt-1">
                                        {displayStats.totalPelanggan} Orang
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Database pelanggan loyal</p>
                                </div>
                                <Link href="/pelanggan" className="flex items-center text-xs font-semibold text-purple-600 mt-4 hover:underline">
                                    Data Pelanggan <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                        Rata-Rata
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">NILAI RATA-RATA TRX</h3>
                                    <div className="text-2xl font-black text-amber-700 mt-1">
                                        {formatRupiah(displayStats.totalTransaksiPenjualan > 0 ? displayStats.totalOmset / displayStats.totalTransaksiPenjualan : 0)}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Average order value</p>
                                </div>
                                <span className="text-xs font-medium text-slate-400 mt-4">Per struk penjualan</span>
                            </div>
                        </div>

                        {/* Pintasan Aksi Kasir */}
                        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-black tracking-tight">Kasir Siap Melayani Transaksi Baru</h3>
                                <p className="text-xs text-emerald-100 mt-1">Input penjualan cepat, cetak nota, dan update stok etalase kasir secara otomatis.</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                                <Link
                                    href="/penjualan"
                                    className="px-5 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl text-xs font-extrabold shadow-sm transition flex items-center gap-2"
                                >
                                    <ShoppingBag className="w-4 h-4" /> Buka Kasir (POS)
                                </Link>
                                <Link
                                    href="/pelanggan"
                                    className="px-4 py-2.5 bg-emerald-800/60 hover:bg-emerald-800/80 text-white rounded-xl text-xs font-bold border border-emerald-400/40 transition flex items-center gap-2"
                                >
                                    <Users className="w-4 h-4" /> Tambah Pelanggan
                                </Link>
                            </div>
                        </div>

                        {/* Tabel Transaksi Terkini & Produk Terlaris */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Transaksi Penjualan Terkini */}
                            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-base">Riwayat Transaksi Terkini</h3>
                                        <p className="text-xs text-slate-500">Struk penjualan kasir terbaru</p>
                                    </div>
                                    <Link href="/penjualan" className="text-xs font-semibold text-emerald-600 hover:underline">
                                        Lihat Semua ({displayStats.totalTransaksiPenjualan})
                                    </Link>
                                </div>

                                <div className="divide-y divide-slate-100">
                                    {penjualanTerbaru.length > 0 ? (
                                        penjualanTerbaru.map((trx: any) => (
                                            <div key={trx.id_penjualan} className="p-4 hover:bg-slate-50/60 transition flex items-center justify-between gap-4">
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0">
                                                        <Receipt className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-bold text-slate-900 text-xs">{trx.id_penjualan}</span>
                                                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded-full">
                                                                {trx.metode_pembayaran || 'Tunai'}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                                                            Pelanggan: <strong className="text-slate-700">{trx.nama_pelanggan || 'Umum / Retail'}</strong> • {trx.tanggal_penjualan}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div className="font-black text-sm text-emerald-700">
                                                        {formatRupiah(trx.total_bayar)}
                                                    </div>
                                                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                                        Lunas
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="py-12 text-center text-slate-400 text-xs">
                                            Belum ada transaksi penjualan tercatat.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Produk Terlaris / Fast-Moving */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-base">Produk Terlaris</h3>
                                            <p className="text-xs text-slate-500">Fast-moving items paling sering terjual</p>
                                        </div>
                                        <Sparkles className="w-4 h-4 text-amber-500" />
                                    </div>

                                    <div className="space-y-3">
                                        {produkTerlaris.length > 0 ? (
                                            produkTerlaris.map((item: any, idx: number) => (
                                                <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px] flex items-center justify-center shrink-0">
                                                            {idx + 1}
                                                        </span>
                                                        <div>
                                                            <div className="font-bold text-slate-900 line-clamp-1">{item.nama_barang}</div>
                                                            <div className="text-[10px] text-slate-500">
                                                                Sisa stok: <strong className={item.total_stok <= 5 ? 'text-rose-600' : 'text-slate-700'}>{item.total_stok} {item.satuan || 'Unit'}</strong>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="font-extrabold text-slate-900">{item.total_terjual} terjual</div>
                                                        <div className="text-[10px] text-emerald-600 font-semibold">{formatRupiah(item.total_nominal)}</div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-10 text-center text-slate-400 text-xs">
                                                Belum ada data barang terjual.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <Link
                                    href="/barang"
                                    className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-emerald-600 flex items-center justify-center gap-1"
                                >
                                    Katalog Semua Barang <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* ======================================================== */}
                {/* 4. VIEW DASHBOARD TEKNISI (SERVIS & PERBAIKAN)           */}
                {/* ======================================================== */}
                {activeTab === 'service' && (
                    <div className="space-y-6">
                        {/* 4 Kartu Metrik Servis */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                        <Laptop className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                        Total Servis
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">UNIT MASUK</h3>
                                    <div className="text-2xl font-black text-slate-900 mt-1">
                                        {displayStats.totalServis} Perangkat
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Semua riwayat servis masuk</p>
                                </div>
                                <Link href="/servis" className="flex items-center text-xs font-semibold text-blue-600 mt-4 hover:underline">
                                    Daftar Unit <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                        <Wrench className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                        Pengerjaan
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">SEDANG DIKERJAKAN</h3>
                                    <div className="text-2xl font-black text-amber-600 mt-1">
                                        {displayStats.servisDalamProses} Unit
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Perlu tindakan & diagnosis</p>
                                </div>
                                <Link href="/servis" className="flex items-center text-xs font-semibold text-amber-600 mt-4 hover:underline">
                                    Buka Pengerjaan <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                        Antrean
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">MENUNGGU / ANTRE</h3>
                                    <div className="text-2xl font-black text-purple-700 mt-1">
                                        {displayStats.servisMenunggu} Unit
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Menunggu giliran & sparepart</p>
                                </div>
                                <span className="text-xs font-medium text-slate-400 mt-4">Prioritas antrean masuk</span>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                        <CheckCircle className="w-5 h-5" />
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        Siap Diambil
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">SELESAI DIKERJAKAN</h3>
                                    <div className="text-2xl font-black text-emerald-700 mt-1">
                                        {displayStats.servisSelesai} Unit
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">Selesai & menunggu pelanggan</p>
                                </div>
                                <Link href="/servis" className="flex items-center text-xs font-semibold text-emerald-600 mt-4 hover:underline">
                                    Lihat Unit Selesai <ArrowRight className="w-3.5 h-3.5 ml-1" />
                                </Link>
                            </div>
                        </div>

                        {/* Banner Pintasan Teknisi */}
                        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-black tracking-tight">Meja Servis & Diagnosa Teknisi</h3>
                                <p className="text-xs text-blue-100 mt-1">Terima keluhan pelanggan, catat diagnosa, alokasikan sparepart, dan tentukan tarif jasa servis.</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                                <Link
                                    href="/servis"
                                    className="px-5 py-2.5 bg-white text-indigo-900 hover:bg-blue-50 rounded-xl text-xs font-extrabold shadow-sm transition flex items-center gap-2"
                                >
                                    <PlusCircle className="w-4 h-4" /> Terima Unit Servis
                                </Link>
                                <Link
                                    href="/stok?tab=semua"
                                    className="px-4 py-2.5 bg-indigo-950/60 hover:bg-indigo-950/80 text-white rounded-xl text-xs font-bold border border-indigo-400/30 transition flex items-center gap-2"
                                >
                                    <Package className="w-4 h-4" /> Cek Sparepart Stok
                                </Link>
                            </div>
                        </div>

                        {/* Antrean & Riwayat Servis Terkini */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-base">Antrean Servis & Perbaikan Terkini</h3>
                                    <p className="text-xs text-slate-500">Unit pelanggan yang tercatat di sistem perbaikan</p>
                                </div>
                                <Link href="/servis" className="text-xs font-semibold text-blue-600 hover:underline">
                                    Buka Semua Servis ({displayStats.totalServis})
                                </Link>
                            </div>

                            <div className="divide-y divide-slate-100">
                                {servisTerbaru.length > 0 ? (
                                    servisTerbaru.map((srv: any) => {
                                        const isDone = srv.status_servis === 'Selesai' || srv.status_servis === 'Diambil';
                                        const isWait = srv.status_servis === 'Menunggu';
                                        return (
                                            <div key={srv.id_servis} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="flex items-start gap-3 flex-1 min-w-0">
                                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                                        isDone ? 'bg-emerald-50 text-emerald-600' : isWait ? 'bg-purple-50 text-purple-600' : 'bg-amber-50 text-amber-600'
                                                    }`}>
                                                        <Wrench className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-bold text-slate-900 text-xs">{srv.id_servis}</span>
                                                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                                                isDone ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                                isWait ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                                                'bg-amber-50 text-amber-700 border-amber-200'
                                                            }`}>
                                                                {srv.status_servis || 'Proses'}
                                                            </span>
                                                            <span className="text-xs text-slate-400">{srv.tanggal_servis}</span>
                                                        </div>
                                                        <div className="text-xs font-semibold text-slate-800 mt-1 truncate">
                                                            Keluhan: <span className="font-normal text-slate-600">{srv.keluhan || '-'}</span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                                            Pelanggan: <strong className="text-slate-700">{srv.nama_pelanggan || 'Umum'}</strong>
                                                            {srv.tindakan && (
                                                                <span className="ml-2 text-slate-400">• Tindakan: {srv.tindakan}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                                    <div className="text-right">
                                                        <div className="text-[10px] text-slate-400 uppercase">Biaya Jasa</div>
                                                        <div className="font-bold text-slate-900 text-sm">
                                                            {formatRupiah(srv.biaya_jasa)}
                                                        </div>
                                                    </div>
                                                    <Link
                                                        href="/servis"
                                                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-bold rounded-xl transition"
                                                    >
                                                        Detail &rarr;
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="py-12 text-center text-slate-400 text-xs">
                                        Belum ada unit servis yang dicatat.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </div>

            {/* MODAL PERSETUJUAN PEMILIK */}
            {approvalModal && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                        <h3 className="font-bold text-slate-900 text-lg mb-1">
                            Keputusan Otorisasi Pembelian ({approvalModal.id_pembelian})
                        </h3>
                        <p className="text-xs text-slate-500 mb-4">
                            Supplier: <strong>{approvalModal.nama_supplier}</strong> &bull; Anggaran: <strong>{formatRupiah(approvalModal.total_pembelian)}</strong>
                        </p>
                        <form onSubmit={handleSimpanApproval} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Keputusan Pemilik</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setApprovalForm({ ...approvalForm, status: 'disetujui' })}
                                        className={`p-3 rounded-xl border text-xs font-bold text-center transition flex items-center justify-center gap-1.5 ${
                                            approvalForm.status === 'disetujui'
                                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                                : 'border-slate-200 text-slate-600'
                                        }`}
                                    >
                                        <CheckCircle2 className="w-4 h-4" /> Setujui PO
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setApprovalForm({ ...approvalForm, status: 'ditolak' })}
                                        className={`p-3 rounded-xl border text-xs font-bold text-center transition flex items-center justify-center gap-1.5 ${
                                            approvalForm.status === 'ditolak'
                                                ? 'border-rose-600 bg-rose-50 text-rose-800'
                                                : 'border-slate-200 text-slate-600'
                                        }`}
                                    >
                                        <XCircle className="w-4 h-4" /> Tolak PO
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan / Alasan Keputusan</label>
                                <textarea
                                    value={approvalForm.catatan}
                                    onChange={(e) => setApprovalForm({ ...approvalForm, catatan: e.target.value })}
                                    rows={2}
                                    placeholder="Catatan anggaran atau alasan keputusan..."
                                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setApprovalModal(null)}
                                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className={`px-5 py-2 ${approvalForm.status === 'disetujui' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'} text-white rounded-xl text-xs font-semibold shadow-xs`}
                                >
                                    Simpan Keputusan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

