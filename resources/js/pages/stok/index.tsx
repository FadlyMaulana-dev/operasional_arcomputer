import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import {
    Box,
    MapPin,
    AlertTriangle,
    Search,
    CheckCircle2,
    X,
    Plus,
    Warehouse,
    Repeat,
    ClipboardCheck,
    Check,
    AlertCircle,
    ArrowRight,
    ShieldAlert,
    Building2,
    Calendar,
    FileText
} from 'lucide-react';

interface Toko {
    id_toko: string;
    nama_toko: string;
    jenis_lokasi?: string;
    is_pusat?: boolean;
}

interface StokBarangItem {
    id_barang: string;
    barcode?: string;
    nama_barang: string;
    merek?: string;
    tipe?: string;
    satuan?: string;
    is_active: boolean;
    id_kategori?: string;
    nama_kategori?: string;
    stok_gudang: number;
    stok_toko: number;
    total_stok: number;
    stok_minimum: number;
    status_stok: string;
    stok_per_lokasi?: Record<string, number>;
}

interface StokKritisItem {
    id_barang: string;
    nama_barang: string;
    merek?: string;
    satuan?: string;
    nama_kategori?: string;
    stok_gudang: number;
    stok_toko: number;
    total_stok: number;
    stok_minimum: number;
    defisit: number;
}

interface TransferItem {
    id_transfer: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    lokasi_asal: string;
    lokasi_tujuan: string;
    jumlah_minta: number;
    jumlah_kirim: number;
    jumlah_terima: number;
    jumlah_terima_layak?: number;
    jumlah_rusak?: number;
    jumlah_kurang?: number;
    selisih: number;
    status: string; // 'Diajukan', 'Dalam Pengiriman', 'Diterima Lengkap', 'Diterima Berselisih', 'Selesai', 'Dibatalkan'
    status_selisih?: string; // 'tidak_ada', 'menunggu_penyelesaian', 'selesai'
    penyelesaian_selisih?: string;
    diselesaikan_oleh?: string;
    tanggal_selesai_selisih?: string;
    catatan?: string;
    tanggal_kirim?: string;
    tanggal_terima?: string;
    created_at: string;
}

interface OpnameItem {
    id_opname: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    lokasi: string;
    stok_sistem: number;
    stok_fisik: number;
    selisih: number;
    alasan?: string;
    status: string; // 'Menunggu Konfirmasi', 'Disesuaikan', 'Ditolak', 'Perlu Hitung Ulang'
    dikonfirmasi_oleh?: string;
    tanggal_opname: string;
    tanggal_konfirmasi?: string;
}

interface Props {
    stok_barang: StokBarangItem[];
    daftar_toko: Toko[];
    stok_kritis: StokKritisItem[];
    transfer_list: TransferItem[];
    opname_list: OpnameItem[];
    kategori_list: { id_kategori: string; nama_kategori: string }[];
    gudangPusat?: Toko;
    userRole: string;
    filters: {
        search?: string;
        kategori?: string;
        lokasi?: string;
        tab?: string;
        filter?: string;
    };
}

export default function StokIndex({
    stok_barang = [],
    daftar_toko = [],
    stok_kritis = [],
    transfer_list = [],
    opname_list = [],
    kategori_list = [],
    gudangPusat,
    userRole = 'gudang',
    filters = {}
}: Props) {
    const [currentTab, setCurrentTab] = useState<string>(filters.tab || 'semua');
    const [search, setSearch] = useState<string>(filters.search || '');
    const [selectedKategori, setSelectedKategori] = useState<string>(filters.kategori || '');
    const [selectedLokasi, setSelectedLokasi] = useState<string>(filters.lokasi || 'semua');

    // Modal Edit Batas Minimum
    const [isMinModalOpen, setIsMinModalOpen] = useState(false);
    const [selectedMinItem, setSelectedMinItem] = useState<StokBarangItem | null>(null);
    const [minForm, setMinForm] = useState({ id_barang: '', stok_minimum: 5 });

    // Modal Permintaan Transfer
    const [isTransferReqOpen, setIsTransferReqOpen] = useState(false);
    const [transferReqForm, setTransferReqForm] = useState({
        id_barang: stok_barang[0]?.id_barang || '',
        lokasi_asal: gudangPusat?.nama_toko || daftar_toko[0]?.nama_toko || '',
        lokasi_tujuan: daftar_toko[1]?.nama_toko || daftar_toko[0]?.nama_toko || '',
        jumlah_minta: 1,
        catatan: '',
    });

    // Modal Konfirmasi Pengiriman Transfer
    const [kirimModalItem, setKirimModalItem] = useState<TransferItem | null>(null);
    const [kirimForm, setKirimForm] = useState({ jumlah_kirim: 1, catatan: '' });

    // Modal Konfirmasi Penerimaan Transfer
    const [terimaModalItem, setTerimaModalItem] = useState<TransferItem | null>(null);
    const [terimaForm, setTerimaForm] = useState({
        jumlah_terima_layak: 1,
        jumlah_rusak: 0,
        jumlah_kurang: 0,
        catatan: ''
    });

    // Modal Tindak Lanjut Selisih Transfer (Khusus Pemilik)
    const [selisihModalItem, setSelisihModalItem] = useState<TransferItem | null>(null);
    const [selisihForm, setSelisihForm] = useState({
        tindakan_penyelesaian: 'Penghapusan unit rusak dalam pengiriman',
        alasan: ''
    });

    // Modal Stock Opname Fisik
    const [isOpnameModalOpen, setIsOpnameModalOpen] = useState(false);
    const [opnameForm, setOpnameForm] = useState({
        id_barang: stok_barang[0]?.id_barang || '',
        lokasi: daftar_toko[0]?.nama_toko || '',
        stok_fisik: 0,
        alasan: '',
    });

    // Modal Konfirmasi Koreksi Opname (Khusus Pemilik)
    const [opnameConfirmModal, setOpnameConfirmModal] = useState<OpnameItem | null>(null);
    const [opnameConfirmForm, setOpnameConfirmForm] = useState({ keputusan: 'setujui', catatan: '' });

    const handleTabChange = (tabName: string) => {
        setCurrentTab(tabName);
        router.get('/stok', {
            tab: tabName,
            search,
            kategori: selectedKategori,
            lokasi: selectedLokasi
        }, { preserveState: true, preserveScroll: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/stok', {
            tab: currentTab,
            search,
            kategori: selectedKategori,
            lokasi: selectedLokasi
        }, { preserveState: true });
    };

    const handleSaveMin = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/stok/minimum', minForm, {
            onSuccess: () => setIsMinModalOpen(false)
        });
    };

    const handleCreateTransferReq = (e: React.FormEvent) => {
        e.preventDefault();
        if (transferReqForm.lokasi_asal === transferReqForm.lokasi_tujuan) {
            alert('Lokasi asal dan lokasi tujuan transfer tidak boleh sama.');
            return;
        }
        router.post('/stok/transfer', transferReqForm, {
            onSuccess: () => setIsTransferReqOpen(false)
        });
    };

    const openKirimModal = (item: TransferItem) => {
        setKirimModalItem(item);
        setKirimForm({
            jumlah_kirim: item.jumlah_minta,
            catatan: ''
        });
    };

    const handleKirimTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        if (!kirimModalItem) return;
        router.post(`/stok/transfer/${kirimModalItem.id_transfer}/kirim`, kirimForm, {
            onSuccess: () => setKirimModalItem(null)
        });
    };

    const openTerimaModal = (item: TransferItem) => {
        setTerimaModalItem(item);
        setTerimaForm({
            jumlah_terima_layak: item.jumlah_kirim,
            jumlah_rusak: 0,
            jumlah_kurang: 0,
            catatan: ''
        });
    };

    const handleTerimaTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        if (!terimaModalItem) return;
        const total = Number(terimaForm.jumlah_terima_layak) + Number(terimaForm.jumlah_rusak) + Number(terimaForm.jumlah_kurang);
        if (total > terimaModalItem.jumlah_kirim) {
            alert(`Total fisik (${total}) melebihi jumlah yang dikirim (${terimaModalItem.jumlah_kirim} unit).`);
            return;
        }
        router.post(`/stok/transfer/${terimaModalItem.id_transfer}/terima`, terimaForm, {
            onSuccess: () => setTerimaModalItem(null)
        });
    };

    const handleSelesaikanSelisih = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selisihModalItem) return;
        router.post(`/stok/transfer/${selisihModalItem.id_transfer}/selesaikan-selisih`, selisihForm, {
            onSuccess: () => setSelisihModalItem(null)
        });
    };

    const handleSaveOpname = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/stok/opname', opnameForm, {
            onSuccess: () => setIsOpnameModalOpen(false)
        });
    };

    const handleKonfirmasiOpname = (e: React.FormEvent) => {
        e.preventDefault();
        if (!opnameConfirmModal) return;
        router.post(`/stok/opname/${opnameConfirmModal.id_opname}/konfirmasi`, opnameConfirmForm, {
            onSuccess: () => setOpnameConfirmModal(null)
        });
    };

    const getTransferBadge = (status: string, statusSelisih?: string) => {
        if (status === 'Diterima Berselisih' || statusSelisih === 'menunggu_penyelesaian') {
            return { label: 'Diterima Berselisih', color: 'bg-rose-50 text-rose-700 border-rose-200' };
        }
        switch (status) {
            case 'Diajukan':
                return { label: 'Diajukan (Belum Kirim)', color: 'bg-slate-100 text-slate-700 border-slate-200' };
            case 'Dalam Pengiriman':
                return { label: 'Dalam Pengiriman', color: 'bg-blue-50 text-blue-700 border-blue-200' };
            case 'Diterima Lengkap':
            case 'Selesai':
                return { label: 'Selesai', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
            default:
                return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
        }
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'AR Computer', href: '/dashboard' }, { title: 'Persediaan & Stok', href: '/stok' }]}>
            <Head title="Manajemen Stok & Persediaan Multi-Lokasi" />

            <div className="flex flex-col gap-6 p-6 md:p-8 bg-slate-50/70 min-h-[calc(100vh-4rem)]">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
                                <Warehouse className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                    Persediaan & Stok Multi-Lokasi
                                </h1>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Sumber saldo bersama per cabang ({gudangPusat?.nama_toko || 'Pusat'}), peringatan batas minimum, transfer antarlokasi, dan opname fisik.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setIsTransferReqOpen(true)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                        >
                            <Repeat className="w-4 h-4 text-blue-600" /> Permintaan Transfer
                        </button>
                        <button
                            onClick={() => setIsOpnameModalOpen(true)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs transition"
                        >
                            <ClipboardCheck className="w-4 h-4" /> Catat Stock Opname
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center border-b border-slate-200 gap-1 overflow-x-auto bg-white px-3 rounded-xl shadow-xs">
                    <button
                        onClick={() => handleTabChange('semua')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'semua'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Box className="w-4 h-4" /> Stok Multi-Lokasi ({stok_barang.length})
                    </button>

                    <button
                        onClick={() => handleTabChange('kritis')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'kritis'
                                ? 'border-amber-600 text-amber-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <AlertTriangle className="w-4 h-4 text-amber-600" /> Peringatan Stok Minimum
                        {stok_kritis.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                                {stok_kritis.length}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => handleTabChange('transfer')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'transfer'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Repeat className="w-4 h-4 text-indigo-600" /> Transfer Antarlokasi
                    </button>

                    <button
                        onClick={() => handleTabChange('opname')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'opname'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <ClipboardCheck className="w-4 h-4 text-emerald-600" /> Stock Opname & Koreksi
                    </button>
                </div>

                {/* TAB 1: STOK MULTI-LOKASI */}
                {currentTab === 'semua' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                                <form onSubmit={handleSearch} className="relative w-full md:w-80">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        placeholder="Cari barcode, nama barang, tipe..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </form>
                                <div className="text-xs text-slate-500">
                                    Saldo terpisah per lokasi. Angka stok tidak diedit manual langsung dari master barang.
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID / Barcode</th>
                                            <th className="px-5 py-3.5">Nama Barang</th>
                                            <th className="px-5 py-3.5">Kategori</th>
                                            {daftar_toko.map(toko => (
                                                <th key={toko.id_toko} className="px-5 py-3.5 text-center">
                                                    {toko.nama_toko} {toko.is_pusat ? '(Pusat)' : ''}
                                                </th>
                                            ))}
                                            <th className="px-5 py-3.5 text-center">Total Stok</th>
                                            <th className="px-5 py-3.5 text-center">Batas Min.</th>
                                            <th className="px-5 py-3.5 text-center">Status</th>
                                            <th className="px-5 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {stok_barang.map((b) => (
                                            <tr key={b.id_barang} className="hover:bg-slate-50/60 transition">
                                                <td className="px-5 py-3.5 font-mono text-slate-600 font-bold">
                                                    {b.barcode || b.id_barang}
                                                </td>
                                                <td className="px-5 py-3.5 font-bold text-slate-900">
                                                    {b.nama_barang}
                                                    {b.merek && <span className="text-[10px] text-slate-400 font-normal block">{b.merek} {b.tipe}</span>}
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-600">{b.nama_kategori || '-'}</td>
                                                {daftar_toko.map(toko => {
                                                    const qty = b.stok_per_lokasi?.[toko.id_toko] ?? 0;
                                                    return (
                                                        <td key={toko.id_toko} className="px-5 py-3.5 text-center font-bold text-slate-800">
                                                            {qty} {b.satuan || 'Pcs'}
                                                        </td>
                                                    );
                                                })}
                                                <td className="px-5 py-3.5 text-center font-black text-slate-900 text-sm">
                                                    {b.total_stok} {b.satuan || 'Pcs'}
                                                </td>
                                                <td className="px-5 py-3.5 text-center font-semibold text-slate-600">
                                                    {b.stok_minimum}
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                        b.status_stok === 'Kritis'
                                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                    }`}>
                                                        {b.status_stok}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        onClick={() => {
                                                            setSelectedMinItem(b);
                                                            setMinForm({ id_barang: b.id_barang, stok_minimum: b.stok_minimum });
                                                            setIsMinModalOpen(true);
                                                        }}
                                                        className="px-2.5 py-1 text-blue-600 hover:text-blue-800 bg-blue-50 rounded-lg font-bold hover:bg-blue-100 transition"
                                                    >
                                                        Atur Min
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: PERINGATAN STOK MINIMUM */}
                {currentTab === 'kritis' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-amber-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                                    <div>
                                        <h2 className="font-bold text-slate-900 text-sm">Daftar Barang Mencapai Batas Minimum</h2>
                                        <p className="text-xs text-slate-500">Barang dengan total stok &le; batas minimum stok yang memerlukan pengadaan segera.</p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full">
                                    {stok_kritis.length} Item Kritis
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID Barang</th>
                                            <th className="px-5 py-3.5">Nama Barang</th>
                                            <th className="px-5 py-3.5">Kategori</th>
                                            <th className="px-5 py-3.5 text-center">Batas Minimum</th>
                                            <th className="px-5 py-3.5 text-center">Total Stok Tersedia</th>
                                            <th className="px-5 py-3.5 text-center">Defisit Unit</th>
                                            <th className="px-5 py-3.5 text-right">Tindakan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {stok_kritis.map((k) => (
                                            <tr key={k.id_barang} className="hover:bg-amber-50/20 transition">
                                                <td className="px-5 py-3.5 font-mono text-slate-600">{k.id_barang}</td>
                                                <td className="px-5 py-3.5 font-bold text-slate-900">{k.nama_barang}</td>
                                                <td className="px-5 py-3.5 text-slate-600">{k.nama_kategori}</td>
                                                <td className="px-5 py-3.5 text-center font-bold text-slate-700">{k.stok_minimum}</td>
                                                <td className="px-5 py-3.5 text-center font-black text-rose-600 text-sm">
                                                    {k.total_stok} {k.satuan || 'Pcs'}
                                                </td>
                                                <td className="px-5 py-3.5 text-center font-extrabold text-amber-700">
                                                    {k.defisit} Unit
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        onClick={() => router.get('/pengadaan?tab=pengajuan')}
                                                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition"
                                                    >
                                                        + Ajukan Pengadaan
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {stok_kritis.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                                    Semua stok barang dalam kondisi aman.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: TRANSFER BARANG ANTARLOKASI */}
                {currentTab === 'transfer' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-900 text-sm">Riwayat Transfer Antarlokasi</h2>
                                    <p className="text-xs text-slate-500">
                                        Satu nomor transfer digunakan untuk pengiriman & penerimaan. Stok asal dipotong saat dikirim, stok tujuan ditambah saat diterima layak.
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID Transfer</th>
                                            <th className="px-5 py-3.5">Barang</th>
                                            <th className="px-5 py-3.5">Rute Lokasi</th>
                                            <th className="px-5 py-3.5 text-center">Diminta</th>
                                            <th className="px-5 py-3.5 text-center">Dikirim</th>
                                            <th className="px-5 py-3.5 text-center">Diterima Layak</th>
                                            <th className="px-5 py-3.5 text-center">Rusak / Hilang</th>
                                            <th className="px-5 py-3.5 text-center">Status</th>
                                            <th className="px-5 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {transfer_list.map((t) => {
                                            const badge = getTransferBadge(t.status, t.status_selisih);
                                            const isSelisih = t.status === 'Diterima Berselisih' || t.status_selisih === 'menunggu_penyelesaian';
                                            return (
                                                <tr key={t.id_transfer} className="hover:bg-slate-50/60 transition">
                                                    <td className="px-5 py-3.5 font-mono font-bold text-indigo-700">
                                                        {t.id_transfer}
                                                    </td>
                                                    <td className="px-5 py-3.5 font-bold text-slate-900">
                                                        {t.nama_barang}
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <span className="text-slate-800 font-medium">{t.lokasi_asal}</span> &rarr; <span className="text-blue-700 font-semibold">{t.lokasi_tujuan}</span>
                                                    </td>
                                                    <td className="px-5 py-3.5 text-center font-bold text-slate-800">
                                                        {t.jumlah_minta}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-center font-bold text-indigo-700">
                                                        {t.jumlah_kirim}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-center font-bold text-emerald-700">
                                                        {t.jumlah_terima_layak ?? t.jumlah_terima}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-center">
                                                        {t.selisih > 0 ? (
                                                            <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                                                {t.selisih} Unit
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-400">0</span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-center">
                                                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${badge.color}`}>
                                                            {badge.label}
                                                        </span>
                                                        {t.penyelesaian_selisih && (
                                                            <div className="text-[10px] text-slate-500 mt-1 max-w-xs">{t.penyelesaian_selisih}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-right space-x-1.5">
                                                        {t.status === 'Diajukan' && (
                                                            <button
                                                                onClick={() => openKirimModal(t)}
                                                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition"
                                                            >
                                                                Kirim
                                                            </button>
                                                        )}
                                                        {t.status === 'Dalam Pengiriman' && (
                                                            <button
                                                                onClick={() => openTerimaModal(t)}
                                                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs transition"
                                                            >
                                                                Konfirmasi Terima
                                                            </button>
                                                        )}
                                                        {isSelisih && (
                                                            userRole === 'pemilik' ? (
                                                                <button
                                                                    onClick={() => {
                                                                        setSelisihModalItem(t);
                                                                        setSelisihForm({ tindakan_penyelesaian: 'Penghapusan unit rusak/kurang', alasan: '' });
                                                                    }}
                                                                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold shadow-xs transition"
                                                                >
                                                                    Tindak Lanjut Selisih
                                                                </button>
                                                            ) : (
                                                                <span className="text-[10px] text-amber-700 font-bold italic">
                                                                    Menunggu Otorisasi Pemilik
                                                                </span>
                                                            )
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {transfer_list.length === 0 && (
                                            <tr>
                                                <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                                                    Belum ada riwayat transfer barang antarlokasi.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: STOCK OPNAME & KOREKSI FISIK */}
                {currentTab === 'opname' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-900 text-sm">Penghitungan Stock Opname & Koreksi Stok</h2>
                                    <p className="text-xs text-slate-500">
                                        Stok fisik dihitung terhadap acuan sistem. Koreksi hanya dapat diotorisasi oleh <strong>Pemilik</strong> dengan alasan jelas.
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID Opname & Waktu</th>
                                            <th className="px-5 py-3.5">Barang</th>
                                            <th className="px-5 py-3.5">Lokasi</th>
                                            <th className="px-5 py-3.5 text-center">Acuan Sistem</th>
                                            <th className="px-5 py-3.5 text-center font-bold">Stok Fisik</th>
                                            <th className="px-5 py-3.5 text-center">Selisih</th>
                                            <th className="px-5 py-3.5">Alasan Perhitungan</th>
                                            <th className="px-5 py-3.5 text-center">Status</th>
                                            <th className="px-5 py-3.5 text-right">Otorisasi Pemilik</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {opname_list.map((o) => (
                                            <tr key={o.id_opname} className="hover:bg-slate-50/60 transition">
                                                <td className="px-5 py-3.5 font-mono font-bold text-indigo-700">
                                                    {o.id_opname}
                                                    <div className="text-[10px] text-slate-400 font-normal">
                                                        {o.tanggal_opname}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 font-bold text-slate-900">{o.nama_barang}</td>
                                                <td className="px-5 py-3.5 font-semibold text-slate-700">{o.lokasi}</td>
                                                <td className="px-5 py-3.5 text-center font-semibold text-slate-600">{o.stok_sistem}</td>
                                                <td className="px-5 py-3.5 text-center font-black text-slate-900 text-sm">{o.stok_fisik} {o.satuan || 'Pcs'}</td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-black ${
                                                        o.selisih === 0 ? 'bg-slate-100 text-slate-700' :
                                                        o.selisih > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                                    }`}>
                                                        {o.selisih > 0 ? `+${o.selisih}` : o.selisih}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-600 max-w-xs">{o.alasan || '-'}</td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                        o.status === 'Menunggu Konfirmasi' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                                        o.status === 'Disesuaikan' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                                        o.status === 'Perlu Hitung Ulang' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                                                        'bg-slate-100 text-slate-700 border-slate-200'
                                                    }`}>
                                                        {o.status}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    {o.status === 'Menunggu Konfirmasi' ? (
                                                        userRole === 'pemilik' ? (
                                                            <button
                                                                onClick={() => {
                                                                    setOpnameConfirmModal(o);
                                                                    setOpnameConfirmForm({ keputusan: 'setujui', catatan: '' });
                                                                }}
                                                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs transition"
                                                            >
                                                                Konfirmasi Koreksi
                                                            </button>
                                                        ) : (
                                                            <span className="text-[11px] text-amber-700 font-bold italic">
                                                                Menunggu Otorisasi Pemilik
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span className="text-[11px] text-slate-400">
                                                            {o.dikonfirmasi_oleh ? `Oleh: ${o.dikonfirmasi_oleh}` : '-'}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {opname_list.length === 0 && (
                                            <tr>
                                                <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                                                    Belum ada catatan stock opname fisik.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL 1: ATUR BATAS MINIMUM */}
                {isMinModalOpen && selectedMinItem && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-base mb-1">Atur Batas Stok Minimum</h3>
                            <p className="text-xs text-slate-500 mb-4">{selectedMinItem.nama_barang}</p>

                            <form onSubmit={handleSaveMin} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Batas Minimum</label>
                                    <input
                                        type="number"
                                        value={minForm.stok_minimum}
                                        onChange={(e) => setMinForm({ ...minForm, stok_minimum: Number(e.target.value) })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        min="0"
                                        required
                                    />
                                    <span className="text-[10px] text-slate-400 mt-1 block">
                                        Peringatan restock akan aktif jika total stok &le; angka ini.
                                    </span>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsMinModalOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Simpan Batas
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 2: PERMINTAAN TRANSFER BARANG */}
                {isTransferReqOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">Permintaan Transfer Antarlokasi</h3>
                            <p className="text-xs text-slate-500 mb-4">Pengiriman mengurangi stok asal, penerimaan menambah stok tujuan.</p>

                            <form onSubmit={handleCreateTransferReq} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Barang</label>
                                    <select
                                        value={transferReqForm.id_barang}
                                        onChange={(e) => setTransferReqForm({ ...transferReqForm, id_barang: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        required
                                    >
                                        {stok_barang.map(b => (
                                            <option key={b.id_barang} value={b.id_barang}>
                                                {b.nama_barang} (Total Stok: {b.total_stok})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Asal</label>
                                        <select
                                            value={transferReqForm.lokasi_asal}
                                            onChange={(e) => setTransferReqForm({ ...transferReqForm, lokasi_asal: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            {daftar_toko.map(t => (
                                                <option key={t.id_toko} value={t.nama_toko}>{t.nama_toko} {t.is_pusat ? '(Pusat)' : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Tujuan</label>
                                        <select
                                            value={transferReqForm.lokasi_tujuan}
                                            onChange={(e) => setTransferReqForm({ ...transferReqForm, lokasi_tujuan: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            {daftar_toko.map(t => (
                                                <option key={t.id_toko} value={t.nama_toko}>{t.nama_toko} {t.is_pusat ? '(Pusat)' : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Unit yang Diminta</label>
                                    <input
                                        type="number"
                                        value={transferReqForm.jumlah_minta}
                                        onChange={(e) => setTransferReqForm({ ...transferReqForm, jumlah_minta: Number(e.target.value) })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        min="1"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
                                    <textarea
                                        value={transferReqForm.catatan}
                                        onChange={(e) => setTransferReqForm({ ...transferReqForm, catatan: e.target.value })}
                                        rows={2}
                                        placeholder="Kebutuhan display atau servis..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsTransferReqOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Ajukan Transfer
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 3: KIRIM TRANSFER */}
                {kirimModalItem && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-base mb-1">Konfirmasi Pengiriman ({kirimModalItem.id_transfer})</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                {kirimModalItem.nama_barang} &bull; Asal: {kirimModalItem.lokasi_asal}
                            </p>

                            <form onSubmit={handleKirimTransfer} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Unit Dikirim</label>
                                    <input
                                        type="number"
                                        value={kirimForm.jumlah_kirim}
                                        onChange={(e) => setKirimForm({ ...kirimForm, jumlah_kirim: Number(e.target.value) })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        max={kirimModalItem.jumlah_minta}
                                        min="1"
                                        required
                                    />
                                    <span className="text-[10px] text-slate-400 mt-1 block">
                                        Stok lokasi asal akan langsung dipotong secara atomik saat konfirmasi pengiriman.
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan / Ekspedisi</label>
                                    <input
                                        type="text"
                                        value={kirimForm.catatan}
                                        onChange={(e) => setKirimForm({ ...kirimForm, catatan: e.target.value })}
                                        placeholder="Nama kurir atau kendaraan..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setKirimModalItem(null)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Konfirmasi Pengiriman
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 4: TERIMA TRANSFER (LAYAK, RUSAK, KURANG) */}
                {terimaModalItem && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-base mb-1">Konfirmasi Penerimaan ({terimaModalItem.id_transfer})</h3>
                            <p className="text-xs text-slate-500 mb-3">
                                {terimaModalItem.nama_barang} &bull; Dikirim: <strong>{terimaModalItem.jumlah_kirim} unit</strong>
                            </p>

                            <form onSubmit={handleTerimaTransfer} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-emerald-800 mb-1">Jumlah Diterima Layak (Stok Tujuan +)</label>
                                    <input
                                        type="number"
                                        value={terimaForm.jumlah_terima_layak}
                                        onChange={(e) => {
                                            const layak = Number(e.target.value);
                                            const sisa = Math.max(0, terimaModalItem.jumlah_kirim - layak);
                                            setTerimaForm({
                                                ...terimaForm,
                                                jumlah_terima_layak: layak,
                                                jumlah_kurang: sisa
                                            });
                                        }}
                                        className="w-full px-3.5 py-2 border border-emerald-300 bg-emerald-50/30 rounded-xl text-xs"
                                        max={terimaModalItem.jumlah_kirim}
                                        min="0"
                                        required
                                    />
                                    <span className="text-[10px] text-slate-500 mt-1 block">
                                        Hanya barang diterima layak yang menambah stok lokasi tujuan.
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-rose-800 mb-1">Barang Rusak di Perjalanan</label>
                                        <input
                                            type="number"
                                            value={terimaForm.jumlah_rusak}
                                            onChange={(e) => setTerimaForm({ ...terimaForm, jumlah_rusak: Number(e.target.value) })}
                                            className="w-full px-3 py-1.5 border border-rose-300 bg-rose-50/30 rounded-xl text-xs"
                                            min="0"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-amber-800 mb-1">Barang Belum Diterima / Hilang</label>
                                        <input
                                            type="number"
                                            value={terimaForm.jumlah_kurang}
                                            onChange={(e) => setTerimaForm({ ...terimaForm, jumlah_kurang: Number(e.target.value) })}
                                            className="w-full px-3 py-1.5 border border-amber-300 bg-amber-50/30 rounded-xl text-xs"
                                            min="0"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Pemeriksaan Fisik</label>
                                    <input
                                        type="text"
                                        value={terimaForm.catatan}
                                        onChange={(e) => setTerimaForm({ ...terimaForm, catatan: e.target.value })}
                                        placeholder="Kondisi dus, segel, nomor resi..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setTerimaModalItem(null)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Konfirmasi Terima
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 5: TINDAK LANJUT SELISIH TRANSFER (KHUSUS PEMILIK) */}
                {selisihModalItem && userRole === 'pemilik' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                Tindak Lanjut Selisih Transfer ({selisihModalItem.id_transfer})
                            </h3>
                            <p className="text-xs text-slate-500 mb-4">
                                {selisihModalItem.nama_barang} &bull; Selisih belum dipertanggungjawabkan: <strong className="text-rose-600">{selisihModalItem.selisih} unit</strong>
                            </p>

                            <form onSubmit={handleSelesaikanSelisih} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tindakan Penyelesaian</label>
                                    <select
                                        value={selisihForm.tindakan_penyelesaian}
                                        onChange={(e) => setSelisihForm({ ...selisihForm, tindakan_penyelesaian: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                    >
                                        <option value="Penghapusan unit rusak dalam pengiriman (Beban Toko)">Penghapusan unit rusak dalam pengiriman (Beban Toko)</option>
                                        <option value="Klaim ganti rugi ekspedisi/kurir">Klaim ganti rugi ekspedisi / kurir</option>
                                        <option value="Investigasi kehilangan internal">Investigasi kehilangan internal</option>
                                        <option value="Kompensasi oleh pihak pengirim">Kompensasi oleh pihak pengirim</option>
                                    </select>
                                    <span className="text-[10px] text-slate-400 mt-1 block">
                                        Barang rusak atau hilang tidak dikembalikan ke stok fisik secara otomatis.
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan & Rekomendasi Pemilik</label>
                                    <textarea
                                        value={selisihForm.alasan}
                                        onChange={(e) => setSelisihForm({ ...selisihForm, alasan: e.target.value })}
                                        rows={2}
                                        placeholder="Berikan alasan penyelesaian dan instruksi tindak lanjut..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setSelisihModalItem(null)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
                                    >
                                        Tetapkan Penyelesaian
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 6: PENCATATAN STOCK OPNAME FISIK */}
                {isOpnameModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">Pencatatan Stock Opname Fisik</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Masukkan jumlah fisik aktual di rak/gudang. Sistem akan menyimpan acuan dan selisih secara otomatis.
                            </p>

                            <form onSubmit={handleSaveOpname} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Barang</label>
                                    <select
                                        value={opnameForm.id_barang}
                                        onChange={(e) => setOpnameForm({ ...opnameForm, id_barang: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        required
                                    >
                                        {stok_barang.map(b => (
                                            <option key={b.id_barang} value={b.id_barang}>
                                                {b.nama_barang} ({b.id_barang})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penghitungan</label>
                                    <select
                                        value={opnameForm.lokasi}
                                        onChange={(e) => setOpnameForm({ ...opnameForm, lokasi: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        required
                                    >
                                        {daftar_toko.map(t => (
                                            <option key={t.id_toko} value={t.nama_toko}>{t.nama_toko} {t.is_pusat ? '(Pusat)' : ''}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Fisik Terhitung</label>
                                    <input
                                        type="number"
                                        value={opnameForm.stok_fisik}
                                        onChange={(e) => setOpnameForm({ ...opnameForm, stok_fisik: Number(e.target.value) })}
                                        min="0"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                    <span className="text-[10px] text-slate-400 mt-1 block">
                                        Stok fisik harus berupa bilangan bulat tidak negatif (&ge; 0).
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan Penghitungan / Koreksi</label>
                                    <textarea
                                        value={opnameForm.alasan}
                                        onChange={(e) => setOpnameForm({ ...opnameForm, alasan: e.target.value })}
                                        rows={2}
                                        placeholder="Opname rutin bulanan, selisih barcode, barang rusak..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsOpnameModalOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Simpan Hasil Opname
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 7: KONFIRMASI KOREKSI STOCK OPNAME (KHUSUS PEMILIK) */}
                {opnameConfirmModal && userRole === 'pemilik' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                Otorisasi Koreksi Opname ({opnameConfirmModal.id_opname})
                            </h3>
                            <p className="text-xs text-slate-500 mb-3">
                                {opnameConfirmModal.nama_barang} &bull; Lokasi: <strong>{opnameConfirmModal.lokasi}</strong>
                            </p>

                            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 mb-4 border border-slate-200">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Stok Acuan Sistem:</span>
                                    <span className="font-semibold text-slate-800">{opnameConfirmModal.stok_sistem}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Stok Fisik Dihitung:</span>
                                    <span className="font-black text-slate-900">{opnameConfirmModal.stok_fisik}</span>
                                </div>
                                <div className="flex justify-between pt-1 border-t border-slate-200">
                                    <span className="text-slate-600 font-bold">Penyesuaian (Selisih):</span>
                                    <span className={`font-black ${opnameConfirmModal.selisih >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                        {opnameConfirmModal.selisih >= 0 ? `+${opnameConfirmModal.selisih}` : opnameConfirmModal.selisih} Unit
                                    </span>
                                </div>
                            </div>

                            <form onSubmit={handleKonfirmasiOpname} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Keputusan Koreksi</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setOpnameConfirmForm({ ...opnameConfirmForm, keputusan: 'setujui' })}
                                            className={`p-2.5 rounded-xl border text-xs font-bold text-center transition ${
                                                opnameConfirmForm.keputusan === 'setujui'
                                                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            ✓ Setujui Koreksi
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setOpnameConfirmForm({ ...opnameConfirmForm, keputusan: 'tolak' })}
                                            className={`p-2.5 rounded-xl border text-xs font-bold text-center transition ${
                                                opnameConfirmForm.keputusan === 'tolak'
                                                    ? 'border-rose-600 bg-rose-50 text-rose-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            ✕ Tolak Koreksi
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan / Catatan Otorisasi Pemilik</label>
                                    <textarea
                                        value={opnameConfirmForm.catatan}
                                        onChange={(e) => setOpnameConfirmForm({ ...opnameConfirmForm, catatan: e.target.value })}
                                        rows={2}
                                        placeholder="Verifikasi fisik disetujui..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setOpnameConfirmModal(null)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className={`px-5 py-2 ${opnameConfirmForm.keputusan === 'setujui' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'} text-white rounded-xl text-xs font-bold shadow-xs`}
                                    >
                                        Simpan Otorisasi
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
