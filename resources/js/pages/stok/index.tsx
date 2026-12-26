import { Head, router, useForm } from '@inertiajs/react';
import {
    Check, X, MessageSquareText,
    Box,
    AlertTriangle,
    Search,
    Warehouse,
    Repeat,
    ClipboardCheck,
    Building2,
} from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DistribusiInternal  } from '@/components/distribusi-internal';
import type {Distribution} from '@/components/distribusi-internal';
import { DetailTransfer, SampahSurat   } from '@/components/surat-jalan';
import type {Pengiriman, Sampah} from '@/components/surat-jalan';

interface Toko {
    id_toko: string;
    nama_toko: string;
    jenis_lokasi?: string;
    is_pusat?: boolean;
}

interface PersediaanLokasiBrief {
    id_lokasi: string;
    id_cabang: string;
    kode_lokasi: string;
    nama_lokasi: string;
    jumlah_stok: number;
}

interface LokasiPenyimpananOption {
    id_lokasi: string;
    id_cabang: string;
    kode_lokasi: string;
    nama_lokasi: string;
    nama_cabang: string;
    cabang_is_pusat?: boolean;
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
    persediaan_lokasi?: PersediaanLokasiBrief[];
    batas_minimum_cabang?: Record<string, number>;
}

interface TransferItem {
    id_cabang_asal?: string;
    id_cabang_tujuan?: string;
    id_lokasi_asal: string;
    id_lokasi_tujuan: string;
    rak_asal?: Pick<PersediaanLokasiBrief, 'id_lokasi' | 'kode_lokasi' | 'jumlah_stok'>[];
    rak_tujuan?: Record<string, string>;
    id_transfer: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    nama_lokasi_asal_fisik?: string;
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
    id_lokasi?: string;
    id_cabang_fisik?: string;
    nama_lokasi_fisik?: string;
    periode?: string;
    stok_sistem: number;
    stok_fisik: number;
    selisih: number;
    hasil_penelusuran?: string;
    alasan?: string;
    status: string; // 'Menunggu Konfirmasi', 'Disesuaikan', 'Ditolak', 'Perlu Hitung Ulang'
    status_tampilan: string;
    id_koreksi?: string;
    status_koreksi?: string;
    dikonfirmasi_oleh?: string;
    tanggal_opname: string;
    tanggal_konfirmasi?: string;
}

interface PengajuanAktif {
    id_barang: string;
    id_cabang_pemohon: string;
    id_pengajuan: string;
    status: string;
    id_pembelian: string | null;
    id_transfer: string | null;
}

interface Props {
    pengajuanAktif: PengajuanAktif[];
    terpenuhiTerakhir: Pick<PengajuanAktif, 'id_barang' | 'id_cabang_pemohon' | 'id_pengajuan'>[];
    stok_barang: StokBarangItem[];
    daftar_toko: Toko[];
    userBranch?: string;
    tokoTransfer: Toko[];
    rakTransfer: LokasiPenyimpananOption[];
    daftar_lokasi_penyimpanan?: LokasiPenyimpananOption[];
    transfer_list: TransferItem[];
    distribusiList: Distribution[];
    distribusiKey: string;
    pengiriman: Record<string, Pengiriman[]>;
    sampahSurat: Sampah[];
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

function quantity(value: number, unit?: string, signed = false) {
    return (signed && value > 0 ? '+' : '') + Number(value).toLocaleString('id-ID') + ' ' + (unit || 'unit');
}

export default function StokIndex({
    pengajuanAktif = [],
    terpenuhiTerakhir = [],
    stok_barang = [],
    daftar_toko = [], userBranch, tokoTransfer = [], rakTransfer = [],
    daftar_lokasi_penyimpanan = [],

    transfer_list = [],
    distribusiList = [],
    distribusiKey,
    pengiriman = {},
    sampahSurat = [],
    opname_list = [],
    userRole = '',
    filters = {}
}: Props) {
    const canRecord = userRole === 'admin' || userRole === 'pemilik' || userRole === 'gudang';
    const [currentTab, setCurrentTab] = useState<string>(filters.tab || 'semua');
    const [branchByTab, setBranchByTab] = useState<Record<string, string>>({});
    const branches = currentTab === 'transfer' ? tokoTransfer : daftar_toko;
    const review = userRole === 'pemilik' && ['transfer', 'opname'].includes(currentTab);
    const pendingBranch = currentTab === 'transfer' ? transfer_list[0]?.id_cabang_asal : opname_list[0]?.id_cabang_fisik;
    const activeBranch = branches.find(t => t.id_toko === branchByTab[currentTab])
        ?? branches.find(t => t.id_toko === (review ? pendingBranch : userBranch))
        ?? branches[0];
    const visibleBranches = activeBranch ? [activeBranch] : [];
    const criticalCount = daftar_toko.reduce((count, t) => count + stok_barang.filter(b => b.is_active &&
        Number(b.stok_per_lokasi?.[t.id_toko] ?? 0) <= Number(b.batas_minimum_cabang?.[t.id_toko] ?? b.stok_minimum ?? 5)
    ).length, 0);
    const [search, setSearch] = useState<string>(filters.search || '');
    const [selectedKategori] = useState<string>(filters.kategori || '');
    const [selectedLokasi] = useState<string>(filters.lokasi || 'semua');

    // Modal Edit Batas Minimum
    const [isMinModalOpen, setIsMinModalOpen] = useState(false);
    const [selectedMinItem, setSelectedMinItem] = useState<StokBarangItem | null>(null);
    const [minForm, setMinForm] = useState({ id_barang: '', id_cabang: '', stok_minimum: 5 });

    // Modal Permintaan Transfer
    const [isTransferReqOpen, setIsTransferReqOpen] = useState(false);
    const defaultOrigin = daftar_lokasi_penyimpanan.find(l => l.cabang_is_pusat && l.kode_lokasi.endsWith('-GDG'))
        ?? daftar_lokasi_penyimpanan[0];
    const sources = rakTransfer.filter(l => l.id_cabang !== userBranch);
    const defaultDestination = userBranch ? defaultOrigin : rakTransfer.find(l => l.id_cabang !== defaultOrigin?.id_cabang);
    const [transferReqForm, setTransferReqForm] = useState({
        id_barang: stok_barang[0]?.id_barang || '',
        id_lokasi_asal: (userBranch ? sources[0] : defaultOrigin)?.id_lokasi || '',
        id_lokasi_tujuan: defaultDestination?.id_lokasi || '',
        jumlah_minta: 1,
        catatan: '',
    });

    const transferProduct = stok_barang.find(b => b.id_barang === transferReqForm.id_barang);
    const stockAt = (id: string) => transferProduct?.persediaan_lokasi?.find(l => l.id_lokasi === id)?.jumlah_stok ?? 0;
    const origin = sources.find(l => l.id_lokasi === transferReqForm.id_lokasi_asal);
    const destination = rakTransfer.find(l => l.id_lokasi === transferReqForm.id_lokasi_tujuan);

    // Modal Konfirmasi Pengiriman Transfer
    const [kirimModalItem, setKirimModalItem] = useState<TransferItem | null>(null);
    const [detailTransfer, setDetailTransfer] = useState<string | null>(null);
    const [kirimError, setKirimError] = useState('');
    const [sending, setSending] = useState(false);
    const [kirimForm, setKirimForm] = useState({ jumlah_kirim: 1, kurir: '', catatan: '', id_lokasi_asal: '', id_lokasi_tujuan: '' });
    const available = kirimModalItem?.rak_asal?.find(r => r.id_lokasi === kirimForm.id_lokasi_asal)?.jumlah_stok ?? 0;
    const maxSend = kirimModalItem ? Math.min(available, kirimModalItem.jumlah_minta - kirimModalItem.jumlah_kirim) : 0;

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
        lokasi: defaultOrigin?.nama_cabang || '',
        id_lokasi: defaultOrigin?.id_lokasi || '',
        periode: new Date().toISOString().slice(0, 7),
        hitung_ulang: '',
        stok_fisik: 0,
        hasil_penelusuran: '',
        alasan: '',
    });
    const [periodType, setPeriodType] = useState('month');
    const countedStock = Number(stok_barang.find(b => b.id_barang === opnameForm.id_barang)
        ?.persediaan_lokasi?.find(l => l.id_lokasi === opnameForm.id_lokasi)?.jumlah_stok ?? 0);

    // Modal Konfirmasi Koreksi Opname (Khusus Pemilik)
    const [opnameConfirmModal, setOpnameConfirmModal] = useState<OpnameItem | null>(null);
    const [opnameConfirmForm, setOpnameConfirmForm] = useState({ keputusan: 'setujui', catatan: '' });

    const handleTabChange = (tabName: string) => {
        setCurrentTab(tabName);
        router.get('/stok', {
            tab: tabName,
            search: tabName === 'distribusi' ? '' : search,
            kategori: tabName === 'distribusi' ? '' : selectedKategori,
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

        if (!origin || !destination || origin.id_cabang === destination.id_cabang) {
            alert('Lokasi asal dan lokasi tujuan transfer tidak boleh sama.');

            return;
        }

        router.post('/stok/transfer', { ...transferReqForm, lokasi_asal: origin.nama_cabang, lokasi_tujuan: destination.nama_cabang }, {
            onSuccess: () => setIsTransferReqOpen(false)
        });
    };

    const openKirimModal = (item: TransferItem) => {
        setKirimError('');
        setKirimModalItem(item);
        const remaining = item.jumlah_minta - item.jumlah_kirim;
        const source = item.rak_asal?.find(r => r.id_lokasi === item.id_lokasi_asal && r.jumlah_stok >= remaining)
            ?? item.rak_asal?.[0];
        const targets = Object.keys(item.rak_tujuan ?? {});
        setKirimForm({
            id_lokasi_asal: source?.id_lokasi ?? '',
            id_lokasi_tujuan: targets.includes(item.id_lokasi_tujuan) ? item.id_lokasi_tujuan : targets[0] ?? '',
            jumlah_kirim: Math.min(remaining, source?.jumlah_stok ?? 0),
            kurir: '',
            catatan: ''
        });
    };

    const handleKirimTransfer = (e: React.FormEvent) => {
        e.preventDefault();

        if (!kirimModalItem || sending || !kirimForm.id_lokasi_tujuan || kirimForm.jumlah_kirim < 1 || kirimForm.jumlah_kirim > maxSend) {
            return;
        }

        setSending(true);
        router.post(`/stok/transfer/${kirimModalItem.id_transfer}/kirim`, {
            ...kirimForm, terkirim_sebelumnya: kirimModalItem.jumlah_kirim,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setKirimModalItem(null);
                setDetailTransfer(kirimModalItem.id_transfer);
            },
            onError: (errors) => setKirimError(String(Object.values(errors)[0])),
            onFinish: () => setSending(false),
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

        if (!terimaModalItem) {
            return;
        }

        const total = Number(terimaForm.jumlah_terima_layak) + Number(terimaForm.jumlah_rusak) + Number(terimaForm.jumlah_kurang);

        if (total > terimaModalItem.jumlah_kirim) {
            alert(`Total fisik (${total}) melebihi jumlah yang dikirim (${terimaModalItem.jumlah_kirim} unit).`);

            return;
        }

        router.post(`/stok/transfer/${terimaModalItem.id_transfer}/terima`, { ...terimaForm, total_kirim: terimaModalItem.jumlah_kirim }, {
            onSuccess: () => setTerimaModalItem(null)
        });
    };

    const handleSelesaikanSelisih = (e: React.FormEvent) => {
        e.preventDefault();

        if (!selisihModalItem) {
            return;
        }

        router.post(`/stok/transfer/${selisihModalItem.id_transfer}/selesaikan-selisih`, selisihForm, {
            onSuccess: () => setSelisihModalItem(null)
        });
    };

    const handleSaveOpname = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/stok/opname', opnameForm, {
            onError: errors => alert(Object.values(errors).join('\n')),
            onSuccess: () => setIsOpnameModalOpen(false)
        });
    };

    const handleKonfirmasiOpname = (e: React.FormEvent) => {
        e.preventDefault();

        if (!opnameConfirmModal) {
            return;
        }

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
                return { label: 'Menunggu Keputusan', color: 'bg-amber-50 text-amber-800 border-amber-200' };
            case 'Disetujui':
                return { label: status, color: 'bg-teal-50 text-teal-800 border-teal-200' };
            case 'Ditolak':
                return { label: status, color: 'bg-rose-50 text-rose-700 border-rose-200' };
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
        <>
            <Head title="Manajemen Stok & Persediaan Multi-Lokasi" />

            <div className="operational-page">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
                                <Warehouse className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                    {review ? 'Persetujuan persediaan' : 'Persediaan & Stok Multi-Lokasi'}
                                </h1>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {userBranch ? 'Persediaan ' + daftar_toko[0]?.nama_toko : 'Persediaan seluruh cabang'} · Saldo dan batas minimum per lokasi.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {currentTab === 'transfer' && canRecord && !review && (
                            <button
                                onClick={() => setIsTransferReqOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-xs"
                            >
                                <Repeat className="size-4" /> Permintaan Transfer
                            </button>
                        )}
                        {currentTab === 'opname' && canRecord && !review && (
                            <button
                                onClick={() => setIsOpnameModalOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-xs"
                            >
                                <ClipboardCheck className="size-4" /> Catat Stock Opname
                            </button>
                        )}
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center border-b border-slate-200 gap-1 overflow-x-auto bg-white px-3 rounded-xl shadow-xs">
                    {!review && <>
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
                        {criticalCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                                {criticalCount}
                            </span>
                        )}
                    </button>

                    {canRecord && (
                        <button onClick={() => handleTabChange('distribusi')}
                            className={'flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs font-bold ' + (currentTab === 'distribusi' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500')}>
                            <Warehouse className="size-4" /> Distribusi Internal
                        </button>
                    )}

                    </>}
                    {canRecord && <button
                        onClick={() => handleTabChange('transfer')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'transfer'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Repeat className="w-4 h-4 text-indigo-600" /> Transfer Antarlokasi
                    </button>}

                    {canRecord && <button
                        onClick={() => handleTabChange('opname')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'opname'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <ClipboardCheck className="w-4 h-4 text-emerald-600" /> Stock Opname & Koreksi
                    </button>}
                </div>

                {(['semua', 'kritis'].includes(currentTab) || (canRecord && ['transfer', 'opname'].includes(currentTab))) && (
                    <label className="flex flex-col gap-2 text-xs font-semibold text-slate-700 sm:flex-row sm:items-center">
                        {currentTab === 'transfer' ? 'Cabang asal' : 'Cabang'}
                        <select
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:ring-2 focus:ring-blue-500 sm:w-72"
                            value={activeBranch?.id_toko ?? ''}
                            disabled={branches.length < 2}
                            onChange={(event) => {
                                const id = event.target.value;
                                setBranchByTab(previous => ({ ...previous, [currentTab]: id }));
                            }}
                        >
                            {!activeBranch && <option value="">Tidak ada cabang tersedia</option>}
                            {branches.map(toko => (
                                <option key={toko.id_toko} value={toko.id_toko}>{toko.nama_toko}</option>
                            ))}
                        </select>
                    </label>
                )}

                {/* TAB 1: STOK MULTI-LOKASI (TERPISAH PER CABANG) */}
                {currentTab === 'semua' && (
                    <div className="space-y-6">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-4 flex flex-col md:flex-row items-center justify-between gap-3">
                            <form onSubmit={handleSearch} className="relative w-full md:w-96">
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
                                Saldo cabang terpilih dirinci per rak penyimpanan.
                            </div>
                        </div>

                        {visibleBranches.map((toko) => {
                            const totalUnitCabang = stok_barang.reduce((sum, b) => sum + Number(b.stok_per_lokasi?.[toko.id_toko] ?? 0), 0);
                            const jumlahKritisCabang = stok_barang.filter((b) => {
                                const qty = Number(b.stok_per_lokasi?.[toko.id_toko] ?? 0);
                                const min = Number(b.batas_minimum_cabang?.[toko.id_toko] ?? b.stok_minimum ?? 5);

                                return qty <= min;
                            }).length;

                            return (
                                <div key={toko.id_toko} className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                                    <div className={`p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${toko.is_pusat ? 'bg-amber-50/40' : 'bg-blue-50/40'}`}>
                                        <div className="flex items-center gap-2.5">
                                            <div className={`p-2 rounded-lg ${toko.is_pusat ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {toko.is_pusat ? <Warehouse className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h2 className="font-bold text-slate-900 text-sm">
                                                        Persediaan — {toko.nama_toko}
                                                    </h2>
                                                    {toko.is_pusat && (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                                            Gudang Pusat
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500">
                                                    Total {totalUnitCabang} Unit • {stok_barang.length} Jenis Barang
                                                </p>
                                            </div>
                                        </div>
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${jumlahKritisCabang > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {jumlahKritisCabang > 0 ? `${jumlahKritisCabang} Item Kritis` : 'Semua Stok Aman'}
                                        </span>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-xs text-left">
                                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                                <tr>
                                                    <th className="px-5 py-3.5">ID / Barcode</th>
                                                    <th className="px-5 py-3.5">Nama Barang</th>
                                                    <th className="px-5 py-3.5">Kategori</th>
                                                    <th className="px-5 py-3.5">Rincian Rak / Penyimpanan</th>
                                                    <th className="px-5 py-3.5 text-center">Stok {toko.nama_toko}</th>
                                                    <th className="px-5 py-3.5 text-center">Batas Min.</th>
                                                    <th className="px-5 py-3.5 text-center">Status</th>
                                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {stok_barang.map((b) => {
                                                    const qty = Number(b.stok_per_lokasi?.[toko.id_toko] ?? 0);
                                                    const minCabang = Number(b.batas_minimum_cabang?.[toko.id_toko] ?? b.stok_minimum ?? 5);
                                                    const subLocs = (b.persediaan_lokasi || []).filter((pl) => pl.id_cabang === toko.id_toko);
                                                    const isKritisCabang = qty <= minCabang;

                                                    return (
                                                        <tr key={`${toko.id_toko}-${b.id_barang}`} className="hover:bg-slate-50/60 transition">
                                                            <td className="px-5 py-3.5 font-mono text-slate-600 font-bold">
                                                                {b.barcode || b.id_barang}
                                                            </td>
                                                            <td className="px-5 py-3.5 font-bold text-slate-900">
                                                                {b.nama_barang}
                                                                {b.merek && <span className="text-[10px] text-slate-400 font-normal block">{b.merek} {b.tipe}</span>}
                                                            </td>
                                                            <td className="px-5 py-3.5 text-slate-600">{b.nama_kategori || '-'}</td>
                                                            <td className="px-5 py-3.5">
                                                                {subLocs.length > 0 ? (
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {subLocs.map((sl) => (
                                                                            <span key={sl.id_lokasi} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-medium text-slate-700">
                                                                                <span className="font-mono font-bold text-indigo-700">{sl.kode_lokasi}</span>: {sl.jumlah_stok}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-[11px] text-slate-400">-</span>
                                                                )}
                                                            </td>
                                                            <td className="px-5 py-3.5 text-center font-black text-slate-900 text-sm">
                                                                {qty} {b.satuan || 'Pcs'}
                                                            </td>
                                                            <td className="px-5 py-3.5 text-center font-semibold text-slate-600">
                                                                {minCabang}
                                                            </td>
                                                            <td className="px-5 py-3.5 text-center">
                                                                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                                    isKritisCabang
                                                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                                }`}>
                                                                    {isKritisCabang ? 'Kritis' : 'Aman'}
                                                                </span>
                                                            </td>
                                                            <td className="px-5 py-3.5 text-right">
                                                                {['admin', 'pemilik'].includes(userRole) && <button
                                                                    onClick={() => {
                                                                        setSelectedMinItem(b);
                                                                        setMinForm({ id_barang: b.id_barang, id_cabang: toko.id_toko, stok_minimum: minCabang });
                                                                        setIsMinModalOpen(true);
                                                                    }}
                                                                    className="px-2.5 py-1 text-blue-600 hover:text-blue-800 bg-blue-50 rounded-lg font-bold hover:bg-blue-100 transition"
                                                                >
                                                                    Atur Min
                                                                </button>}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                {stok_barang.length === 0 && (
                                                    <tr>
                                                        <td colSpan={8} className="px-6 py-8 text-center text-slate-400">
                                                            Tidak ada data barang yang sesuai pencarian.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* TAB 2: PERINGATAN STOK MINIMUM (TERPISAH PER CABANG) */}
                {currentTab === 'kritis' && (
                    <div className="space-y-6">
                        {visibleBranches.map((toko) => {
                            const kritisCabang = stok_barang.filter(b => b.is_active)
                                .map((b) => {
                                    const qty = Number(b.stok_per_lokasi?.[toko.id_toko] ?? 0);
                                    const min = Number(b.batas_minimum_cabang?.[toko.id_toko] ?? b.stok_minimum ?? 5);

                                    return {
                                        ...b,
                                        stok_cabang: qty,
                                        min_cabang: min,
                                        defisit_cabang: Math.max(0, min - qty),
                                    };
                                })
                                .filter((b) => b.stok_cabang <= b.min_cabang);

                            return (
                                <div key={toko.id_toko} className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                                    <div className={`p-4 border-b border-slate-200 flex items-center justify-between ${toko.is_pusat ? 'bg-amber-50/50' : 'bg-rose-50/40'}`}>
                                        <div className="flex items-center gap-2">
                                            <AlertTriangle className="w-5 h-5 text-amber-600" />
                                            <div>
                                                <h2 className="font-bold text-slate-900 text-sm">
                                                    Stok Minimum — {toko.nama_toko}
                                                </h2>
                                                <p className="text-xs text-slate-500">Barang di {toko.nama_toko} dengan stok &le; batas minimum cabang.</p>
                                            </div>
                                        </div>
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${kritisCabang.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {kritisCabang.length} Item Kritis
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
                                                    <th className="px-5 py-3.5 text-center">Stok {toko.nama_toko}</th>
                                                    <th className="px-5 py-3.5 text-center">Defisit Unit</th>
                                                    <th className="px-5 py-3.5 text-right">Tindakan</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {kritisCabang.map((k) => (
                                                    <tr key={`${toko.id_toko}-kritis-${k.id_barang}`} className="hover:bg-amber-50/20 transition">
                                                        <td className="px-5 py-3.5 font-mono text-slate-600">{k.id_barang}</td>
                                                        <td className="px-5 py-3.5 font-bold text-slate-900">{k.nama_barang}</td>
                                                        <td className="px-5 py-3.5 text-slate-600">{k.nama_kategori || '-'}</td>
                                                        <td className="px-5 py-3.5 text-center font-bold text-slate-700">{k.min_cabang}</td>
                                                        <td className="px-5 py-3.5 text-center font-black text-rose-600 text-sm">
                                                            {k.stok_cabang} {k.satuan || 'Pcs'}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-center font-extrabold text-amber-700">
                                                            {k.defisit_cabang} Unit
                                                        </td>
                                                        <td className="px-5 py-3.5 text-right">
                                                            <TindakanMinimum
                                                                item={k}
                                                                toko={toko}
                                                                role={userRole}
                                                                selesai={terpenuhiTerakhir.find(p => p.id_cabang_pemohon === toko.id_toko && p.id_barang === k.id_barang)?.id_pengajuan}
                                                                aktif={pengajuanAktif.find(p => p.id_cabang_pemohon === toko.id_toko && p.id_barang === k.id_barang)}
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                                {kritisCabang.length === 0 && (
                                                    <tr>
                                                        <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                                                            Semua stok barang di {toko.nama_toko} dalam kondisi aman.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {currentTab === 'distribusi' && canRecord && (
                    <DistribusiInternal racks={daftar_lokasi_penyimpanan} products={stok_barang} history={distribusiList} requestKey={distribusiKey} />
                )}

                {/* TAB 3: TRANSFER BARANG ANTARLOKASI */}
                {currentTab === 'transfer' && canRecord && (
                    <div className="space-y-4">
                        <SampahSurat items={sampahSurat} role={userRole}>
                            {visibleBranches.map((toko) => {
                                const rows = transfer_list.filter((t) => t.id_cabang_asal
                                    ? t.id_cabang_asal === toko.id_toko
                                    : t.lokasi_asal === toko.nama_toko || t.lokasi_asal.toUpperCase().includes(toko.id_toko));
                                const title = !userBranch ? 'Transfer dari ' + toko.nama_toko : toko.id_toko === userBranch ? 'Keluar dari ' + toko.nama_toko : 'Masuk dari ' + toko.nama_toko;

                                return (
                                    <section key={toko.id_toko} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                                        <div className={'flex items-center justify-between gap-3 border-b border-slate-200 p-4 ' + (toko.is_pusat ? 'bg-amber-50/50' : 'bg-indigo-50/50')}>
                                            <h2 className="font-bold text-slate-900">{title}</h2>
                                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">{rows.length} transfer</span>
                                        </div>
                                        {rows.length === 0 ? (
                                            <p className="p-8 text-center text-sm text-slate-500">{review ? 'Tidak ada keputusan transfer yang tertunda di ' : 'Belum ada transfer dari '}{toko.nama_toko}.</p>
                                        ) : (
                                            <div className="max-h-[32rem] overflow-auto">
                                                <table aria-label={title} className="w-full text-xs text-left">
                                                    <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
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
                                                        {rows.map((t) => {
                                                            const badge = getTransferBadge(t.status, t.status_selisih);
                                                            const isSelisih = t.status === 'Diterima Berselisih' || t.status_selisih === 'menunggu_penyelesaian';

                                                            return (
                                                                <tr key={t.id_transfer} className="hover:bg-slate-50/60 transition">
                                                                    <td className="px-5 py-3.5 font-mono font-bold text-indigo-700">
                                                                        {t.id_transfer}
                                                                        {canRecord && (!userBranch || t.id_cabang_asal === userBranch) && (
                                                                            <button type="button" className="mt-1 block font-sans text-xs font-semibold text-blue-700 hover:underline" onClick={() => setDetailTransfer(t.id_transfer)}>
                                                                                Detail Transfer
                                                                            </button>
                                                                        )}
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
                                                                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.color}`}>
                                                                            <span className="size-1.5 rounded-full bg-current" aria-hidden />
                                                                            {badge.label}
                                                                        </span>
                                                                        {(t.catatan || t.penyelesaian_selisih) && <CatatanTransfer item={t} />}
                                                                    </td>
                                                                    <td className="px-5 py-3.5 text-right space-x-1.5">
                                                                        {userRole === 'pemilik' && t.status === 'Diajukan' && <AksiTransfer item={t} />}
                                                                        {canRecord && (!userBranch || t.id_cabang_asal === userBranch) && (t.status === 'Disetujui' || (t.status === 'Dalam Pengiriman' && t.jumlah_kirim < t.jumlah_minta)) && (
                                                                            <button
                                                                                onClick={() => openKirimModal(t)}
                                                                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition"
                                                                            >
                                                                                {t.jumlah_kirim > 0 ? 'Kirim Sisa' : 'Kirim'}
                                                                            </button>
                                                                        )}
                                                                        {(!userBranch || t.id_cabang_tujuan === userBranch) && t.status === 'Dalam Pengiriman' && (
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
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </section>
                                );
                            })}
                        </SampahSurat>
                        {detailTransfer && canRecord && (
                            <DetailTransfer nomor={detailTransfer} items={pengiriman[detailTransfer] || []} close={() => setDetailTransfer(null)} />
                        )}
                    </div>
                )}

                {/* TAB 4: STOCK OPNAME & KOREKSI FISIK (TERPISAH PER CABANG) */}
                {currentTab === 'opname' && canRecord && (
                    <div className="space-y-6">
                        {visibleBranches.map((toko) => {
                            const opnameCabang = opname_list.filter((o) => {
                                if (o.id_cabang_fisik) {
                                    return o.id_cabang_fisik === toko.id_toko;
                                }

                                const lokLower = (o.lokasi || '').toLowerCase();
                                const namaLower = toko.nama_toko.toLowerCase();

                                if (lokLower.includes(namaLower) || lokLower.replace(/\s/g, '').includes(toko.id_toko.toLowerCase())) {
                                    return true;
                                }

                                if (toko.is_pusat && (lokLower.includes('pusat') || lokLower.includes('bantul'))) {
                                    return true;
                                }

                                return false;
                            });

                            return (
                                <div key={toko.id_toko} className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                                    <div className={`p-4 border-b border-slate-200 flex items-center justify-between ${toko.is_pusat ? 'bg-amber-50/40' : 'bg-indigo-50/40'}`}>
                                        <h2 className="font-bold text-slate-900">{toko.nama_toko}</h2>
                                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                                            {opnameCabang.length} catatan
                                        </span>
                                    </div>
                                    {opnameCabang.length === 0 ? (
                                        <p className="p-8 text-center text-sm text-slate-600">
                                            {review ? 'Tidak ada koreksi yang menunggu persetujuan di ' : 'Belum ada catatan stock opname di '}{toko.nama_toko}.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table aria-label={toko.nama_toko} className="w-full text-left text-sm">
                                                <thead className="bg-slate-50 text-xs text-slate-600">
                                                    <tr className="[&>th]:px-4 [&>th]:py-3">
                                                        <th>Barang</th>
                                                        <th>Lokasi / Rak</th>
                                                        <th className="text-right">Stok Sistem</th>
                                                        <th className="text-right">Stok Fisik</th>
                                                        <th className="text-right">Selisih</th>
                                                        <th>Status</th>
                                                        {userRole === 'pemilik' && <th className="text-right">Tindakan</th>}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {opnameCabang.map((o) => {
                                                        const pending = o.status_tampilan === 'Menunggu Persetujuan';
                                                        const done = ['Sesuai', 'Disesuaikan'].includes(o.status_tampilan);
                                                        const badge = pending ? 'bg-amber-50 text-amber-800' : done ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700';

                                                        return (
                                                            <tr key={o.id_opname} className="hover:bg-slate-50/60 [&>td]:px-4 [&>td]:py-4">
                                                                <td className="min-w-44">
                                                                    <p className="font-semibold">{o.nama_barang}</p>
                                                                    <p className="mt-1 text-xs text-slate-500">{o.tanggal_opname.slice(0, 10).split('-').reverse().join('/')} &middot; {o.id_opname}</p>
                                                                    {o.alasan && <p className="mt-1 max-w-xs text-xs text-slate-600 break-words">{o.alasan}</p>}
                                                                </td>
                                                                <td className="min-w-36">
                                                                    {o.nama_lokasi_fisik || 'Rak tidak tercatat'}
                                                                    <p className="text-xs text-slate-500">{toko.nama_toko}</p>
                                                                </td>
                                                                <td className="text-right tabular-nums whitespace-nowrap">{quantity(o.stok_sistem, o.satuan)}</td>
                                                                <td className="text-right tabular-nums whitespace-nowrap">{quantity(o.stok_fisik, o.satuan)}</td>
                                                                <td className="text-right font-semibold tabular-nums whitespace-nowrap">
                                                                    <span className={o.selisih < 0 ? 'text-rose-700' : o.selisih > 0 ? 'text-emerald-700' : 'text-slate-600'}>
                                                                        {quantity(o.selisih, o.satuan, true)}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className={'inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ' + badge}>
                                                                        {o.status_tampilan}
                                                                    </span>
                                                                </td>
                                                                {userRole === 'pemilik' && (
                                                                    <td className="text-right">
                                                                        {pending ? (
                                                                            <button
                                                                                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold whitespace-nowrap text-white hover:bg-blue-700"
                                                                                onClick={() => {
                                                                                    setOpnameConfirmModal({ ...o, lokasi: toko.nama_toko });
                                                                                    setOpnameConfirmForm({ keputusan: 'setujui', catatan: '' });
                                                                                }}
                                                                            >
                                                                                Tinjau Koreksi
                                                                            </button>
                                                                        ) : '\u2014'}
                                                                    </td>
                                                                )}
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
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
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang Berlaku</label>
                                    <select
                                        value={minForm.id_cabang}
                                        onChange={(e) => {
                                            const cab = e.target.value;
                                            const nextMin = cab
                                                ? (selectedMinItem.batas_minimum_cabang?.[cab] ?? selectedMinItem.stok_minimum)
                                                : selectedMinItem.stok_minimum;
                                            setMinForm({ ...minForm, id_cabang: cab, stok_minimum: nextMin });
                                        }}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                    >
                                        {!userBranch && <option value="">Semua Cabang (Default Master)</option>}
                                        {daftar_toko.map(t => (
                                            <option key={t.id_toko} value={t.id_toko}>{t.nama_toko}</option>
                                        ))}
                                    </select>
                                </div>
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
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penyimpanan Asal</label>
                                        <select
                                            value={transferReqForm.id_lokasi_asal}
                                            onChange={(e) => {
                                                const loc = sources.find(l => l.id_lokasi === e.target.value);
                                                setTransferReqForm({
                                                    ...transferReqForm,
                                                    id_lokasi_asal: e.target.value,
                                                    id_lokasi_tujuan: destination?.id_cabang === loc?.id_cabang
                                                        ? daftar_lokasi_penyimpanan.find(l => l.id_cabang !== loc?.id_cabang)?.id_lokasi || ''
                                                        : transferReqForm.id_lokasi_tujuan,
                                                });
                                            }}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            {sources.map(l => (
                                                <option key={l.id_lokasi} value={l.id_lokasi}>{l.nama_cabang} / {l.kode_lokasi}{!userBranch && <> ({stockAt(l.id_lokasi)} {transferProduct?.satuan})</>}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penyimpanan Tujuan</label>
                                        <select
                                            value={transferReqForm.id_lokasi_tujuan}
                                            onChange={(e) => setTransferReqForm({ ...transferReqForm, id_lokasi_tujuan: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            {daftar_lokasi_penyimpanan.filter(l => l.id_cabang !== origin?.id_cabang).map(l => (
                                                <option key={l.id_lokasi} value={l.id_lokasi}>{l.nama_cabang} / {l.kode_lokasi}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-600">
                                    {origin?.nama_lokasi} ({origin?.kode_lokasi}){userBranch ? ' · Stok diperiksa gudang pengirim.' : <> tersedia {stockAt(transferReqForm.id_lokasi_asal)} {transferProduct?.satuan}.</>}
                                    {' '}Tujuan {destination?.nama_lokasi}.
                                </p>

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
                        <div className="bg-white rounded-2xl max-w-sm max-h-[90dvh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-base mb-1">Konfirmasi Pengiriman ({kirimModalItem.id_transfer})</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                {kirimModalItem.nama_barang} &bull; {kirimModalItem.lokasi_asal} &rarr; {kirimModalItem.lokasi_tujuan}
                            </p>

                            <form onSubmit={handleKirimTransfer} className="space-y-4">
                                <label className="block text-xs font-semibold text-slate-700">
                                    Rak asal di {kirimModalItem.lokasi_asal}
                                    <select required value={kirimForm.id_lokasi_asal}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                                        onChange={(event) => {
                                            const rack = kirimModalItem.rak_asal?.find(r => r.id_lokasi === event.target.value);

                                            if (!rack) {
                                                return;
                                            }

                                            setKirimError('');
                                            setKirimForm({ ...kirimForm, id_lokasi_asal: rack.id_lokasi,
                                                jumlah_kirim: Math.min(rack.jumlah_stok, kirimModalItem.jumlah_minta - kirimModalItem.jumlah_kirim) });
                                        }}>
                                        {kirimModalItem.rak_asal?.map(r => (
                                            <option key={r.id_lokasi} value={r.id_lokasi} disabled={!r.jumlah_stok}>
                                                {r.kode_lokasi} (tersedia {r.jumlah_stok} {kirimModalItem.satuan})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Rak tujuan di {kirimModalItem.lokasi_tujuan}
                                    <select required value={kirimForm.id_lokasi_tujuan}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                                        onChange={(e) => setKirimForm({ ...kirimForm, id_lokasi_tujuan: e.target.value })}>
                                        {Object.entries(kirimModalItem.rak_tujuan ?? {}).map(([id, code]) => (
                                            <option key={id} value={id}>{code}</option>
                                        ))}
                                    </select>
                                </label>
                                {(!available || !kirimForm.id_lokasi_tujuan) ? (
                                    <p role="alert" className="text-sm text-red-700">
                                        {!available ? 'Stok kosong di cabang asal.' : 'Tidak ada rak tujuan aktif di cabang yang berbeda.'}
                                    </p>
                                ) : (kirimForm.id_lokasi_asal !== kirimModalItem.id_lokasi_asal || kirimForm.id_lokasi_tujuan !== kirimModalItem.id_lokasi_tujuan) && (
                                    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                                        Rak berbeda dari permintaan awal. Periksa kedua rak di atas. Perubahan disimpan saat pengiriman dikonfirmasi.
                                    </p>
                                )}
                                <label className="block text-xs font-semibold text-slate-700">
                                    Nama kurir
                                    <input required maxLength={120} value={kirimForm.kurir}
                                        onChange={(e) => setKirimForm({ ...kirimForm, kurir: e.target.value })}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2" />
                                </label>
                                <p className="text-xs text-slate-600">Sisa permintaan {kirimModalItem.jumlah_minta - kirimModalItem.jumlah_kirim} {kirimModalItem.satuan}. Setiap pengiriman memiliki surat jalan sendiri.</p>
                                {kirimError && <p role="alert" className="text-xs text-red-700">{kirimError}</p>}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Unit Dikirim</label>
                                    <input
                                        type="number"
                                        value={kirimForm.jumlah_kirim}
                                        onChange={(e) => setKirimForm({ ...kirimForm, jumlah_kirim: Number(e.target.value) })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        max={maxSend}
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
                                        disabled={sending || !kirimForm.id_lokasi_tujuan || !maxSend || kirimForm.jumlah_kirim < 1 || kirimForm.jumlah_kirim > maxSend}
                                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-50"
                                    >
                                        {sending ? 'Menyimpan...' : 'Konfirmasi Pengiriman'}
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
                                {terimaModalItem.nama_barang} &bull; Dikirim: <strong>{terimaModalItem.jumlah_kirim} {terimaModalItem.satuan || 'unit'}</strong>
                                {terimaModalItem.jumlah_kirim < terimaModalItem.jumlah_minta && (
                                    <span className="mt-2 block rounded-lg bg-amber-50 p-2 text-amber-900">
                                        Masih ada {terimaModalItem.jumlah_minta - terimaModalItem.jumlah_kirim} {terimaModalItem.satuan || 'unit'} yang belum dikirim.
                                        Konfirmasi penerimaan menutup transfer. Kirim sisanya dahulu jika masih ada pengiriman berikutnya.
                                    </span>
                                )}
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
                {isOpnameModalOpen && canRecord && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md max-h-[90dvh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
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

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penyimpanan</label>
                                        <select
                                            value={opnameForm.id_lokasi}
                                            onChange={(e) => {
                                                const loc = daftar_lokasi_penyimpanan.find(l => l.id_lokasi === e.target.value);
                                                setOpnameForm({
                                                    ...opnameForm,
                                                    id_lokasi: e.target.value,
                                                    lokasi: loc?.nama_cabang || opnameForm.lokasi
                                                });
                                            }}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                            required
                                        >
                                            {daftar_lokasi_penyimpanan.map(l => (
                                                <option key={l.id_lokasi} value={l.id_lokasi}>{l.nama_cabang} / {l.kode_lokasi} / {l.nama_lokasi}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Periode Opname</label>
                                        <select aria-label="Jenis periode" value={periodType} onChange={e => {
                                            setPeriodType(e.target.value);
                                            setOpnameForm({ ...opnameForm, periode: '' });
                                        }} className="mb-2 w-full rounded-lg border p-2 text-xs">
                                            <option value="date">Harian</option><option value="week">Mingguan</option><option value="month">Bulanan</option>
                                        </select>
                                        <input type={periodType} required
                                            value={opnameForm.periode}
                                            onChange={(e) => setOpnameForm({ ...opnameForm, periode: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        />
                                    </div>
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
                                        value={opnameForm.alasan} maxLength={255}
                                        onChange={(e) => setOpnameForm({ ...opnameForm, alasan: e.target.value })}
                                        rows={2}
                                        placeholder="Opname rutin bulanan, selisih barcode, barang rusak..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                </div>
                                {Number(opnameForm.stok_fisik) < countedStock && <div className="grid gap-2 rounded-xl bg-amber-50 p-3 text-sm">
                                    <label>Hitung ulang fisik (stok sistem {countedStock})
                                        <input className="ml-2 w-24 rounded border p-2" required type="number" min="0" value={opnameForm.hitung_ulang}
                                            onChange={e => setOpnameForm({...opnameForm, hitung_ulang: e.target.value})} />
                                    </label>
                                    <textarea required maxLength={500} placeholder="Hasil penelusuran selisih" className="rounded border p-2" value={opnameForm.hasil_penelusuran}
                                        onChange={e => setOpnameForm({...opnameForm, hasil_penelusuran: e.target.value})} />
                                </div>}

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
                        <div className="bg-white rounded-2xl max-w-md max-h-[90dvh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                Tinjau Koreksi ({opnameConfirmModal.id_opname})
                            </h3>
                            <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 [&>dd]:text-right [&>dd]:font-semibold [&>dd]:text-slate-900 [&>dd]:tabular-nums">
                                <dt>Barang</dt><dd>{opnameConfirmModal.nama_barang}</dd>
                                <dt>Cabang</dt><dd>{opnameConfirmModal.lokasi}</dd>
                                <dt>Rak</dt><dd>{opnameConfirmModal.nama_lokasi_fisik || 'Tidak tercatat'}</dd>
                                <dt>Stok sistem</dt><dd>{quantity(opnameConfirmModal.stok_sistem, opnameConfirmModal.satuan)}</dd>
                                <dt>Stok fisik</dt><dd>{quantity(opnameConfirmModal.stok_fisik, opnameConfirmModal.satuan)}</dd>
                                <dt>Selisih</dt><dd>{quantity(opnameConfirmModal.selisih, opnameConfirmModal.satuan, true)}</dd>
                                <dt className="col-span-2 border-t border-slate-200 pt-2">Alasan koreksi</dt>
                                <dd className="col-span-2 break-words whitespace-pre-wrap text-left!">{opnameConfirmModal.alasan || 'Tidak tercatat'}</dd>
                                <dt>Penelusuran</dt><dd>{opnameConfirmModal.hasil_penelusuran || '-'}</dd>
                            </dl>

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
        </>
    );
}

StokIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Persediaan & Stok', href: '/stok' },
    ],
};

function AksiTransfer({ item }: { item: TransferItem }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ keputusan: 'disetujui', catatan: '' });
    const reject = form.data.keputusan === 'ditolak';
    const action = reject ? 'Tolak' : 'Setujui';
    const green = 'bg-emerald-700 text-white hover:bg-emerald-800';
    const button = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ';

    function start(keputusan: 'disetujui' | 'ditolak') {
        form.clearErrors();
        form.setData({ keputusan, catatan: '' });
        setOpen(true);
    }

    return (
        <Dialog open={open} onOpenChange={(value) => !form.processing && setOpen(value)}>
            <div className="ml-auto flex w-max flex-col gap-2 sm:flex-row">
                <button type="button" className={button + green} onClick={() => start('disetujui')}>
                    <Check size={15} aria-hidden /> Setujui
                </button>
                <button type="button" className={button + 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'} onClick={() => start('ditolak')}>
                    <X size={15} aria-hidden /> Tolak
                </button>
            </div>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{action} permintaan transfer?</DialogTitle>
                    <DialogDescription>Transfer {item.id_transfer}</DialogDescription>
                </DialogHeader>
                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="mb-1 font-semibold text-slate-900">{item.nama_barang} · {item.jumlah_minta} unit</p>
                    {item.lokasi_asal} &rarr; {item.lokasi_tujuan}
                </div>
                <form className="space-y-4" onSubmit={(event) => {
                    event.preventDefault();
                    if (form.processing || (reject && !form.data.catatan.trim())) return;
                    form.post(`/stok/transfer/${item.id_transfer}/keputusan`, {
                        preserveScroll: true,
                        onSuccess: () => setOpen(false),
                    });
                }}>
                    <label className="block text-sm font-medium">
                        {reject ? 'Alasan penolakan (wajib)' : 'Catatan persetujuan (opsional)'}
                        <textarea
                            className="mt-2 block w-full resize-y rounded-lg border p-3 text-sm font-normal focus:ring-2 focus:ring-blue-500"
                            rows={3}
                            required={reject}
                            maxLength={255}
                            disabled={form.processing}
                            placeholder={reject ? 'Jelaskan alasan penolakan' : 'Tambahkan catatan untuk gudang'}
                            value={form.data.catatan}
                            onChange={(event) => form.setData('catatan', event.target.value)}
                        />
                    </label>
                    {form.hasErrors && <p role="alert" className="text-sm text-rose-700">{Object.values(form.errors).join(' ')}</p>}
                    <DialogFooter>
                        <button type="button" disabled={form.processing} className={button + 'border hover:bg-muted'} onClick={() => setOpen(false)}>Batal</button>
                        <button type="submit" disabled={form.processing || (reject && !form.data.catatan.trim())}
                            className={button + (reject ? 'bg-rose-700 text-white hover:bg-rose-800' : green)}>
                            {form.processing ? 'Menyimpan…' : action + ' transfer'}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CatatanTransfer({ item }: { item: TransferItem }) {
    const notes = item.catatan?.split(/\r?\n| \| /).filter((line) => line.trim());

    return (
        <Dialog>
            <DialogTrigger asChild>
                <button type="button" aria-label={`Lihat catatan ${item.id_transfer}`}
                    className="mx-auto mt-1 flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50">
                    <MessageSquareText size={14} aria-hidden /> Lihat catatan
                </button>
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Catatan transfer</DialogTitle>
                    <DialogDescription>{item.id_transfer} · {item.nama_barang}</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {notes?.map((line, index) => {
                        const decision = line.match(/^\[(Disetujui|Ditolak) oleh (.+) (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})\]\s*(.*)$/);
                        return (
                            <section key={index} className="rounded-xl border bg-muted/40 p-4">
                                {decision && (
                                    <header className="mb-1">
                                        <h3 className="font-semibold">{decision[1]} oleh {decision[2]}</h3>
                                        <p className="text-xs text-muted-foreground">{decision[3].split('-').reverse().join('/')} · {decision[4]}</p>
                                    </header>
                                )}
                                <p>{decision ? decision[5] : line}</p>
                            </section>
                        );
                    })}
                    {item.penyelesaian_selisih && (
                        <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-950">
                            <h3 className="mb-1 font-semibold">Penyelesaian selisih</h3>
                            <p className="whitespace-pre-wrap">{item.penyelesaian_selisih}</p>
                        </section>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

type BarangKritis = StokBarangItem & { stok_cabang: number; min_cabang: number; defisit_cabang: number };

function TindakanMinimum({ item, toko, role, aktif, selesai }: {
    item: BarangKritis;
    toko: Toko;
    role: string;
    aktif?: PengajuanAktif;
    selesai?: string;
}) {
    const [open, setOpen] = useState(false);
    const unit = item.satuan || 'Pcs';
    const form = useForm({
        id_barang: item.id_barang,
        lokasi_pemohon: toko.nama_toko,
        id_cabang_pemohon: toko.id_toko,
        jumlah: String(Math.max(1, item.defisit_cabang)),
        alasan: item.stok_cabang === 0 ? 'Stok habis. Mohon tambahan persediaan.' :
            'Stok tersisa ' + item.stok_cabang + ' ' + unit + ' dengan batas minimum ' + item.min_cabang + ' ' + unit + '.',
        dari_stok: true,
        status: 'diajukan',
    });

    if (aktif) {
        const pending = ['diajukan', 'diperiksa'].includes(aktif.status);
        const revisi = aktif.status === 'revisi';
        const label = pending ? 'Menunggu persetujuan' : revisi ? 'Perlu revisi' :
            aktif.id_pembelian && aktif.id_transfer ? 'PO dan transfer' :
            aktif.id_pembelian ? 'PO diproses' : aktif.id_transfer ? 'Transfer diproses' : 'Dalam pemenuhan';
        return (
            <div className="flex flex-col items-end gap-1">
                <span className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ' +
                    (pending || revisi ? 'bg-amber-50 text-amber-800' : 'bg-indigo-50 text-indigo-700')}>{label}</span>
                {role !== 'pemilik' || pending ? (
                    <button className="text-xs font-semibold text-blue-700 hover:underline"
                        onClick={() => router.get('/pengadaan', { tab: 'pengajuan', search: aktif.id_pengajuan })}>
                        {role === 'pemilik' ? 'Periksa ' : ''}{aktif.id_pengajuan}
                    </button>
                ) : <span className="text-xs text-slate-500">{aktif.id_pengajuan}</span>}
            </div>
        );
    }

    const riwayat = selesai && <p className="mb-1 text-xs font-medium text-emerald-700">{selesai} terpenuhi</p>;
    if (role === 'pemilik') return riwayat || <span className="text-xs text-slate-500">Belum ada pengajuan aktif</span>;

    return (
        <Dialog open={open} onOpenChange={value => {
            if (form.processing) return;
            if (value) {
                form.reset();
                form.clearErrors();
            }
            setOpen(value);
        }}>
            {riwayat}
            <DialogTrigger asChild>
                <button className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700">
                    + Ajukan Pengadaan
                </button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Ajukan kebutuhan barang</DialogTitle>
                    <DialogDescription>{toko.nama_toko}</DialogDescription>
                </DialogHeader>
                <section className="rounded-xl border bg-slate-50 p-4 text-sm text-slate-900">
                    <h3 className="font-semibold">{item.nama_barang} · {item.id_barang}</h3>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
                        <div><dt>Stok saat ini</dt><dd className="font-bold text-rose-700">{item.stok_cabang} {unit}</dd></div>
                        <div><dt>Minimum</dt><dd className="font-bold">{item.min_cabang} {unit}</dd></div>
                        <div><dt>Defisit</dt><dd className="font-bold text-amber-800">{item.defisit_cabang} {unit}</dd></div>
                    </dl>
                </section>
                <form className="space-y-4 text-sm" onSubmit={event => {
                    event.preventDefault();
                    if (form.processing || !form.data.alasan.trim()) return;
                    form.post('/pengadaan/pengajuan', { preserveScroll: true, onSuccess: () => setOpen(false) });
                }}>
                    <label className="block font-medium">Jumlah pengajuan ({unit})
                        <input className="mt-1 block w-full rounded-lg border p-2" type="number" min="1" required
                            value={form.data.jumlah} onChange={e => form.setData('jumlah', e.target.value)} />
                    </label>
                    <label className="block font-medium">Alasan
                        <textarea className="mt-1 block w-full rounded-lg border p-2 font-normal" rows={3} required maxLength={255}
                            value={form.data.alasan} onChange={e => form.setData('alasan', e.target.value)} />
                    </label>
                    {form.hasErrors && <p role="alert" className="text-rose-700">{Object.values(form.errors).join(' ')}</p>}
                    <DialogFooter>
                        <button type="button" className="rounded-lg border px-4 py-2" disabled={form.processing} onClick={() => setOpen(false)}>Batal</button>
                        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            disabled={form.processing || !form.data.alasan.trim()}>{form.processing ? 'Mengirim…' : 'Kirim pengajuan'}</button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
