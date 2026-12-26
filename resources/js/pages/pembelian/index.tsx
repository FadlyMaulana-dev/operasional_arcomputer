import { usePage } from '@inertiajs/react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ClipboardList,
    FileCheck2,
    Layers,
    PackageCheck,
    Plus,
    Search,
    CheckCircle2,
    ArrowRight,
    X
} from 'lucide-react';
import { useState } from 'react';
import { unduhPdf } from '@/components/dokumen-pdf';
import { RiwayatKebutuhan } from '@/components/riwayat-kebutuhan';
import { DetailPenerimaan, SampahSurat   } from '@/components/surat-jalan';
import type {Dokumen, Sampah} from '@/components/surat-jalan';

interface PengajuanItem {
    id_cabang_pemohon: string;
    id_pengaju: string;
    details: { id_baris_pengajuan: string; status_keputusan: string }[];
    id_pengajuan: string;
    id_barang: string;
    nama_barang: string;
    merek?: string;
    satuan?: string;
    harga_beli: number;
    stok_minimum: number;
    total_stok: number;
    jumlah: number;
    jumlah_transfer: number;
    jumlah_pembelian: number;
    lokasi_pemohon: string;
    alasan?: string;
    nama_pemohon?: string;
    tanggal_pengajuan: string;
    status: string; // 'draf', 'diajukan', 'diperiksa', 'dalam pemenuhan', 'selesai'
    hasil_pemeriksaan?: string;
    tindakan_arah?: string;
    id_transfer?: string;
    id_pembelian?: string;
    satu_cabang?: boolean;
    stok_pusat_tersedia: number;
    nama_gudang_pusat?: string;
}

interface DetailPoItem {
    id_detail_pembelian: string;
    id_pembelian: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    jumlah: number;
    harga_beli: number;
    subtotal: number;
    total_diterima_layak: number;
    total_ditolak: number;
    sisa_belum_diterima: number;
}

interface PoItem {
    id_cabang_penerima?: string;
    nama_cabang_penerima?: string;
    email_supplier?: string;
    id_pembelian: string;
    tanggal_pembelian: string;
    id_supplier: string;
    nama_supplier?: string;
    no_hp_supplier?: string;
    id_pengguna?: string;
    diajukan_oleh?: string;
    total_pembelian: number;
    status: string;
    status_pesanan: string | null;
    ada_foto_bukti: boolean;
    bisa_pesan: boolean;
    bisa_terima: boolean;
    catatan?: string;
    items?: DetailPoItem[];
    semua_diterima?: boolean;
}

interface PenerimaanItem {
    nomor_pesanan?: string;
    id_penerimaan: string;
    id_pembelian: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    nama_supplier?: string;
    jumlah_dipesan: number;
    jumlah_diterima: number;
    jumlah_layak: number;
    jumlah_ditolak: number;
    kondisi_barang: string;
    lokasi_penerimaan: string;
    catatan?: string;
    diterima_oleh?: string;
    tanggal_terima: string;
}

interface SupplierOption {
    id_supplier: string;
    nama_supplier: string;
}

interface BarangOption {
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    harga_beli: number;
    stok_minimum: number;
}

interface TokoOption {
    id_toko: string;
    nama_toko: string;
    is_pusat?: boolean;
}

interface LokasiPenyimpananOption {
    id_lokasi: string;
    id_cabang: string;
    kode_lokasi: string;
    nama_lokasi: string;
    nama_cabang: string;
}

type PilihanPo = Pick<PengajuanItem, 'id_pengajuan' | 'id_cabang_pemohon' | 'id_barang' | 'nama_barang' | 'jumlah_pembelian' | 'harga_beli'> & {
    id_baris_pengajuan: string;
};

interface Props {
    pilihanPo: PilihanPo[];
    daftarPengajuan: PengajuanItem[];
    daftarPo: PoItem[];
    riwayatPenerimaan: PenerimaanItem[];
    suratSupplier: Record<string, Dokumen>;
    sampahSurat: Sampah[];
    suppliers: SupplierOption[];
    barangs: BarangOption[];
    lokasiList: TokoOption[];
    lokasiPenyimpananList?: LokasiPenyimpananOption[];
    gudangPusat?: TokoOption;
    userRole: string;
    canReview: boolean;
    filters: {
        tab?: string;
        search?: string;
    };
}

export default function PengadaanIndex({
    pilihanPo = [],
    daftarPengajuan = [],
    daftarPo = [],
    riwayatPenerimaan = [],
    suratSupplier = {},
    sampahSurat = [],
    suppliers = [],
    barangs = [],
    lokasiList = [],
    lokasiPenyimpananList = [],
    gudangPusat,
    userRole = 'gudang', canReview = false,
    filters = {}
}: Props) {
    const inArray = (value: string, values: string[]) => values.includes(value);
    const canBuy = ['pemilik', 'admin', 'gudang'].includes(userRole);
    const [currentTab, setCurrentTab] = useState<string>(canBuy ? filters.tab || 'pengajuan' : 'pengajuan');
    const [cabangPemohon, setCabangPemohon] = useState('');
    const pengajuanTampil = userRole === 'pemilik' && cabangPemohon
        ? daftarPengajuan.filter(p => p.id_cabang_pemohon === cabangPemohon)
        : daftarPengajuan;
    const jumlahDiajukan = pengajuanTampil.filter(p => p.status === 'diajukan').length;
    const [search, setSearch] = useState<string>(filters.search || '');

    // State Modal Buat Pengajuan
    const [isAddPengajuanOpen, setIsAddPengajuanOpen] = useState(false);
    const [pengajuanForm, setPengajuanForm] = useState({
        id_barang: barangs[0]?.id_barang || '',
        jumlah: 1,
        lokasi_pemohon: lokasiList[0]?.nama_toko || 'Cabang Kotagede',
        alasan: '',
        status: 'diajukan',
    });

    const me = usePage().props.auth.user;
    const [revision, setRevision] = useState('');
    const [tambahan, setTambahan] = useState<{id_barang: string; jumlah: number; query: string}[]>([]);
    const [barangQuery, setBarangQuery] = useState('');
    const [order, setOrder] = useState<PengajuanItem | null>(null);
    const [placement, setPlacement] = useState<Record<string,number>>({});
    const [poForm, setPoForm] = useState({ id_supplier: '', catatan: '' });
    const [poLines, setPoLines] = useState<PilihanPo[]>([]);
    const available = pilihanPo.filter(p => p.id_cabang_pemohon === order?.id_cabang_pemohon
        && !poLines.some(line => line.id_barang === p.id_barang));
    const totalPo = poLines.reduce((sum, p) => sum + p.jumlah_pembelian * p.harga_beli, 0);

    // State Modal Pemeriksaan Gudang Pusat
    const [periksaItem, setPeriksaItem] = useState<PengajuanItem | null>(null);
    const [periksaForm, setPeriksaForm] = useState({
        tindakan: 'alokasi' as 'alokasi' | 'tolak' | 'revisi',
        jumlah_transfer: 0,
        jumlah_pembelian: 0,
        id_supplier: suppliers[0]?.id_supplier || '',
        harga_satuan: 0,
        catatan: '',
    });

    // State Modal Persetujuan Pemilik
    const [approvalPo, setApprovalPo] = useState<PoItem | null>(null);
    const [approvalForm, setApprovalForm] = useState({ status: 'disetujui', catatan: '' });

    // State Modal Input Penerimaan Barang PO
    const [isPenerimaanModalOpen, setIsPenerimaanModalOpen] = useState(false);
    const [penerimaanPoTarget, setPenerimaanPoTarget] = useState<PoItem | null>(null);
    const [selectedDetailItem, setSelectedDetailItem] = useState<DetailPoItem | null>(null);
    const [penerimaanForm, setPenerimaanForm] = useState({
        id_pembelian: '',
        id_detail_pembelian: '',
        id_barang: '',
        jumlah_datang: 1,
        jumlah_layak: 1,
        jumlah_ditolak: 0,
        kondisi_barang: 'Baik',
        lokasi_penerimaan: gudangPusat?.nama_toko || 'Gudang Utama',
        id_lokasi_penyimpanan: lokasiPenyimpananList[0]?.id_lokasi || '',
        catatan: '',
    });

    // State Modal View PO
    const [viewPo, setViewPo] = useState<PoItem | null>(null);

    const [ordering, setOrdering] = useState(false);
    const today = new Date().toLocaleDateString('sv-SE');
    const confirmation = useForm({ tanggal_pesan: today, estimasi: '', referensi: '', foto_bukti: null as File | null });
    const openPo = (po: PoItem, pesan = false) => {
        confirmation.reset();
        confirmation.clearErrors();
        setOrdering(pesan);
        setViewPo(po);
    };

    const handleTabChange = (tabName: string) => {
        setCurrentTab(tabName);
        router.get('/pengadaan', { tab: tabName, search }, { preserveState: true, preserveScroll: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/pengadaan', { tab: currentTab, search }, { preserveState: true });
    };

    const handleSimpanPengajuan = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(revision ? `/pengadaan/pengajuan/${revision}/revisi` : '/pengadaan/pengajuan', revision ? pengajuanForm : {
            lokasi_pemohon: pengajuanForm.lokasi_pemohon,
            status: pengajuanForm.status,
            alasan: pengajuanForm.alasan,
            items: [pengajuanForm, ...tambahan].map(({ id_barang, jumlah }) => ({ id_barang, jumlah })),
        }, {
            onError: errors => alert(Object.values(errors).join('\n')),
            onSuccess: () => {
                setIsAddPengajuanOpen(false);
                setPengajuanForm({
                    id_barang: barangs[0]?.id_barang || '',
                    jumlah: 1,
                    lokasi_pemohon: lokasiList[0]?.nama_toko || 'Cabang Kotagede',
                    alasan: '',
                    status: 'diajukan'
                });
            }
        });
    };

    const openPeriksaModal = (p: PengajuanItem) => {
        setPeriksaItem(p);
        const stokPusat = p.satu_cabang ? 0 : p.stok_pusat_tersedia || 0;
        // Alokasi awal: penuhi transfer semaksimal stok pusat yang ada, sisanya usulan pembelian
        const defaultTransfer = Math.min(stokPusat, p.jumlah);
        const defaultBeli = Math.max(0, p.jumlah - defaultTransfer);

        setPeriksaForm({
            tindakan: 'alokasi',
            jumlah_transfer: defaultTransfer,
            jumlah_pembelian: defaultBeli,
            id_supplier: suppliers[0]?.id_supplier || '',
            harga_satuan: p.harga_beli || 0,
            catatan: '',
        });
    };

    const handleSimpanPemeriksaan = (e: React.FormEvent) => {
        e.preventDefault();

        if (!periksaItem) {
            return;
        }

        if (periksaForm.tindakan === 'alokasi') {
            const transfer = Number(periksaForm.jumlah_transfer);
            const beli = Number(periksaForm.jumlah_pembelian);

            if (transfer + beli < 1 || transfer + beli > periksaItem.jumlah) {
                alert(`Total alokasi harus antara 1 dan ${periksaItem.jumlah} unit.`);

                return;
            }

            if (transfer > periksaItem.stok_pusat_tersedia) {
                alert(`Alokasi transfer (${transfer}) melebihi stok tersedia di gudang pusat (${periksaItem.stok_pusat_tersedia} unit).`);

                return;
            }
        }

        router.post(`/pengadaan/pengajuan/${periksaItem.id_pengajuan}/periksa`, periksaForm, {
            onError: errors => alert(Object.values(errors).join('\n')),
            onSuccess: () => setPeriksaItem(null)
        });
    };

    const handleSimpanApproval = (e: React.FormEvent) => {
        e.preventDefault();

        if (!approvalPo) {
            return;
        }

        router.post(`/pengadaan/po/${approvalPo.id_pembelian}/approve`, approvalForm, {
            onSuccess: () => setApprovalPo(null)
        });
    };

    const handleSimpanPo = (e: React.FormEvent) => {
        e.preventDefault();

        if (!order) {
            return;
        }

        router.post('/pengadaan/po', {
            id_supplier: poForm.id_supplier, id_cabang_penerima: order.id_cabang_pemohon,
            tanggal_pembelian: new Date().toLocaleDateString('sv-SE'), catatan: poForm.catatan,
            items: poLines.map(p => ({
                id_barang: p.id_barang, id_baris_pengajuan: p.id_baris_pengajuan,
                jumlah: p.jumlah_pembelian, harga_beli: p.harga_beli,
            })),
        }, {
            onError: errors => alert(Object.values(errors).join('\n')),
            onSuccess: () => {
                setOrder(null); setCurrentTab('po'); setSearch('');
                router.get('/pengadaan', { tab: 'po' });
            }
        });
    };

    const openPenerimaanModal = (po: PoItem) => {
        const branch = po.id_cabang_penerima || gudangPusat?.id_toko;
        const warehouse = lokasiPenyimpananList.find(l => l.id_cabang === branch && l.kode_lokasi.endsWith('-GDG'));
        setPlacement({});

        if (!warehouse) {
            alert('Gudang cabang penerima tidak aktif atau belum tersedia.');

            return;
        }

        setPenerimaanPoTarget(po);
        const unfulfilledItems = po.items?.filter(i => i.sisa_belum_diterima > 0) || [];
        const firstItem = unfulfilledItems[0] || po.items?.[0];

        if (firstItem) {
            setSelectedDetailItem(firstItem);
            setPenerimaanForm({
                id_pembelian: po.id_pembelian,
                id_detail_pembelian: firstItem.id_detail_pembelian,
                id_barang: firstItem.id_barang,
                jumlah_datang: firstItem.sisa_belum_diterima,
                jumlah_layak: firstItem.sisa_belum_diterima,
                jumlah_ditolak: 0,
                kondisi_barang: 'Baik',
                lokasi_penerimaan: warehouse.nama_cabang,
                id_lokasi_penyimpanan: warehouse.id_lokasi,
                catatan: '',
            });
        }

        setIsPenerimaanModalOpen(true);
    };

    const handleItemPenerimaanChange = (idBarang: string) => {
        setPlacement({});
        const item = penerimaanPoTarget?.items?.find(i => i.id_barang === idBarang);

        if (item) {
            setSelectedDetailItem(item);
            setPenerimaanForm({
                ...penerimaanForm,
                id_detail_pembelian: item.id_detail_pembelian,
                id_barang: idBarang,
                jumlah_datang: item.sisa_belum_diterima,
                jumlah_layak: item.sisa_belum_diterima,
                jumlah_ditolak: 0
            });
        }
    };

    const handleSimpanPenerimaan = (e: React.FormEvent) => {
        e.preventDefault();
        const datang = Number(penerimaanForm.jumlah_datang);
        const layak = Number(penerimaanForm.jumlah_layak);
        const tolak = Number(penerimaanForm.jumlah_ditolak);

        if (layak + tolak !== datang) {
            alert(`Total barang layak (${layak}) + barang ditolak (${tolak}) harus sama dengan barang datang (${datang}).`);

            return;
        }

        if (selectedDetailItem && layak > selectedDetailItem.sisa_belum_diterima) {
            alert(`Jumlah layak (${layak}) tidak boleh melampaui sisa pesanan (${selectedDetailItem.sisa_belum_diterima} unit).`);

            return;
        }

        const penempatan = Object.entries(placement).filter(([,qty]) => qty > 0).map(([id_lokasi, jumlah]) => ({id_lokasi, jumlah}));

        if (penempatan.length && penempatan.reduce((sum, row) => sum + row.jumlah, 0) !== layak) {
            alert('Jumlah penempatan harus sama dengan jumlah layak.');

            return;
        }

        router.post('/pengadaan/penerimaan', { ...penerimaanForm, penempatan }, {
            onError: errors => alert(Object.values(errors)[0]),
            onSuccess: () => setIsPenerimaanModalOpen(false)
        });
    };

    const getPengajuanStatusBadge = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'draf':
                return { label: 'Draf', color: 'bg-slate-100 text-slate-700 border-slate-200' };
            case 'revisi':
                return { label: 'Perlu Revisi', color: 'bg-amber-50 text-amber-700 border-amber-200' };
            case 'diajukan':
                return { label: 'Menunggu Pemeriksaan', color: 'bg-blue-50 text-blue-700 border-blue-200' };
            case 'diperiksa':
                return { label: 'Diperiksa', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
            case 'dalam pemenuhan':
                return { label: 'Dalam Pemenuhan', color: 'bg-amber-50 text-amber-800 border-amber-200' };
            case 'selesai':
                return { label: 'Selesai', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
            default:
                return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
        }
    };

    const getPoStatusBadge = (po: PoItem) => {
        const status = po.status;
        if (status === 'disetujui' && po.status_pesanan === 'dipesan') {
            return { label: 'Sudah Dipesan', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
        }
        switch (status) {
            case 'draf':
                return { label: 'Draf', color: 'bg-slate-100 text-slate-700 border-slate-200' };
            case 'menunggu_persetujuan':
                return { label: 'Menunggu Persetujuan Pemilik', color: 'bg-amber-50 text-amber-800 border-amber-200' };
            case 'disetujui':
                return { label: 'Disetujui Pemilik', color: 'bg-blue-50 text-blue-700 border-blue-200' };
            case 'ditolak':
                return { label: 'Ditolak Pemilik', color: 'bg-rose-50 text-rose-700 border-rose-200' };
            case 'diterima_sebagian':
                return { label: 'Diterima Sebagian', color: 'bg-purple-50 text-purple-700 border-purple-200' };
            case 'diterima':
                return { label: 'Diterima Lengkap', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
            default:
                return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
        }
    };

    return (
        <>
            <Head title="Pengadaan & Pembelian Barang" />

            <div className="operational-page">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
                                <ClipboardList className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                    Pengadaan Barang & Pembelian
                                </h1>
                                <p className="text-xs text-slate-500 mt-0.5">
                                Pemilik memutuskan pengajuan. Gudang memesan sesuai persetujuan dan mencatat penerimaan.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div hidden={canReview}>
                        <button
                                onClick={() => {
                                    setTambahan([]); setBarangQuery(''); setRevision(''); setPengajuanForm({id_barang: barangs[0]?.id_barang || '', jumlah:1, lokasi_pemohon:lokasiList[0]?.nama_toko || '', alasan:'', status:'diajukan'}); setIsAddPengajuanOpen(true);
                                }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                        >
                            <Plus className="w-4 h-4 text-blue-600" /> Buat Pengajuan Kebutuhan
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="purchase-tabs flex items-center border-b border-slate-200 gap-1 overflow-x-auto bg-white px-3 rounded-xl shadow-xs">
                    <button
                        onClick={() => handleTabChange('pengajuan')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'pengajuan'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <ClipboardList className="w-4 h-4" /><span className="md:hidden">Pengajuan</span><span className="hidden md:inline">Pengajuan Kebutuhan</span>
                        {jumlahDiajukan > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">
                                {jumlahDiajukan}
                            </span>
                        )}
                    </button>

                    {userRole === 'pemilik' && <button
                        onClick={() => handleTabChange('persetujuan')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'persetujuan'
                                ? 'border-amber-600 text-amber-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <FileCheck2 className="w-4 h-4 text-amber-600" /><span className="md:hidden">Persetujuan</span><span className="hidden md:inline">Menunggu Persetujuan</span>
                        {daftarPo.filter(p => p.status === 'menunggu_persetujuan').length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                                {daftarPo.filter(p => p.status === 'menunggu_persetujuan').length}
                            </span>
                        )}
                    </button>}

                    {canBuy && !canReview && <button
                        onClick={() => handleTabChange('po')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'po'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Layers className="w-4 h-4" /><span className="md:hidden">Pesanan</span><span className="hidden md:inline">Pesanan Pembelian / PO</span>
                    </button>}

                    {canBuy && !canReview && <button
                        onClick={() => handleTabChange('penerimaan')}
                        className={`px-4 py-3 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                            currentTab === 'penerimaan'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <PackageCheck className="w-4 h-4 text-emerald-600" /><span className="md:hidden">Penerimaan</span><span className="hidden md:inline">Penerimaan Barang</span>
                    </button>}
                </div>

                {/* TAB 1: PENGAJUAN KEBUTUHAN BARANG */}
                {currentTab === 'pengajuan' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-start gap-3">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">1</span>
                                <div>
                                    <div className="text-xs font-bold text-slate-900">Pengajuan dibuat</div>
                                    <div className="text-[11px] text-slate-500">Kasir, teknisi, atau gudang mengajukan kebutuhan barang.</div>
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-start gap-3">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">2</span>
                                <div>
                                    <div className="text-xs font-bold text-slate-900">Pemilik memeriksa & mengalokasikan</div>
                                    <div className="text-[11px] text-slate-500">Dipenuhi melalui transfer dari Gudang Pusat atau usulan pembelian.</div>
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-start gap-3">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-black text-amber-800">3</span>
                                <div>
                                    <div className="text-xs font-bold">Gudang membuat PO</div>
                                    <div className="text-xs">Pilih Buat PO pada pengajuan yang disetujui untuk pembelian.</div>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/50 p-4">
                                <form onSubmit={handleSearch} className="relative w-full md:w-80">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        placeholder="Cari ID pengajuan, barang, lokasi..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </form>
                                {userRole === 'pemilik' && (
                                    <label className="flex w-full items-center gap-2 text-xs font-semibold text-slate-600 md:w-auto">
                                        <span className="shrink-0">Cabang pemohon</span>
                                        <select
                                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                                            value={cabangPemohon}
                                            onChange={event => setCabangPemohon(event.target.value)}
                                        >
                                            <option value="">Semua cabang</option>
                                            {lokasiList.map(toko => (
                                                <option key={toko.id_toko} value={toko.id_toko}>{toko.nama_toko}</option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                                <div className="text-xs text-slate-500 md:ml-auto">
                                    Gudang Pusat Acuan: <strong className="text-slate-800">{gudangPusat?.nama_toko || 'Cabang Utama'}</strong>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="mobile-cards w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID & Tanggal</th>
                                            <th className="px-5 py-3.5">Barang & Alasan</th>
                                            <th className="px-5 py-3.5 text-center">Kebutuhan</th>
                                            <th className="px-5 py-3.5">Lokasi Pemohon</th>
                                            <th className="px-5 py-3.5 text-center">Stok Gudang Pusat</th>
                                            <th className="px-5 py-3.5 text-center">Pemenuhan</th>
                                            <th className="px-5 py-3.5">Status Pengajuan</th>
                                            <th className="sticky right-0 z-10 px-3 py-3 text-right shadow-[-4px_0_8px_-6px_#64748b] bg-slate-50">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {pengajuanTampil.map((p) => {
                                            const badge = getPengajuanStatusBadge(p.status);

                                            return (
                                                <tr key={p.id_pengajuan} className="hover:bg-slate-50/60 transition">
                                                    <td data-label="ID & Tanggal" className="px-5 py-3.5 font-mono font-bold text-blue-700">
                                                        {p.id_pengajuan}
                                                        <div className="text-[10px] text-slate-400 font-normal">{p.tanggal_pengajuan}</div>
                                                    </td>
                                                    <td data-label="Barang & Alasan" className="px-5 py-3.5">
                                                        <div className="font-bold text-slate-900">{p.nama_barang}</div>
                                                        <div className="text-[11px] text-slate-500">Alasan: {p.alasan || '-'}</div>
                                                <div className="text-xs text-slate-500">{p.nama_pemohon} · {p.details[0]?.status_keputusan}</div>
                                                    </td>
                                                    <td data-label="Kebutuhan" className="px-5 py-3.5 text-center font-extrabold text-slate-900">
                                                        {p.jumlah} {p.satuan || 'Pcs'}
                                                    </td>
                                                    <td data-label="Lokasi Pemohon" className="px-5 py-3.5 font-semibold text-slate-700">
                                                        {p.lokasi_pemohon}
                                                    </td>
                                                    <td data-label="Stok Gudang Pusat" className="px-5 py-3.5 text-center">
                                                        <span className={`inline-flex px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                                                            p.stok_pusat_tersedia >= p.jumlah
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                                        }`}>
                                                            {p.stok_pusat_tersedia} {p.satuan || 'Pcs'}
                                                        </span>
                                                    </td>
                                                    <td data-label="Pemenuhan" className="px-5 py-3.5 text-center">
                                                        {p.jumlah_transfer > 0 || p.jumlah_pembelian > 0 ? (
                                                            <div className="flex flex-col gap-0.5 text-[10px]">
                                                                {p.jumlah_transfer > 0 && (
                                                                    <span className="font-semibold text-blue-700">Transfer: {p.jumlah_transfer}</span>
                                                                )}
                                                                {p.jumlah_pembelian > 0 && (
                                                                    <span className="font-semibold text-amber-700">Beli: {p.jumlah_pembelian}</span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-400">-</span>
                                                        )}
                                                    </td>
                                                    <td data-label="Status Pengajuan" className="px-5 py-3.5">
                                                        <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.color}`}>
                                                            {badge.label}
                                                        </span>
                                                        {p.hasil_pemeriksaan && (
                                                            <div className="text-[10px] text-slate-500 mt-1 max-w-xs">{p.hasil_pemeriksaan}</div>
                                                        )}
                                                    </td>
                                                    <td data-label="Aksi" className="sticky right-0 z-10 px-3 py-3 text-right shadow-[-4px_0_8px_-6px_#64748b] bg-white [&_button]:whitespace-nowrap [&_button]:min-h-8">
                                            {['revisi','draf'].includes(p.status) && p.id_pengaju === me.id_pengguna && <button className="text-blue-700" onClick={() => {
                                                setRevision(p.id_pengajuan);
                                                setPengajuanForm({id_barang:p.id_barang, lokasi_pemohon:p.lokasi_pemohon, jumlah:p.jumlah, alasan:p.alasan ?? '', status:'diajukan'});
                                                setIsAddPengajuanOpen(true);
                                            }}>Edit & kirim</button>}
                                            {canBuy && p.status === 'dalam pemenuhan' && p.jumlah_pembelian > 0 && !p.id_pembelian && p.details.length > 0 &&
                                                <button className="rounded-lg bg-blue-600 px-3 py-2 text-white" onClick={() => {
                                                    setOrder(p);
                                                    setPoLines([{ ...p, id_baris_pengajuan: p.details[0].id_baris_pengajuan, harga_beli: Number(p.harga_beli) }]);
                                                    setPoForm({ id_supplier: suppliers[0]?.id_supplier ?? '', catatan:'' });
                                                }}>Buat PO</button>}
                                                        {inArray(p.status, ['diajukan', 'diperiksa']) && (
                                                            canReview ? (
                                                                <button
                                                                    onClick={() => openPeriksaModal(p)}
                                                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition"
                                                                >
                                                                    <ArrowRight className="w-3.5 h-3.5" /> Periksa & Alokasikan
                                                                </button>
                                                            ) : (
                                                                <span className="text-[10px] font-bold text-slate-500">
                                                                    Menunggu pemeriksaan Pemilik
                                                                </span>
                                                            )
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {pengajuanTampil.length === 0 && (
                                            <tr>
                                                <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                                    Tidak ada data pengajuan kebutuhan yang ditemukan.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: PERSETUJUAN PEMBELIAN (PEMILIK TOKO) */}
                {currentTab === 'persetujuan' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-amber-50/40 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <FileCheck2 className="w-5 h-5 text-amber-600" />
                                    <div>
                                        <h2 className="font-bold text-slate-900 text-sm">Otorisasi Pembelian oleh Pemilik Toko</h2>
                                        <p className="text-xs text-slate-500">Usulan pembelian dari gudang atau cabang yang menunggu keputusan pemilik.</p>
                                    </div>
                                </div>
                                <span className="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full">
                                    {daftarPo.filter(p => p.status === 'menunggu_persetujuan').length} Menunggu Persetujuan
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="mobile-cards w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID PO</th>
                                            <th className="px-5 py-3.5">Tanggal</th>
                                            <th className="px-5 py-3.5">Supplier</th>
                                            <th className="px-5 py-3.5">Item Barang</th>
                                            <th className="px-5 py-3.5 text-right">Total Anggaran</th>
                                            <th className="px-5 py-3.5">Diajukan Oleh</th>
                                            <th className="px-5 py-3.5 text-center">Status Keputusan</th>
                                            <th className="px-5 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {daftarPo.filter(p => p.status === 'menunggu_persetujuan').map((po) => {
                                            const badge = getPoStatusBadge(po);

                                            return (
                                                <tr key={po.id_pembelian} className="hover:bg-slate-50/60 transition">
                                                    <td data-label="ID PO" className="px-5 py-3.5 font-mono font-bold text-indigo-700">
                                                        {po.id_pembelian}
                                                    </td>
                                                    <td data-label="Tanggal" className="px-5 py-3.5 text-slate-600">{po.tanggal_pembelian}</td>
                                                    <td data-label="Supplier" className="px-5 py-3.5 font-semibold text-slate-900">
                                                        {po.nama_supplier || 'Supplier'}
                                                    </td>
                                                    <td data-label="Item Barang" className="px-5 py-3.5">
                                                        <div className="flex flex-wrap gap-1">
                                                            {po.items?.map((it, idx) => (
                                                                <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px]">
                                                                    {it.nama_barang} &times; {it.jumlah}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td data-label="Total Anggaran" className="px-5 py-3.5 text-right font-black text-slate-900">
                                                        Rp {Number(po.total_pembelian).toLocaleString('id-ID')}
                                                    </td>
                                                    <td data-label="Diajukan Oleh" className="px-5 py-3.5 text-slate-600">{po.diajukan_oleh || 'Staf Gudang'}</td>
                                                    <td data-label="Status Keputusan" className="px-5 py-3.5 text-center">
                                                        <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.color}`}>
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td data-label="Aksi" className="px-5 py-3.5 text-right">
                                                        {po.status === 'menunggu_persetujuan' && (
                                                            userRole === 'pemilik' ? (
                                                                <button
                                                                    onClick={() => {
                                                                        setApprovalPo(po);
                                                                        setApprovalForm({ status: 'disetujui', catatan: '' });
                                                                    }}
                                                                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold shadow-xs transition"
                                                                >
                                                                    Beri Keputusan
                                                                </button>
                                                            ) : (
                                                                <span className="text-[11px] text-amber-700 italic">
                                                                    Menunggu Pemilik
                                                                </span>
                                                            )
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {daftarPo.length === 0 && (
                                            <tr>
                                                <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                                    Tidak ada data pesanan pembelian.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: PESANAN PEMBELIAN / PO */}
                {currentTab === 'po' && (
                    <div className="space-y-4">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                                <form onSubmit={handleSearch} className="relative w-full md:w-80">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        placeholder="Cari ID PO, supplier..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </form>
                                <div className="text-xs text-slate-500">
                            Untuk membuat PO, buka Pengajuan Kebutuhan lalu pilih Buat PO pada pengajuan yang disetujui.
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="mobile-cards w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID PO</th>
                                            <th className="px-5 py-3.5">Tanggal</th>
                                            <th className="px-5 py-3.5">Supplier</th>
                                            <th className="px-5 py-3.5">Status PO</th>
                                            <th className="px-5 py-3.5 text-right">Total Biaya</th>
                                            <th className="px-5 py-3.5 text-center">Status Penerimaan</th>
                                            <th className="sticky right-0 z-10 px-3 py-3 text-right shadow-[-4px_0_8px_-6px_#64748b] bg-slate-50">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {daftarPo.map((po) => {
                                            const badge = getPoStatusBadge(po);
                                            const canReceive = po.bisa_terima && !po.semua_diterima;

                                            return (
                                                <tr key={po.id_pembelian} className="hover:bg-slate-50/60 transition">
                                                    <td data-label="ID PO" className="px-5 py-3.5 font-mono font-bold text-indigo-700">
                                                        {po.id_pembelian}
                                                    </td>
                                                    <td data-label="Tanggal" className="px-5 py-3.5 text-slate-600">{po.tanggal_pembelian}</td>
                                                    <td data-label="Supplier" className="px-5 py-3.5 font-semibold text-slate-900">
                                                        {po.nama_supplier}
                                                    </td>
                                                    <td data-label="Status PO" className="px-5 py-3.5">
                                                        <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.color}`}>
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td data-label="Total Biaya" className="px-5 py-3.5 text-right font-black text-slate-900">
                                                        Rp {Number(po.total_pembelian).toLocaleString('id-ID')}
                                                    </td>
                                                    <td data-label="Status Penerimaan" className="px-5 py-3.5 text-center">
                                                        {po.semua_diterima ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                                                <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Diterima
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] text-slate-500">
                                                                {po.bisa_pesan ? 'Belum dipesan' : canReceive ? (po.status === 'diterima_sebagian' ? 'Belum lengkap' : 'Menunggu barang') : '-'}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td data-label="Aksi" className="sticky right-0 z-10 px-3 py-3 text-right shadow-[-4px_0_8px_-6px_#64748b] bg-white [&_button]:whitespace-nowrap [&_button]:min-h-8">
                                                        <div className="flex flex-col items-end gap-2">
                                                        <button
                                                            onClick={() => openPo(po)}
                                                            className="px-2.5 py-1 text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg font-bold"
                                                        >
                                                            Rincian
                                                        </button>
                                                        {po.bisa_pesan && (
                                                            <button onClick={() => openPo(po, true)}
                                                                className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white hover:bg-indigo-700">
                                                                Pesan ke Supplier
                                                            </button>
                                                        )}
                                                        {canReceive && (
                                                            <button
                                                                onClick={() => openPenerimaanModal(po)}
                                                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs transition"
                                                            >
                                                                {po.status === 'diterima_sebagian' ? 'Terima Sisa Barang' : 'Terima Barang'}
                                                            </button>
                                                        )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: RIWAYAT PENERIMAAN BARANG SUPPLIER */}
                {currentTab === 'penerimaan' && (
                    <div className="space-y-4">
                        <SampahSurat items={sampahSurat} role={userRole}>
                        <form onSubmit={handleSearch} className="flex gap-2">
                            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nomor PO, penerimaan, atau supplier"
                                className="w-full max-w-md rounded-xl border border-slate-200 px-4 py-2 text-sm" />
                            <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Cari</button>
                        </form>
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="font-bold text-slate-900 text-sm">Riwayat Pemeriksaan & Penerimaan Fisik dari Supplier</h2>
                                    <p className="text-xs text-slate-500">
                                        Informasi terpisah: Dipesan, Datang, Layak (masuk stok), Ditolak/Rusak (tidak masuk stok), dan Sisa Pesanan.
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="mobile-cards w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="px-5 py-3.5">ID Terima & Tanggal</th>
                                            <th className="px-5 py-3.5">No. PO & Supplier</th>
                                            <th className="px-5 py-3.5">Barang</th>
                                            <th className="px-5 py-3.5 text-center">Jumlah Datang</th>
                                            <th className="px-5 py-3.5 text-center">Diterima Layak (Stok +)</th>
                                            <th className="px-5 py-3.5 text-center">Ditolak / Rusak</th>
                                            <th className="px-5 py-3.5">Kondisi & Catatan</th>
                                            <th className="px-5 py-3.5">Lokasi Penerimaan</th>
                                            <th className="px-5 py-3.5">Penerima</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {riwayatPenerimaan.map((pb) => (
                                            <tr key={pb.id_penerimaan} className="hover:bg-slate-50/60 transition">
                                                <td data-label="ID Terima & Tanggal" className="px-5 py-3.5 font-mono font-bold text-emerald-700">
                                                    {pb.id_penerimaan}
                                                    {['pemilik', 'admin', 'gudang'].includes(userRole) && (
                                                        <DetailPenerimaan key={suratSupplier[pb.id_penerimaan]?.id || 'baru'} item={pb} doc={suratSupplier[pb.id_penerimaan]} />
                                                    )}
                                                    <div className="text-[10px] text-slate-400 font-normal">{pb.tanggal_terima}</div>
                                                </td>
                                                <td data-label="No. PO & Supplier" className="px-5 py-3.5 font-semibold text-slate-900">
                                                    <span className="font-mono text-indigo-700">{pb.nomor_pesanan || pb.id_pembelian}</span>
                                                    <div className="text-[10px] text-slate-500">{pb.nama_supplier}</div>
                                                </td>
                                                <td data-label="Barang" className="px-5 py-3.5 font-bold text-slate-900">
                                                    {pb.nama_barang}
                                                    <div className="text-[10px] text-slate-400 font-normal">Dipesan: {pb.jumlah_dipesan} {pb.satuan}</div>
                                                </td>
                                                <td data-label="Jumlah Datang" className="px-5 py-3.5 text-center font-bold text-slate-800">
                                                    {pb.jumlah_diterima} {pb.satuan}
                                                </td>
                                                <td data-label="Diterima Layak (Stok +)" className="px-5 py-3.5 text-center font-black text-emerald-700">
                                                    +{pb.jumlah_layak ?? pb.jumlah_diterima} {pb.satuan}
                                                </td>
                                                <td data-label="Ditolak / Rusak" className="px-5 py-3.5 text-center">
                                                    {pb.jumlah_ditolak > 0 ? (
                                                        <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                                            {pb.jumlah_ditolak} {pb.satuan}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">0</span>
                                                    )}
                                                </td>
                                                <td data-label="Kondisi & Catatan" className="px-5 py-3.5">
                                                    <div className="font-medium text-slate-800">{pb.kondisi_barang}</div>
                                                    {pb.catatan && <div className="text-[10px] text-slate-500 italic">{pb.catatan}</div>}
                                                </td>
                                                <td data-label="Lokasi Penerimaan" className="px-5 py-3.5 font-semibold text-slate-700">
                                                    {pb.lokasi_penerimaan}
                                                </td>
                                                <td data-label="Penerima" className="px-5 py-3.5 text-slate-600">
                                                    {pb.diterima_oleh || 'Staf Gudang'}
                                                </td>
                                            </tr>
                                        ))}
                                        {riwayatPenerimaan.length === 0 && (
                                            <tr>
                                                <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                                                    Belum ada riwayat penerimaan barang dari supplier.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        </SampahSurat>
                    </div>
                )}

                {order && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
                    <form className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 text-sm" onSubmit={handleSimpanPo}>
                        <h2 className="font-bold">Draf PO &middot; {order.lokasi_pemohon}</h2>
                        <label className="block">Supplier<select required className="block w-full rounded border p-2" value={poForm.id_supplier} onChange={e=>setPoForm({...poForm,id_supplier:e.target.value})}>
                            {suppliers.map(s=><option key={s.id_supplier} value={s.id_supplier}>{s.nama_supplier}</option>)}
                        </select></label>
                        {poLines.map((line, i) => (
                            <div key={line.id_baris_pengajuan} className="space-y-2 rounded-xl border p-3">
                                <div className="flex justify-between gap-2">
                                    <strong>{line.nama_barang} &times; {line.jumlah_pembelian}</strong>
                                    {i > 0 && <button type="button" className="text-rose-700" onClick={() => setPoLines(poLines.filter(p => p !== line))}>Hapus</button>}
                                </div>
                                <p className="text-xs text-slate-500">{line.id_pengajuan}</p>
                                <label>Harga beli per unit (Rp)
                                    <input className="block w-full rounded border p-2" type="number" required min="0" value={line.harga_beli}
                                        onChange={e => setPoLines(poLines.map(p => p === line ? {...p, harga_beli: Number(e.target.value)} : p))} />
                                </label>
                                <p className="text-right text-xs">Subtotal Rp {(line.jumlah_pembelian * line.harga_beli).toLocaleString('id-ID')}</p>
                            </div>
                        ))}
                        {available.length > 0 && <label className="block">Tambah barang yang disetujui untuk cabang ini
                            <select className="mt-1 w-full rounded-lg border p-2" value="" onChange={e => {
                                const line = available.find(p => p.id_baris_pengajuan === e.target.value);
                                if (line) setPoLines([...poLines, {...line, harga_beli: Number(line.harga_beli)}]);
                            }}>
                                <option value="">Pilih barang untuk supplier yang sama</option>
                                {available.map(p => <option key={p.id_baris_pengajuan} value={p.id_baris_pengajuan}>{p.nama_barang} ({p.jumlah_pembelian}) - {p.id_pengajuan}</option>)}
                            </select>
                        </label>}
                        <input className="w-full rounded border p-2" placeholder="Catatan" maxLength={200} value={poForm.catatan} onChange={e=>setPoForm({...poForm,catatan:e.target.value})}/>
                        <p>Total Rp {totalPo.toLocaleString('id-ID')}</p>
                        <button type="button" onClick={()=>setOrder(null)}>Batal</button>
                        <button className="ml-4 rounded-lg bg-blue-600 p-2 text-white">Simpan Draf PO</button>
                    </form>
                </div>}
                {isAddPengajuanOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md max-h-[90vh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">Pengajuan Kebutuhan Barang</h3>
                            <p className="text-xs text-slate-500 mb-4">Pengajuan dan pemeriksaan belum mengubah stok fisik.</p>

                            <form onSubmit={handleSimpanPengajuan} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Barang</label>
                                {!revision && <input type="search" className="mb-2 w-full rounded-lg border px-3 py-2 text-xs" placeholder="Cari kode atau nama barang" value={barangQuery} onChange={e => {
                                    setBarangQuery(e.target.value);
                                    setPengajuanForm({...pengajuanForm, id_barang: ''});
                                }} />}
                                    <select
                                        value={pengajuanForm.id_barang} disabled={!!revision}
                                        onChange={(e) => setPengajuanForm({ ...pengajuanForm, id_barang: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    >
                                    <option value="">Pilih barang</option>
                                    {barangs.filter(b => revision || !tambahan.some(row => row.id_barang === b.id_barang) && (b.id_barang + ' ' + b.nama_barang).toLowerCase().includes(barangQuery.trim().toLowerCase())).map(b => (
                                            <option key={b.id_barang} value={b.id_barang}>
                                                {b.nama_barang} ({b.id_barang})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Kebutuhan</label>
                                        <input
                                            type="number"
                                            value={pengajuanForm.jumlah}
                                            onChange={(e) => setPengajuanForm({ ...pengajuanForm, jumlah: Number(e.target.value) })}
                                            min="1"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Pemohon</label>
                                        <select
                                            value={pengajuanForm.lokasi_pemohon} disabled={!!revision}
                                            onChange={(e) => setPengajuanForm({ ...pengajuanForm, lokasi_pemohon: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        >
                                            {lokasiList.map(l => (
                                                <option key={l.id_toko} value={l.nama_toko}>{l.nama_toko}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <RiwayatKebutuhan barang={pengajuanForm.id_barang} cabang={lokasiList.find(t => t.nama_toko === pengajuanForm.lokasi_pemohon)?.id_toko} />
                                {!revision && <>
                                    {tambahan.map((row, i) => {
                                        const update = (changes: Partial<typeof row>) => setTambahan(tambahan.map(r => r === row ? {...r, ...changes} : r));

                                        return (
                                            <fieldset key={i} className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs">
                                                <div className="flex items-center justify-between">
                                                    <strong>Barang {i + 2}</strong>
                                                    <button type="button" className="text-rose-700" onClick={() => setTambahan(tambahan.filter(r => r !== row))}>Hapus</button>
                                                </div>
                                                <input type="search" className="w-full rounded-lg border p-2" placeholder="Cari kode atau nama barang" value={row.query}
                                                    onChange={e => update({query: e.target.value, id_barang: ''})} />
                                                <select required aria-label={`Barang ${i + 2}`} className="w-full rounded-lg border p-2" value={row.id_barang}
                                                    onChange={e => update({id_barang: e.target.value})}>
                                                    <option value="">Pilih barang</option>
                                                    {barangs.filter(b => b.id_barang !== pengajuanForm.id_barang
                                                        && !tambahan.some(r => r !== row && r.id_barang === b.id_barang)
                                                        && (b.id_barang + ' ' + b.nama_barang).toLowerCase().includes(row.query.trim().toLowerCase()))
                                                        .map(b => <option key={b.id_barang} value={b.id_barang}>{b.nama_barang} ({b.id_barang})</option>)}
                                                </select>
                                                <label className="block">Jumlah kebutuhan
                                                    <input type="number" required min="1" className="mt-1 w-full rounded-lg border p-2" value={row.jumlah} onChange={e => update({jumlah: Number(e.target.value)})} />
                                                </label>
                                                {row.id_barang && <RiwayatKebutuhan key={row.id_barang} barang={row.id_barang} cabang={lokasiList.find(t => t.nama_toko === pengajuanForm.lokasi_pemohon)?.id_toko} />}
                                            </fieldset>
                                        );
                                    })}
                                    <button type="button" className="w-full rounded-xl border border-dashed border-blue-400 p-2 text-sm font-semibold text-blue-700"
                                        disabled={tambahan.length + 1 >= barangs.length}
                                        onClick={() => setTambahan([...tambahan, {id_barang: '', jumlah: 1, query: ''}])}>+ Tambah Barang</button>
                                    <p className="text-xs text-slate-500">Pemilik memeriksa tiap barang secara terpisah. Gabungkan barang yang disetujui saat membuat PO.</p>
                                </>}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan Kebutuhan</label>
                                    <textarea
                                        value={pengajuanForm.alasan}
                                        onChange={(e) => setPengajuanForm({ ...pengajuanForm, alasan: e.target.value })}
                                        rows={2}
                                        placeholder="Contoh: Stok toko habis untuk melayani pelanggan servis..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status Penyimpanan</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setPengajuanForm({ ...pengajuanForm, status: 'diajukan' })}
                                            className={`p-2.5 rounded-xl border text-xs font-bold text-center transition ${
                                                pengajuanForm.status === 'diajukan'
                                                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            Langsung Diajukan
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPengajuanForm({ ...pengajuanForm, status: 'draf' })}
                                            className={`p-2.5 rounded-xl border text-xs font-bold text-center transition ${
                                                pengajuanForm.status === 'draf'
                                                    ? 'border-slate-600 bg-slate-100 text-slate-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            Simpan Draf
                                        </button>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddPengajuanOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                                    >
                                        Simpan Pengajuan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 2: PEMERIKSAAN GUDANG PUSAT (SPLIT ALOKASI TRANSFER & PEMBELIAN) */}
                {periksaItem && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-lg max-h-[90vh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">Keputusan Pemilik</h3>
                            <p className="text-xs text-slate-500 mb-3">
                                Rujukan: <strong>{periksaItem.id_pengajuan}</strong> &bull; Barang: <strong>{periksaItem.nama_barang}</strong>
                            </p>

                            <div className="p-3.5 bg-slate-50 rounded-xl mb-4 text-xs space-y-1.5 border border-slate-200/70">
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Lokasi Pemohon:</span>
                                    <span className="font-bold text-slate-900">{periksaItem.lokasi_pemohon}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Jumlah Kebutuhan:</span>
                                    <span className="font-extrabold text-blue-700">{periksaItem.jumlah} {periksaItem.satuan || 'Pcs'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Alasan:</span>
                                    <span className="text-slate-800 italic">{periksaItem.alasan || '-'}</span>
                                </div>
                                <div className="flex justify-between pt-1 border-t border-slate-200">
                                    <span className="text-slate-700 font-semibold">Stok Tersedia di {periksaItem.nama_gudang_pusat || 'Gudang Pusat'}:</span>
                                    <span className={`font-black ${periksaItem.stok_pusat_tersedia >= periksaItem.jumlah ? 'text-emerald-700' : 'text-amber-700'}`}>
                                        {periksaItem.stok_pusat_tersedia} {periksaItem.satuan || 'Pcs'}
                                    </span>
                                </div>
                            </div>

                            <RiwayatKebutuhan barang={periksaItem.id_barang} cabang={periksaItem.id_cabang_pemohon} />
                            <form onSubmit={handleSimpanPemeriksaan} className="space-y-4">
                                <div>
                                    <fieldset>
                                        <legend className="mb-2 text-xs font-semibold text-slate-700">Keputusan Pemeriksaan</legend>
                                        <div className="grid gap-2 sm:grid-cols-3">
                                            {([
                                                ['alokasi', 'Alokasikan Pemenuhan', 'border-blue-600 bg-blue-50 text-blue-800'],
                                                ['revisi', 'Minta Revisi', 'border-amber-600 bg-amber-50 text-amber-900'],
                                                ['tolak', 'Tolak Pengajuan', 'border-rose-600 bg-rose-50 text-rose-800'],
                                            ] as const).map(([tindakan, label, active]) => (
                                                <button
                                                    key={tindakan}
                                                    type="button"
                                                    aria-pressed={periksaForm.tindakan === tindakan}
                                                    onClick={() => setPeriksaForm({ ...periksaForm, tindakan })}
                                                    className={`min-h-11 rounded-xl border px-2 py-2 text-center text-xs font-bold transition ${
                                                        periksaForm.tindakan === tindakan ? active : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    </fieldset>
                                </div>

                                {periksaForm.tindakan === 'alokasi' && (
                                    <div className="space-y-3 p-3.5 bg-blue-50/40 rounded-xl border border-blue-100">
                                        <div className="text-[11px] text-blue-800 font-bold">
                                            Skema Pemenuhan (Transfer + Pembelian maksimal {periksaItem.jumlah} Unit):
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                                    {periksaItem.satu_cabang ? 'Satu cabang · Gunakan distribusi internal' : 'Penuhi via Transfer (Maks. ' + periksaItem.stok_pusat_tersedia + ')'}
                                                </label>
                                                <input
                                                    type="number"
                                                    value={periksaForm.jumlah_transfer}
                                                    onChange={(e) => {
                                                        const val = Number(e.target.value);
                                                        const diff = Math.max(0, periksaItem.jumlah - val);
                                                        setPeriksaForm({
                                                            ...periksaForm,
                                                            jumlah_transfer: val,
                                                            jumlah_pembelian: diff
                                                        });
                                                    }}
                                                    min="0"
                                                    disabled={periksaItem.satu_cabang}
                                                    max={periksaItem.satu_cabang ? 0 : periksaItem.stok_pusat_tersedia}
                                                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                                    Usulkan Beli ke Supplier
                                                </label>
                                                <input
                                                    type="number"
                                                    value={periksaForm.jumlah_pembelian}
                                                    onChange={(e) => setPeriksaForm({ ...periksaForm, jumlah_pembelian: Number(e.target.value) })}
                                                    min="0"
                                                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                    required
                                                />
                                            </div>
                                        </div>

                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Hasil Pemeriksaan</label>
                                    <textarea
                                        value={periksaForm.catatan} required={periksaForm.tindakan !== 'alokasi'}
                                        onChange={(e) => setPeriksaForm({ ...periksaForm, catatan: e.target.value })}
                                        rows={2}
                                        placeholder="Catatan hasil verifikasi stok..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setPeriksaItem(null)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs"
                                    >
                                        Simpan Pemeriksaan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 3: KEPUTUSAN PERSETUJUAN PEMILIK (PO) */}
                {approvalPo && userRole === 'pemilik' && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                Keputusan Otorisasi PO ({approvalPo.id_pembelian})
                            </h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Supplier: <strong>{approvalPo.nama_supplier}</strong> &bull; Total: <strong>Rp {Number(approvalPo.total_pembelian).toLocaleString('id-ID')}</strong>
                            </p>

                            <form onSubmit={handleSimpanApproval} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Keputusan</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setApprovalForm({ ...approvalForm, status: 'disetujui' })}
                                            className={`p-3 rounded-xl border text-xs font-bold text-center transition ${
                                                approvalForm.status === 'disetujui'
                                                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            ✓ Setujui Pembelian
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setApprovalForm({ ...approvalForm, status: 'ditolak' })}
                                            className={`p-3 rounded-xl border text-xs font-bold text-center transition ${
                                                approvalForm.status === 'ditolak'
                                                    ? 'border-rose-600 bg-rose-50 text-rose-800'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            ✕ Tolak Usulan
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan / Alasan</label>
                                    <textarea
                                        value={approvalForm.catatan}
                                        onChange={(e) => setApprovalForm({ ...approvalForm, catatan: e.target.value })}
                                        rows={2}
                                        placeholder="Catatan anggaran atau syarat khusus..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setApprovalPo(null)}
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

                {/* MODAL 4: INPUT PENERIMAAN BARANG DARI SUPPLIER (PARSIAL, LAYAK, RUSAK) */}
                {isPenerimaanModalOpen && penerimaanPoTarget && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md max-h-[90vh] overflow-y-auto w-full p-6 shadow-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 text-lg mb-1">
                                Penerimaan Barang PO: {penerimaanPoTarget.id_pembelian}
                            </h3>
                            <p className="text-xs text-slate-500 mb-3">
                                Supplier: <strong>{penerimaanPoTarget.nama_supplier}</strong>
                            </p>

                            <form onSubmit={handleSimpanPenerimaan} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Item Barang dari PO</label>
                                    <select
                                        value={penerimaanForm.id_barang}
                                        onChange={(e) => handleItemPenerimaanChange(e.target.value)}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        required
                                    >
                                        {penerimaanPoTarget.items?.filter(it => it.sisa_belum_diterima > 0).map(it => (
                                            <option key={it.id_barang} value={it.id_barang}>
                                                {it.nama_barang} (Dipesan: {it.jumlah}, Sisa: {it.sisa_belum_diterima} {it.satuan})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {selectedDetailItem && (
                                    <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 border border-slate-200">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Jumlah Dipesan:</span>
                                            <span className="font-bold text-slate-900">{selectedDetailItem.jumlah} {selectedDetailItem.satuan}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Sudah Diterima Layak Sebelumnya:</span>
                                            <span className="font-bold text-emerald-700">{selectedDetailItem.total_diterima_layak} {selectedDetailItem.satuan}</span>
                                        </div>
                                        <div className="flex justify-between font-bold text-blue-900 pt-1 border-t border-slate-200">
                                            <span>Sisa Pesanan Belum Terpenuhi:</span>
                                            <span>{selectedDetailItem.sisa_belum_diterima} {selectedDetailItem.satuan}</span>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Fisik Datang Saat Ini</label>
                                    <input
                                        type="number"
                                        value={penerimaanForm.jumlah_datang}
                                        onChange={(e) => {
                                            const datang = Number(e.target.value);
                                            setPenerimaanForm({
                                                ...penerimaanForm,
                                                jumlah_datang: datang,
                                                jumlah_layak: datang,
                                                jumlah_ditolak: 0
                                            });
                                        }}
                                        min="1"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-emerald-800 mb-1">
                                            Jumlah Layak (Menambah Stok)
                                        </label>
                                        <input
                                            type="number"
                                            value={penerimaanForm.jumlah_layak}
                                            onChange={(e) => {
                                                const layak = Number(e.target.value);
                                                const tolak = Math.max(0, penerimaanForm.jumlah_datang - layak);
                                                setPenerimaanForm({
                                                    ...penerimaanForm,
                                                    jumlah_layak: layak,
                                                    jumlah_ditolak: tolak
                                                });
                                            }}
                                            min="0"
                                            max={selectedDetailItem?.sisa_belum_diterima}
                                            className="w-full px-3.5 py-2 border border-emerald-300 rounded-xl text-xs bg-emerald-50/30"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-rose-800 mb-1">
                                            Ditolak / Rusak (Tidak Masuk Stok)
                                        </label>
                                        <input
                                            type="number"
                                            value={penerimaanForm.jumlah_ditolak}
                                            onChange={(e) => {
                                                const tolak = Number(e.target.value);
                                                const layak = Math.max(0, penerimaanForm.jumlah_datang - tolak);
                                                setPenerimaanForm({
                                                    ...penerimaanForm,
                                                    jumlah_ditolak: tolak,
                                                    jumlah_layak: layak
                                                });
                                            }}
                                            min="0"
                                            className="w-full px-3.5 py-2 border border-rose-300 rounded-xl text-xs bg-rose-50/30"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kondisi Barang Fisik</label>
                                        <select
                                            value={penerimaanForm.kondisi_barang}
                                            onChange={(e) => setPenerimaanForm({ ...penerimaanForm, kondisi_barang: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            <option value="Baik">Baik & Sesuai Segel</option>
                                            <option value="Rusak Sebagian Kemasan">Rusak Sebagian Kemasan</option>
                                            <option value="Cacat Produksi">Cacat Produksi / Rusak Total</option>
                                            <option value="Tidak Sesuai Spesifikasi">Tidak Sesuai Spesifikasi</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penyimpanan Tujuan</label>
                                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                                            {penerimaanForm.lokasi_penerimaan} / {lokasiPenyimpananList.find(l => l.id_lokasi === penerimaanForm.id_lokasi_penyimpanan)?.kode_lokasi}
                                        </div>
                                    </div>
                                </div>

                                <details className="rounded-xl border p-3 text-xs">
                                    <summary>Atur penempatan unit layak (default seluruhnya ke gudang)</summary>
                                    {lokasiPenyimpananList.filter(l => l.id_cabang === (penerimaanPoTarget.id_cabang_penerima || gudangPusat?.id_toko)).map(l =>
                                        <label className="mt-1 flex justify-between" key={l.id_lokasi}>{l.kode_lokasi} · {l.nama_lokasi}
                                            <input type="number" min="0" max={penerimaanForm.jumlah_layak} className="w-20 rounded border p-1" value={placement[l.id_lokasi] ?? 0} onChange={e => setPlacement({...placement,[l.id_lokasi]:Number(e.target.value)})}/>
                                        </label>)}
                                    <p>Dialokasikan {Object.values(placement).reduce((a,b)=>a+b,0)} dari {penerimaanForm.jumlah_layak}</p>
                                </details>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Penerima</label>
                                    <input
                                        type="text"
                                        value={penerimaanForm.catatan}
                                        onChange={(e) => setPenerimaanForm({ ...penerimaanForm, catatan: e.target.value })}
                                        placeholder="Surat jalan, keterangan barang rusak..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsPenerimaanModalOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs"
                                    >
                                        Konfirmasi Tambah Stok ({penerimaanForm.jumlah_layak} Unit)
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL 5: DETAIL PO */}
                {viewPo && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white max-h-[90dvh] overflow-y-auto rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
                            <div className="flex items-center justify-between border-b pb-3 mb-4">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-lg">{ordering ? 'Pesan ke Supplier' : 'Rincian PO'} &middot; {viewPo.id_pembelian}</h3>
                                    <p className="text-xs text-slate-500">Supplier: {viewPo.nama_supplier} &bull; Status: {getPoStatusBadge(viewPo).label}</p>
                                </div>
                                <button disabled={confirmation.processing} aria-label="Tutup" onClick={() => setViewPo(null)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="mb-4 space-y-2 text-xs">
                                {viewPo.catatan && <p className="whitespace-pre-line break-words text-slate-600">{viewPo.catatan}</p>}
                                {viewPo.ada_foto_bukti && (
                                    <a className="inline-block font-semibold text-blue-700 underline" target="_blank" rel="noreferrer"
                                        href={`/pengadaan/po/${encodeURIComponent(viewPo.id_pembelian)}/bukti`}>Lihat foto bukti pemesanan</a>
                                )}
                                {viewPo.no_hp_supplier && <p>Telepon {viewPo.no_hp_supplier}</p>}
                                {viewPo.email_supplier && <p>Email {viewPo.email_supplier}</p>}
                                {(viewPo.bisa_pesan || viewPo.bisa_terima || viewPo.semua_diterima) && (
                                <button className="rounded-lg bg-indigo-600 p-2 text-white" onClick={() => unduhPdf('Pesanan Pembelian',viewPo.id_pembelian,[
                                    'Cabang: '+viewPo.nama_cabang_penerima, 'Supplier: '+viewPo.nama_supplier, 'Tanggal: '+(ordering ? confirmation.data.tanggal_pesan : viewPo.tanggal_pembelian),
                                    ...(viewPo.items ?? []).map(item => item.nama_barang+' | '+item.jumlah+' x Rp '+Number(item.harga_beli).toLocaleString('id-ID')+' = Rp '+Number(item.subtotal).toLocaleString('id-ID')),
                                    'Total Rp '+Number(viewPo.total_pembelian).toLocaleString('id-ID'),
                                ])}>Unduh PO PDF</button>)}
                                {ordering && <>
                                <p>Lampirkan PDF yang diunduh saat mengirim pesanan ke supplier.</p>
                                {viewPo.email_supplier && <a className="mr-4 text-blue-700" href={`mailto:${viewPo.email_supplier}?subject=PO%20${viewPo.id_pembelian}`}>Buka email</a>}
                                {viewPo.no_hp_supplier && <a className="text-blue-700" target="_blank" rel="noreferrer" href={`https://wa.me/${viewPo.no_hp_supplier.replace(/\D/g,'').replace(/^0/,'62')}?text=PO%20${viewPo.id_pembelian}`}>Buka WhatsApp</a>}
                                </>}
                            </div>
                            <div className="space-y-3 max-h-80 overflow-y-auto">
                                {viewPo.items?.map((item, i) => (
                                    <div key={i} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between text-xs border border-slate-200">
                                        <div>
                                            <div className="font-bold text-slate-900">{item.nama_barang}</div>
                                            <div className="text-slate-500 mt-0.5">
                                                {item.jumlah} {item.satuan} @ Rp {Number(item.harga_beli).toLocaleString('id-ID')}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-bold text-slate-900">
                                                Rp {Number(item.subtotal).toLocaleString('id-ID')}
                                            </div>
                                            <div className="text-emerald-700 font-semibold mt-0.5">
                                                Diterima Layak: {item.total_diterima_layak}/{item.jumlah}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 pt-3 border-t flex justify-between items-center text-sm font-bold">
                                <span>Total Anggaran:</span>
                                <span className="text-indigo-900 font-black">Rp {Number(viewPo.total_pembelian).toLocaleString('id-ID')}</span>
                            </div>
                            {viewPo.bisa_pesan && !ordering && (
                                <button onClick={() => setOrdering(true)} className="mt-4 w-full rounded-lg bg-indigo-600 p-3 text-sm font-semibold text-white">Pesan ke Supplier</button>
                            )}
                            {ordering && (
                                <form className="mt-4 space-y-3 border-t pt-4 text-sm" onSubmit={event => {
                                    event.preventDefault();
                                    confirmation.post(`/pengadaan/po/${viewPo.id_pembelian}/terbit`, {
                                        preserveScroll: true,
                                        onSuccess: () => setViewPo(null),
                                    });
                                }}>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <label>Tanggal pemesanan
                                            <input className="block w-full rounded-lg border p-2" type="date" required max={today}
                                                value={confirmation.data.tanggal_pesan} onChange={e => confirmation.setData('tanggal_pesan', e.target.value)} />
                                        </label>
                                        <label>Estimasi tiba (opsional)
                                            <input className="block w-full rounded-lg border p-2" type="date" min={confirmation.data.tanggal_pesan}
                                                value={confirmation.data.estimasi} onChange={e => confirmation.setData('estimasi', e.target.value)} />
                                        </label>
                                    </div>
                                    <label className="block">Referensi bukti pemesanan (opsional)
                                        <input className="block w-full rounded-lg border p-2" placeholder="Nomor konfirmasi atau referensi pesan" maxLength={150}
                                            value={confirmation.data.referensi} onChange={e => confirmation.setData('referensi', e.target.value)} />
                                    </label>
                                    <label className="block">Foto bukti pemesanan (opsional)
                                        <input type="file" accept="image/jpeg,image/png,image/webp"
                                            className="mt-1 block w-full rounded-lg border p-2 text-xs file:mr-2 file:rounded-md file:bg-indigo-50 file:px-3 file:py-2 file:text-indigo-700"
                                            onChange={e => confirmation.setData('foto_bukti', e.target.files?.[0] ?? null)} />
                                        <span className="text-xs text-slate-500">JPG, PNG atau WebP, maksimal 5 MB.</span>
                                    </label>
                                    <p className="rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
                                        Konfirmasi ini mencatat pengiriman pesanan. Balasan supplier diperiksa lewat WhatsApp atau email.
                                        Tombol Terima Barang langsung tersedia. Gunakan setelah barang tiba dan diperiksa.
                                    </p>
                                    <label className="flex items-start gap-2">
                                        <input type="checkbox" required className="mt-1" />
                                        Saya sudah mengirim pesanan ini ke supplier.
                                    </label>
                                    {Object.values(confirmation.errors).map(error => <p key={error} role="alert" className="text-red-600">{error}</p>)}
                                    <button disabled={confirmation.processing} className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50">
                                        {confirmation.processing ? 'Menyimpan...' : 'Konfirmasi Pemesanan'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}



PengadaanIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Pengadaan & Pembelian', href: '/pengadaan' },
    ],
};
