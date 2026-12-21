import { Head, router } from '@inertiajs/react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
    ShoppingCart, Search, Plus, Trash2, Tag, Eye, X, CheckCircle2, Power, Receipt, Printer, Wrench, CreditCard, Barcode
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ScanButton } from '@/components/barcode';

interface DetailPenjualanItem {
    id_detail_penjualan: string;
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    id_lokasi_asal?: string;
    nama_lokasi_asal?: string;
    jumlah: number;
    harga: number;
    subtotal: number;
}

function waktuJual(trx: PenjualanItem) {
    return trx.created_at ? format(new Date(trx.created_at), 'dd MMM yyyy HH:mm', { locale: id })
        : trx.tanggal_penjualan ? format(new Date(trx.tanggal_penjualan), 'dd MMM yyyy', { locale: id }) : '-';
}

interface PenjualanItem {
    id_penjualan: string;
    nomor_transaksi?: string;
    tanggal_penjualan: string;
    created_at?: string;
    nama_cabang?: string;
    nama_pelanggan?: string;
    nama_kasir?: string;
    nama_diskon?: string;
    total_sebelum_diskon: number;
    nominal_diskon: number;
    total_bayar: number;
    metode_pembayaran: string;
    jumlah_diterima: number;
    kembalian: number;
    status_pembayaran: string;
    status_transaksi: string;
    items: DetailPenjualanItem[];
}

interface DiskonItem {
    id_diskon: string;
    nama_diskon: string;
    jenis_diskon: 'persentase' | 'nominal';
    nilai_diskon: number;
    is_active: boolean;
}

interface CabangOption {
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

interface BarangOption {
    id_barang: string;
    barcode?: string;
    nama_barang: string;
    merek?: string;
    tipe?: string;
    satuan?: string;
    harga_jual: number;
    total_stok: number;
    stok_per_lokasi: Record<string, number>;
    stok_per_cabang?: Record<string, number>;
}

interface PelangganOption {
    id_pelanggan: string;
    nama_pelanggan: string;
    no_hp?: string;
}

interface TagihanServisItem {
    id_servis: string;
    nomor_servis?: string;
    tanggal_servis: string;
    status_servis: string;
    estimasi_jasa_awal?: number;
    nama_pelanggan?: string;
    no_hp_pelanggan?: string;
    jenis_perangkat?: string;
    merek_perangkat?: string;
    tipe_perangkat?: string;
    nama_cabang?: string;
    id_tagihan_servis?: string;
    biaya_jasa?: number;
    biaya_sparepart?: number;
    total_tagihan?: number;
    status_tagihan?: string;
    waktu_konfirmasi_biaya?: string;
    id_pembayaran_servis?: string;
    nomor_bukti?: string;
    metode_bayar_servis?: string;
    nominal_pembayaran?: number;
    diterima_bayar_servis?: number;
    kembalian_bayar_servis?: number;
    waktu_bayar?: string;
}

interface Props {
    penjualan: PenjualanItem[];
    diskonList: DiskonItem[];
    cabangList: CabangOption[];
    lokasiPenyimpananList: LokasiPenyimpananOption[];
    barangs: BarangOption[];
    pelanggans: PelangganOption[];
    tagihanServisList?: TagihanServisItem[];
    userRole?: string;
    filters?: { search?: string; servis_search?: string; tab?: string };
}

export default function PenjualanIndex({
    penjualan = [],
    diskonList = [],
    cabangList = [],
    lokasiPenyimpananList = [],
    barangs = [],
    pelanggans = [],
    tagihanServisList = [],
    userRole = 'penjualan',
    filters = {}
}: Props) {
    const canManageDiskon = ['admin', 'pemilik'].includes(userRole?.toLowerCase());
    const initialTab = (filters.tab === 'diskon' || filters.tab === 'tagihan-servis') ? filters.tab : 'transaksi';
    const [tab, setTab] = useState<'transaksi' | 'tagihan-servis' | 'diskon'>(initialTab);
    const [search, setSearch] = useState(filters.search || '');
    const [servisSearch, setServisSearch] = useState(filters.servis_search || '');
    const [barangQuery, setBarangQuery] = useState('');
    const [detailModal, setDetailModal] = useState<PenjualanItem | null>(null);
    const [isPosOpen, setIsPosOpen] = useState(false);
    const [isDiskonOpen, setIsDiskonOpen] = useState(false);
    const [tagihanTarget, setTagihanTarget] = useState<TagihanServisItem | null>(null);
    const [buatTagihanForm, setBuatTagihanForm] = useState({ biaya_jasa: 0, biaya_sparepart: 0, tidak_ada_tagihan: false });
    const [bayarTagihanTarget, setBayarTagihanTarget] = useState<TagihanServisItem | null>(null);
    const [bayarTagihanForm, setBayarTagihanForm] = useState({ metode_pembayaran: 'Tunai', jumlah_diterima: 0, rujukan_bukti: '' });

    const defaultCabang = cabangList[0]?.id_toko || '';
    const lokasiPenjualan = (cabangId: string, barang?: BarangOption) => {
        const options = lokasiPenyimpananList.filter(l => l.id_cabang === cabangId);
        const stocked = options.filter(l => Number(barang?.stok_per_lokasi?.[l.id_lokasi]) > 0);
        const rack = stocked.find(l => l.kode_lokasi.endsWith('-ETL'))
            ?? stocked.find(l => /-R0[123]$/.test(l.kode_lokasi));

        return (rack ?? stocked.find(l => l.kode_lokasi.endsWith('-GDG')) ?? stocked[0] ?? options[0])?.id_lokasi || '';
    };

    const [posForm, setPosForm] = useState({
        id_cabang: defaultCabang,
        id_pelanggan: '',
        id_diskon: '',
        metode_pembayaran: 'Tunai',
        jumlah_diterima: 0,
        items: [
            {
                id_barang: barangs[0]?.id_barang || '',
                id_lokasi_asal: lokasiPenjualan(defaultCabang, barangs[0]),
                jumlah: 1,
                harga_satuan: Number(barangs[0]?.harga_jual || 0),
            }
        ]
    });

    const [diskonForm, setDiskonForm] = useState({
        nama_diskon: '',
        jenis_diskon: 'persentase' as 'persentase' | 'nominal',
        nilai_diskon: 0,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/penjualan', { search, servis_search: servisSearch, tab }, { preserveState: true });
    };

    const handleServisSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/penjualan', { search, servis_search: servisSearch, tab: 'tagihan-servis' }, { preserveState: true });
    };

    const escapeHtml = (str: string) =>
        String(str || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m));

    const handlePrintStruk = (trx: PenjualanItem) => {
        const win = window.open('', '_blank', 'width=420,height=680');

        if (!win) {
            return;
        }

        const rowsHtml = (trx.items || []).map((it) => `
            <tr>
                <td>${escapeHtml(it.nama_barang)}<br/><small>${it.jumlah} x Rp ${Number(it.harga).toLocaleString('id-ID')}</small></td>
                <td style="text-align:right;vertical-align:top;">Rp ${Number(it.subtotal).toLocaleString('id-ID')}</td>
            </tr>
        `).join('');

        const tgl = waktuJual(trx);
        win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>Struk ${escapeHtml(trx.nomor_transaksi || trx.id_penjualan)}</title>
<style>
  body { font-family: 'Courier New', monospace; font-size: 12px; color: #000; max-width: 320px; margin: 0 auto; padding: 12px; }
  h2 { text-align: center; margin: 0; font-size: 15px; }
  .center { text-align: center; }
  .line { border-top: 1px dashed #000; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 0; }
  .bold { font-weight: bold; }
</style>
</head>
<body>
  <h2>AR COMPUTER</h2>
  <div class="center">${escapeHtml(trx.nama_cabang || 'Cabang')}</div>
  <div class="center"><small>CETAK ULANG STRUK PEMBELIAN</small></div>
  <div class="line"></div>
  <div>No: ${escapeHtml(trx.nomor_transaksi || trx.id_penjualan)}</div>
  <div>Tgl: ${escapeHtml(tgl)}</div>
  <div>Kasir: ${escapeHtml(trx.nama_kasir || '-')}</div>
  <div>Plg: ${escapeHtml(trx.nama_pelanggan || 'Pembeli Umum')}</div>
  <div class="line"></div>
  <table>${rowsHtml}</table>
  <div class="line"></div>
  <table>
    <tr><td>Subtotal</td><td style="text-align:right">Rp ${Number(trx.total_sebelum_diskon || trx.total_bayar).toLocaleString('id-ID')}</td></tr>
    <tr><td>Diskon (${escapeHtml(trx.nama_diskon || '-')})</td><td style="text-align:right">-Rp ${Number(trx.nominal_diskon || 0).toLocaleString('id-ID')}</td></tr>
    <tr class="bold"><td>TOTAL BAYAR</td><td style="text-align:right">Rp ${Number(trx.total_bayar).toLocaleString('id-ID')}</td></tr>
    <tr><td>${escapeHtml(trx.metode_pembayaran)}</td><td style="text-align:right">Rp ${Number(trx.jumlah_diterima || trx.total_bayar).toLocaleString('id-ID')}</td></tr>
    <tr><td>Kembalian</td><td style="text-align:right">Rp ${Number(trx.kembalian || 0).toLocaleString('id-ID')}</td></tr>
  </table>
  <div class="line"></div>
  <div class="center"><small>Terima kasih atas kepercayaan Anda</small></div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
        win.document.close();
    };

    const filteredBarangsForPos = barangs.filter((b) => {
        if (!barangQuery.trim()) {
            return true;
        }

        const q = barangQuery.toLowerCase();

        return (
            b.nama_barang.toLowerCase().includes(q) ||
            b.id_barang.toLowerCase().includes(q) ||
            (b.barcode || '').toLowerCase().includes(q) ||
            (b.merek || '').toLowerCase().includes(q) ||
            (b.tipe || '').toLowerCase().includes(q)
        );
    });

    const handleQuickPickBarang = (barang: BarangOption) => {
        const firstLoc = lokasiPenjualan(posForm.id_cabang, barang);
        const existingIdx = posForm.items.findIndex((it) => it.id_barang === barang.id_barang);

        if (existingIdx >= 0) {
            updateCartRow(existingIdx, { jumlah: Number(posForm.items[existingIdx].jumlah || 0) + 1 });
        } else if (posForm.items.length === 1 && !posForm.items[0].id_barang) {
            updateCartRow(0, { id_barang: barang.id_barang, id_lokasi_asal: firstLoc, jumlah: 1, harga_satuan: Number(barang.harga_jual || 0) });
        } else {
            setPosForm({
                ...posForm,
                items: [
                    ...posForm.items,
                    {
                        id_barang: barang.id_barang,
                        id_lokasi_asal: firstLoc,
                        jumlah: 1,
                        harga_satuan: Number(barang.harga_jual || 0),
                    }
                ]
            });
        }

        setBarangQuery('');
    };

    const pickCode = (input: string) => {
        const code = input.trim().toLowerCase();
        const matches = barangs.filter(b => b.barcode?.toLowerCase() === code || b.id_barang.toLowerCase() === code);

        if (matches.length === 1) {
            handleQuickPickBarang(matches[0]);
        } else {
            setBarangQuery(input);
            toast.error(matches.length ? 'Kode dipakai beberapa barang. Periksa data barang.' : 'Kode tidak ditemukan. Periksa kode atau pilih barang dari daftar.');
        }
    };

    const lokasiCabang = lokasiPenyimpananList.filter(l => l.id_cabang === posForm.id_cabang);

    const handleChangeCabang = (newCabang: string) => {
        setPosForm({
            ...posForm,
            id_cabang: newCabang,
            items: posForm.items.map(it => ({ ...it, id_lokasi_asal: lokasiPenjualan(newCabang, barangs.find(b => b.id_barang === it.id_barang)) }))
        });
    };

    const handleAddCartRow = () => {
        const defaultBarang = barangs[0];
        setPosForm({
            ...posForm,
            items: [
                ...posForm.items,
                {
                    id_barang: defaultBarang?.id_barang || '',
                    id_lokasi_asal: lokasiPenjualan(posForm.id_cabang, defaultBarang),
                    jumlah: 1,
                    harga_satuan: Number(defaultBarang?.harga_jual || 0),
                }
            ]
        });
    };

    const handleRemoveCartRow = (idx: number) => {
        if (posForm.items.length <= 1) {
            return;
        }

        setPosForm({
            ...posForm,
            items: posForm.items.filter((_, i) => i !== idx)
        });
    };

    const updateCartRow = (idx: number, patch: Partial<typeof posForm.items[0]>) => {
        setPosForm({
            ...posForm,
            items: posForm.items.map((row, i) => {
                if (i !== idx) {
                    return row;
                }

                const next = { ...row, ...patch };

                if (patch.id_barang) {
                    const brg = barangs.find(b => b.id_barang === patch.id_barang);
                    next.id_lokasi_asal = lokasiPenjualan(posForm.id_cabang, brg);

                    if (brg) {
                        next.harga_satuan = Number(brg.harga_jual || 0);
                    }
                }

                return next;
            })
        });
    };

    const totalSebelumDiskon = posForm.items.reduce((acc, it) => acc + (Number(it.jumlah || 0) * Number(it.harga_satuan || 0)), 0);
    const activeDiskonObj = diskonList.find(d => d.id_diskon === posForm.id_diskon && d.is_active);
    const nominalDiskon = activeDiskonObj
        ? Math.min(totalSebelumDiskon, activeDiskonObj.jenis_diskon === 'persentase'
            ? Math.round(totalSebelumDiskon * (Number(activeDiskonObj.nilai_diskon) / 100))
            : Number(activeDiskonObj.nilai_diskon))
        : 0;
    const totalBayar = Math.max(0, totalSebelumDiskon - nominalDiskon);
    const kembalian = Math.max(0, Number(posForm.jumlah_diterima || 0) - totalBayar);

    const [posError, setPosError] = useState('');
    const cekStok = () => {
        const totals = new Map<string, { nama: string; kode: string; tersedia: number; jumlah: number }>();

        for (const item of posForm.items) {
            const barang = barangs.find(b => b.id_barang === item.id_barang);
            const lokasi = lokasiCabang.find(l => l.id_lokasi === item.id_lokasi_asal);

            if (!barang || !lokasi) {
                continue;
            }

            const key = JSON.stringify([item.id_barang, item.id_lokasi_asal]);
            const total = totals.get(key) ?? {
                nama: barang.nama_barang,
                kode: lokasi.kode_lokasi,
                tersedia: Number(barang.stok_per_lokasi?.[item.id_lokasi_asal] ?? 0),
                jumlah: 0,
            };
            total.jumlah += Number(item.jumlah);
            totals.set(key, total);
        }

        for (const { nama, kode, tersedia, jumlah } of totals.values()) {
            if (jumlah > tersedia) {
                return `Stok ${nama} di ${kode} tidak cukup. Tersedia ${tersedia} unit, diminta ${jumlah} unit.`;
            }
        }

        return '';
    };
    const stokError = isPosOpen ? cekStok() : '';

    const handleSubmitPos = (e: React.FormEvent) => {
        e.preventDefault();

        if (stokError) {
            toast.error(stokError);

            return;
        }

        router.post('/penjualan', posForm, {
            onError: errors => {
                const message = String(Object.values(errors)[0] || 'Transaksi gagal disimpan.');
                setPosError(message);
                toast.error(message);
            },
            onSuccess: () => setIsPosOpen(false)
        });
    };

    const handleSubmitDiskon = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/penjualan/diskon', diskonForm, {
            onSuccess: () => {
                setDiskonForm({ nama_diskon: '', jenis_diskon: 'persentase', nilai_diskon: 0 });
                setIsDiskonOpen(false);
            }
        });
    };

    const handleToggleDiskon = (idDiskon: string) => {
        router.post(`/penjualan/diskon/${idDiskon}/toggle`);
    };

    return (
        <>
            <Head title="Kasir Penjualan" />
            <div className="operational-page">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Kasir & Transaksi Penjualan</h1>
                        <p className="text-sm text-slate-500 mt-1">Catat penjualan multi-cabang, pemotongan stok per lokasi penyimpanan, dan ketentuan diskon.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {canManageDiskon && (
                            <button
                                onClick={() => setIsDiskonOpen(true)}
                                className="flex items-center gap-2 px-4 py-2.5 bg-white text-slate-700 border border-slate-200 font-medium rounded-xl hover:bg-slate-100 transition-colors text-sm"
                            >
                                <Tag className="w-4 h-4 text-indigo-600" /> Tambah Diskon
                            </button>
                        )}
                        <button
                            onClick={() => {
                                setPosError(''); setIsPosOpen(true);
                            }}
                            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm text-sm"
                        >
                            <ShoppingCart className="w-4 h-4" /> Transaksi Kasir Baru
                        </button>
                    </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                    <button
                        onClick={() => setTab('transaksi')}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${tab === 'transaksi' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'}`}
                    >
                        Riwayat Penjualan ({penjualan.length})
                    </button>
                    <button
                        onClick={() => setTab('tagihan-servis')}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition inline-flex items-center gap-1.5 ${tab === 'tagihan-servis' ? 'bg-amber-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'}`}
                    >
                        <Wrench className="w-4 h-4" /> Tagihan Servis ({tagihanServisList.length})
                    </button>
                    <button
                        onClick={() => setTab('diskon')}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${tab === 'diskon' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'}`}
                    >
                        Ketentuan Diskon ({diskonList.length})
                    </button>
                </div>

                {tab === 'transaksi' ? (
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <form onSubmit={handleSearch} className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nomor transaksi atau pelanggan..."
                                    className="pl-9 pr-4 py-2 w-full sm:w-[320px] border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </form>
                            <span className="text-sm text-slate-500 font-medium">{penjualan.length} transaksi</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-6 py-4">Nomor Transaksi</th>
                                        <th className="px-6 py-4">Tanggal & Cabang</th>
                                        <th className="px-6 py-4">Pelanggan</th>
                                        <th className="px-6 py-4">Diskon</th>
                                        <th className="px-6 py-4 text-center">Metode</th>
                                        <th className="px-6 py-4 text-right">Total Bayar</th>
                                        <th className="px-6 py-4 text-right">Detail</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {penjualan.map((p) => (
                                        <tr key={p.id_penjualan} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700">
                                                {p.nomor_transaksi || p.id_penjualan}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 text-xs">
                                                <div>{waktuJual(p)}</div>
                                                <div className="text-slate-400">{p.nama_cabang || '-'}</div>
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">
                                                {p.nama_pelanggan ?? <span className="text-slate-400 italic font-normal">Pembeli Umum</span>}
                                            </td>
                                            <td className="px-6 py-4 text-xs">
                                                {Number(p.nominal_diskon) > 0 ? (
                                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                                                        {p.nama_diskon || 'Diskon'}: -Rp {Number(p.nominal_diskon).toLocaleString('id-ID')}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                                    {p.metode_pembayaran}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right font-bold text-slate-900">
                                                Rp {Number(p.total_bayar).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => setDetailModal(p)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition"
                                                >
                                                    <Eye className="w-3.5 h-3.5" /> Rincian
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {penjualan.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-6 py-10 text-center text-slate-500">Tidak ada data penjualan.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : tab === 'tagihan-servis' ? (
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <form onSubmit={handleServisSearch} className="relative flex flex-col gap-2 sm:flex-row sm:items-center">
                                <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={servisSearch}
                                        onChange={(e) => setServisSearch(e.target.value)}
                                        placeholder="Cari nomor servis (SRV-...) atau pelanggan..."
                                        className="pl-9 pr-4 py-2 w-full sm:w-[320px] border border-slate-200 rounded-lg text-sm bg-white text-black focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                                    />
                                </div>
                                <button type="submit" className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold">
                                    Cari Servis
                                </button>
                            </form>
                            <span className="text-xs text-slate-500 font-medium">Pembayaran tagihan servis menyinkronkan status Lunas &amp; Siap Diserahkan (FR-PJL-06)</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-5 py-3">No. Servis &amp; Cabang</th>
                                        <th className="px-5 py-3">Pelanggan &amp; Unit</th>
                                        <th className="px-5 py-3 text-right">Biaya Jasa</th>
                                        <th className="px-5 py-3 text-right">Sparepart</th>
                                        <th className="px-5 py-3 text-right">Total Tagihan</th>
                                        <th className="px-5 py-3 text-center">Status Tagihan</th>
                                        <th className="px-5 py-3 text-right">Aksi Kasir</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {tagihanServisList.map((ts) => (
                                        <tr key={ts.id_servis} className="hover:bg-slate-50">
                                            <td className="px-5 py-3.5">
                                                <div className="font-mono text-xs font-bold text-indigo-700">{ts.nomor_servis || ts.id_servis}</div>
                                                <div className="text-xs text-slate-500">{ts.nama_cabang || '-'} • {ts.status_servis}</div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="font-semibold text-slate-900">{ts.nama_pelanggan || '-'}</div>
                                                <div className="text-xs text-slate-500">{ts.jenis_perangkat} {ts.merek_perangkat} {ts.tipe_perangkat}</div>
                                            </td>
                                            <td className="px-5 py-3.5 text-right text-xs">
                                                Rp {Number(ts.biaya_jasa ?? ts.estimasi_jasa_awal ?? 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-5 py-3.5 text-right text-xs">
                                                Rp {Number(ts.biaya_sparepart ?? 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                                                Rp {Number(ts.total_tagihan ?? ts.estimasi_jasa_awal ?? 0).toLocaleString('id-ID')}
                                            </td>
                                            <td className="px-5 py-3.5 text-center">
                                                {ts.status_tagihan === 'koreksi' ? 'Menunggu koreksi teknisi' : ts.status_tagihan === 'lunas' ? (
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">LUNAS ({ts.nomor_bukti})</span>
                                                ) : ts.status_tagihan === 'tidak_ada_tagihan' ? (
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">Tanpa Biaya</span>
                                                ) : ts.id_tagihan_servis ? (
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Belum Dibayar</span>
                                                ) : (
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">Menunggu Verifikasi Biaya</span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    {!ts.id_tagihan_servis && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setTagihanTarget(ts);
                                                                setBuatTagihanForm({
                                                                    biaya_jasa: Number(ts.estimasi_jasa_awal || 0),
                                                                    biaya_sparepart: 0,
                                                                    tidak_ada_tagihan: false,
                                                                });
                                                            }}
                                                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                                                        >
                                                            Terbitkan Tagihan
                                                        </button>
                                                    )}
                                        {ts.status_tagihan === 'belum_dibayar' && <button className="text-xs text-orange-700" onClick={() => {
                                            const alasan = prompt('Rincian yang perlu dikoreksi teknisi')?.trim();

                                            if (alasan) {
                                                router.post(`/servis/${ts.id_servis}/verifikasi-biaya`, {jenis_peristiwa: 'koreksi', catatan_koreksi: alasan});
                                            }
                                        }}>Minta Koreksi</button>}
                                                    {ts.id_tagihan_servis && ts.status_tagihan === 'belum_dibayar' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setBayarTagihanTarget(ts);
                                                                setBayarTagihanForm({
                                                                    metode_pembayaran: 'Tunai',
                                                                    jumlah_diterima: Number(ts.total_tagihan || 0),
                                                                    rujukan_bukti: '',
                                                                });
                                                            }}
                                                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                                                        >
                                                            <CreditCard className="w-3.5 h-3.5" /> Bayar
                                                        </button>
                                                    )}
                                                    <a
                                                        href={`/servis/${ts.id_servis}/nota`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                                                    >
                                                        <Printer className="w-3.5 h-3.5" /> Nota
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {tagihanServisList.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-5 py-10 text-center text-slate-500">Belum ada tagihan servis atau servis selesai yang siap dibayar.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <span className="text-sm font-semibold text-slate-800">Daftar Ketentuan Diskon Penjualan</span>
                                {!canManageDiskon && (
                                    <p className="text-xs text-slate-500 mt-0.5">Pengelolaan ketentuan diskon hanya dapat diubah oleh Pemilik (FR-PJL-03). Kasir dapat memilih diskon aktif saat transaksi.</p>
                                )}
                            </div>
                            {canManageDiskon && (
                                <button
                                    onClick={() => setIsDiskonOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Diskon Baru
                                </button>
                            )}
                        </div>
                        <div className="overflow-x-auto print:overflow-visible">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-6 py-3">Kode</th>
                                        <th className="px-6 py-3">Nama Diskon</th>
                                        <th className="px-6 py-3">Jenis</th>
                                        <th className="px-6 py-3 text-right">Nilai</th>
                                        <th className="px-6 py-3 text-center">Status</th>
                                        {canManageDiskon && <th className="px-6 py-3 text-right">Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {diskonList.map((d) => (
                                        <tr key={d.id_diskon} className="hover:bg-slate-50">
                                            <td className="px-6 py-3 font-mono text-xs">{d.id_diskon}</td>
                                            <td className="px-6 py-3 font-semibold text-slate-900">{d.nama_diskon}</td>
                                            <td className="px-6 py-3 capitalize text-slate-600">{d.jenis_diskon}</td>
                                            <td className="px-6 py-3 text-right font-bold text-indigo-700">
                                                {d.jenis_diskon === 'persentase'
                                                    ? `${d.nilai_diskon}%`
                                                    : `Rp ${Number(d.nilai_diskon).toLocaleString('id-ID')}`}
                                            </td>
                                            <td className="px-6 py-3 text-center">
                                                {d.is_active ? (
                                                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-500 border border-slate-200">Nonaktif</span>
                                                )}
                                            </td>
                                            {canManageDiskon && (
                                                <td className="px-6 py-3 text-right">
                                                    <button
                                                        onClick={() => handleToggleDiskon(d.id_diskon)}
                                                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                                        title="Aktif/Nonaktifkan"
                                                    >
                                                        <Power className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                    {diskonList.length === 0 && (
                                        <tr>
                                            <td colSpan={canManageDiskon ? 6 : 5} className="px-6 py-8 text-center text-slate-500">Belum ada ketentuan diskon.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Modal Transaksi Kasir POS */}
                {isPosOpen && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                        <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-2">
                                    <Receipt className="w-5 h-5 text-blue-600" />
                                    <h3 className="font-bold text-slate-900 text-lg">Transaksi Kasir Penjualan</h3>
                                </div>
                                <button onClick={() => setIsPosOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmitPos} onChange={() => setPosError('')} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang Transaksi</label>
                                        <select
                                            value={posForm.id_cabang}
                                            onChange={(e) => handleChangeCabang(e.target.value)}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                            required
                                        >
                                            {cabangList.map((c) => (
                                                <option key={c.id_toko} value={c.id_toko}>{c.nama_toko}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Pelanggan (Opsional)</label>
                                        <select
                                            value={posForm.id_pelanggan}
                                            onChange={(e) => setPosForm({ ...posForm, id_pelanggan: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="">-- Pembeli Umum (Tanpa Pelanggan) --</option>
                                            {pelanggans.map((pl) => (
                                                <option key={pl.id_pelanggan} value={pl.id_pelanggan}>
                                                    {pl.nama_pelanggan} {pl.no_hp ? `(${pl.no_hp})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Cari Cepat via Barcode / Kode / Nama + Stok Cabang */}
                                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                                    <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                        <Barcode className="w-4 h-4" /> Scan Barcode / Cari Kode atau Nama Barang (Harga &amp; Stok Cabang)
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={barangQuery}
                                            onChange={(e) => setBarangQuery(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && barangQuery.trim()) {
                                                    e.preventDefault();
                                                    pickCode(barangQuery);
                                                }
                                            }}
                                            placeholder="Enter untuk kode tepat, atau pilih hasil pencarian..."
                                            className="min-w-0 flex-1 px-3 py-1.5 border border-blue-200 rounded-lg text-xs bg-white text-black"
                                        />
                                        <ScanButton onScan={pickCode} />
                                    </div>
                                    {barangQuery.trim() !== '' && (
                                        <div className="max-h-36 overflow-y-auto bg-white border border-blue-200 rounded-lg divide-y divide-slate-100">
                                            {filteredBarangsForPos.slice(0, 8).map((b) => {
                                                const stokCabang = b.stok_per_cabang?.[posForm.id_cabang] ?? 0;

                                                return (
                                                    <button
                                                        key={b.id_barang}
                                                        type="button"
                                                        onClick={() => handleQuickPickBarang(b)}
                                                        className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between gap-2"
                                                    >
                                                        <div>
                                                            <span className="font-semibold text-slate-900">{b.nama_barang}</span>{' '}
                                                            <span className="font-mono text-[11px] text-slate-500">[{b.barcode || b.id_barang}]</span>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <span className="font-bold text-slate-900">Rp {Number(b.harga_jual).toLocaleString('id-ID')}</span>{' '}
                                                            <span className={`ml-1 px-1.5 py-0.5 rounded text-[11px] font-semibold ${stokCabang > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                                Stok Cabang: {stokCabang}
                                                            </span>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                            {filteredBarangsForPos.length === 0 && (
                                                <div className="px-3 py-2 text-xs text-slate-500">Barang tidak ditemukan.</div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Daftar Barang */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Item Penjualan & Lokasi Pengambilan</label>
                                        <button
                                            type="button"
                                            onClick={handleAddCartRow}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold"
                                        >
                                            <Plus className="w-3.5 h-3.5" /> Tambah Baris
                                        </button>
                                    </div>

                                    {posForm.items.map((item, idx) => {
                                        const brgObj = barangs.find(b => b.id_barang === item.id_barang);
                                        const stokDiLokasi = brgObj?.stok_per_lokasi?.[item.id_lokasi_asal] ?? 0;
                                        const stokCabang = brgObj?.stok_per_cabang?.[posForm.id_cabang] ?? 0;

                                        return (
                                            <div key={idx} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
                                                <div className="col-span-full md:col-span-4">
                                                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                                        Barang (Stok Cabang: <span className={`font-bold ${stokCabang > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{stokCabang}</span>)
                                                    </label>
                                                    <select
                                                        value={item.id_barang}
                                                        onChange={(e) => updateCartRow(idx, { id_barang: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-black"
                                                        required
                                                    >
                                                        {barangs.map((b) => (
                                                            <option key={b.id_barang} value={b.id_barang}>
                                                                {b.nama_barang} {b.barcode ? `[${b.barcode}]` : ''} — Rp {Number(b.harga_jual).toLocaleString('id-ID')} (Cabang: {b.stok_per_cabang?.[posForm.id_cabang] ?? 0})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="col-span-full md:col-span-4">
                                                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                                        Lokasi Asal (Stok: <span className="font-bold text-blue-700">{stokDiLokasi}</span>)
                                                    </label>
                                                    <select
                                                        value={item.id_lokasi_asal}
                                                        onChange={(e) => updateCartRow(idx, { id_lokasi_asal: e.target.value })}
                                                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                        required
                                                    >
                                                        {lokasiCabang.map((l) => (
                                                            <option key={l.id_lokasi} value={l.id_lokasi}>
                                                                {l.kode_lokasi} / {l.nama_lokasi} ({brgObj?.stok_per_lokasi?.[l.id_lokasi] ?? 0})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="col-span-1">
                                                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Qty</label>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={item.jumlah}
                                                        onChange={(e) => updateCartRow(idx, { jumlah: Number(e.target.value) })}
                                                        className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                        required
                                                    />
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Harga</label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={item.harga_satuan}
                                                        readOnly title="Harga jual ditetapkan pemilik"
                                                        className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                        required
                                                    />
                                                </div>
                                                <div className="col-span-1 flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveCartRow(idx)}
                                                        disabled={posForm.items.length <= 1}
                                                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Diskon & Pembayaran */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Ketentuan Diskon (Opsional)</label>
                                        <select
                                            value={posForm.id_diskon}
                                            onChange={(e) => setPosForm({ ...posForm, id_diskon: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="">-- Tanpa Diskon --</option>
                                            {diskonList.filter(d => d.is_active).map((d) => (
                                                <option key={d.id_diskon} value={d.id_diskon}>
                                                    {d.nama_diskon} ({d.jenis_diskon === 'persentase' ? `${d.nilai_diskon}%` : `Rp ${Number(d.nilai_diskon).toLocaleString('id-ID')}`})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
                                        <select
                                            value={posForm.metode_pembayaran}
                                            onChange={(e) => setPosForm({ ...posForm, metode_pembayaran: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="Tunai">Tunai</option>
                                            <option value="Transfer Bank">Transfer Bank</option>
                                            <option value="QRIS">QRIS</option>
                                            <option value="Kartu Debit">Kartu Debit</option>
                                        </select>
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-xs font-semibold text-slate-700">Jumlah Diterima (Rp)</label>
                                            <button
                                                type="button"
                                                onClick={() => setPosForm({ ...posForm, jumlah_diterima: totalBayar })}
                                                className="text-[11px] font-bold text-blue-600 hover:underline"
                                            >
                                                Uang Pas
                                            </button>
                                        </div>
                                        <input
                                            type="number"
                                            min={0}
                                            value={posForm.jumlah_diterima}
                                            onChange={(e) => setPosForm({ ...posForm, jumlah_diterima: Number(e.target.value) })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Ringkasan Tagihan */}
                                <div className="bg-slate-900 text-white rounded-2xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                    <div>
                                        <div className="text-slate-400 text-xs">Subtotal</div>
                                        <div className="font-semibold">Rp {totalSebelumDiskon.toLocaleString('id-ID')}</div>
                                    </div>
                                    <div>
                                        <div className="text-slate-400 text-xs">Diskon</div>
                                        <div className="font-semibold text-emerald-400">-Rp {nominalDiskon.toLocaleString('id-ID')}</div>
                                    </div>
                                    <div>
                                        <div className="text-slate-400 text-xs">Total Tagihan</div>
                                        <div className="font-bold text-lg text-amber-400">Rp {totalBayar.toLocaleString('id-ID')}</div>
                                    </div>
                                    <div>
                                        <div className="text-slate-400 text-xs">Kembalian</div>
                                        <div className="font-bold text-lg text-emerald-300">Rp {kembalian.toLocaleString('id-ID')}</div>
                                    </div>
                                </div>

                                {(stokError || posError) && (
                                    <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">
                                        {stokError || posError}
                                    </p>
                                )}
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setIsPosOpen(false)} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm">
                                        <CheckCircle2 className="w-4 h-4" /> Selesaikan Transaksi
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Tambah Ketentuan Diskon (Khusus Pemilik - FR-PJL-03) */}
                {canManageDiskon && isDiskonOpen && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">Tambah Ketentuan Diskon</h3>
                                <button onClick={() => setIsDiskonOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleSubmitDiskon} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Diskon</label>
                                    <input
                                        type="text"
                                        value={diskonForm.nama_diskon}
                                        onChange={(e) => setDiskonForm({ ...diskonForm, nama_diskon: e.target.value })}
                                        placeholder="Contoh: Promo Akhir Tahun 10%"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Diskon</label>
                                        <select
                                            value={diskonForm.jenis_diskon}
                                            onChange={(e) => setDiskonForm({ ...diskonForm, jenis_diskon: e.target.value as 'persentase' | 'nominal' })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="persentase">Persentase (%)</option>
                                            <option value="nominal">Nominal (Rp)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nilai Diskon</label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={diskonForm.nilai_diskon}
                                            onChange={(e) => setDiskonForm({ ...diskonForm, nilai_diskon: Number(e.target.value) })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button type="button" onClick={() => setIsDiskonOpen(false)} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium">Simpan Diskon</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Detail Transaksi */}
                {detailModal && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-lg">Rincian Transaksi {detailModal.nomor_transaksi || detailModal.id_penjualan}</h3>
                                    <p className="text-xs text-slate-500">
                                        {waktuJual(detailModal)} | {detailModal.nama_cabang || '-'} | Kasir: {detailModal.nama_kasir || '-'} | Pelanggan: {detailModal.nama_pelanggan || 'Umum'}
                                    </p>
                                </div>
                                <button onClick={() => setDetailModal(null)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="overflow-x-auto print:overflow-visible">
                                    <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
                                        <thead className="bg-slate-50 text-slate-600">
                                            <tr>
                                                <th className="px-4 py-2.5">Barang</th>
                                                <th className="px-4 py-2.5">Lokasi Asal</th>
                                                <th className="px-4 py-2.5 text-center">Qty</th>
                                                <th className="px-4 py-2.5 text-right">Harga</th>
                                                <th className="px-4 py-2.5 text-right">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {(detailModal.items || []).map((it) => (
                                                <tr key={it.id_detail_penjualan}>
                                                    <td className="px-4 py-2.5 font-medium text-slate-900">{it.nama_barang}</td>
                                                    <td className="px-4 py-2.5 text-slate-500">{it.nama_lokasi_asal || '-'}</td>
                                                    <td className="px-4 py-2.5 text-center">{it.jumlah} {it.satuan || ''}</td>
                                                    <td className="px-4 py-2.5 text-right">Rp {Number(it.harga).toLocaleString('id-ID')}</td>
                                                    <td className="px-4 py-2.5 text-right font-semibold">Rp {Number(it.subtotal).toLocaleString('id-ID')}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1 text-sm">
                                    <div className="flex justify-between"><span className="text-slate-500">Total Sebelum Diskon</span><span>Rp {Number(detailModal.total_sebelum_diskon || detailModal.total_bayar).toLocaleString('id-ID')}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Diskon ({detailModal.nama_diskon || '-'})</span><span className="text-emerald-600">-Rp {Number(detailModal.nominal_diskon || 0).toLocaleString('id-ID')}</span></div>
                                    <div className="flex justify-between font-bold text-base pt-1 border-t border-slate-200"><span>Total Bayar</span><span>Rp {Number(detailModal.total_bayar).toLocaleString('id-ID')}</span></div>
                                    <div className="flex justify-between text-xs text-slate-500 pt-1"><span>Diterima ({detailModal.metode_pembayaran})</span><span>Rp {Number(detailModal.jumlah_diterima || detailModal.total_bayar).toLocaleString('id-ID')} | Kembalian: Rp {Number(detailModal.kembalian || 0).toLocaleString('id-ID')}</span></div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => handlePrintStruk(detailModal)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                                    >
                                        <Printer className="w-4 h-4" /> Cetak Ulang Struk Pembelian
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Terbitkan Tagihan Servis di Kasir */}
                {tagihanTarget && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900">Terbitkan Tagihan Servis {tagihanTarget.nomor_servis}</h3>
                                <button onClick={() => setTagihanTarget(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
                            </div>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    router.post(`/servis/${tagihanTarget.id_servis}/tagihan`, buatTagihanForm, {
                                        onSuccess: () => setTagihanTarget(null),
                                    });
                                }}
                                className="p-5 space-y-3"
                            >
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Biaya Jasa (Rp)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={buatTagihanForm.biaya_jasa}
                                        onChange={(e) => setBuatTagihanForm({ ...buatTagihanForm, biaya_jasa: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Biaya Sparepart (Rp)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={buatTagihanForm.biaya_sparepart}
                                        onChange={(e) => setBuatTagihanForm({ ...buatTagihanForm, biaya_sparepart: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                        required
                                    />
                                </div>
                                <div className="p-3 bg-slate-50 rounded-xl text-sm font-bold flex justify-between">
                                    <span>Total Tagihan:</span>
                                    <span>Rp {(buatTagihanForm.biaya_jasa + buatTagihanForm.biaya_sparepart).toLocaleString('id-ID')}</span>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setTagihanTarget(null)} className="px-4 py-2 text-xs text-slate-600">Batal</button>
                                    <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold">Simpan Tagihan</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Pembayaran Tagihan Servis di Kasir */}
                {bayarTagihanTarget && bayarTagihanTarget.id_tagihan_servis && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900">Bayar Tagihan {bayarTagihanTarget.nomor_servis}</h3>
                                <button onClick={() => setBayarTagihanTarget(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
                            </div>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    router.post(`/servis/tagihan/${bayarTagihanTarget.id_tagihan_servis}/bayar`, bayarTagihanForm, {
                                        onSuccess: () => setBayarTagihanTarget(null),
                                    });
                                }}
                                className="p-5 space-y-3"
                            >
                                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1">
                                    <div>Pelanggan: <strong>{bayarTagihanTarget.nama_pelanggan}</strong></div>
                                    <div>Jasa: Rp {Number(bayarTagihanTarget.biaya_jasa || 0).toLocaleString('id-ID')} | Sparepart: Rp {Number(bayarTagihanTarget.biaya_sparepart || 0).toLocaleString('id-ID')}</div>
                                    <div className="text-sm font-bold text-slate-900">Total Tagihan: Rp {Number(bayarTagihanTarget.total_tagihan || 0).toLocaleString('id-ID')}</div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
                                    <select
                                        value={bayarTagihanForm.metode_pembayaran}
                                        onChange={(e) => setBayarTagihanForm({ ...bayarTagihanForm, metode_pembayaran: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                    >
                                        <option value="Tunai">Tunai</option>
                                        <option value="Transfer Bank">Transfer Bank</option>
                                        <option value="QRIS">QRIS</option>
                                        <option value="Debit / EDC">Debit / EDC</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Diterima (Rp)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={bayarTagihanForm.jumlah_diterima}
                                        onChange={(e) => setBayarTagihanForm({ ...bayarTagihanForm, jumlah_diterima: Number(e.target.value) })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Rujukan Bukti (Opsional)</label>
                                    <input
                                        type="text"
                                        value={bayarTagihanForm.rujukan_bukti}
                                        onChange={(e) => setBayarTagihanForm({ ...bayarTagihanForm, rujukan_bukti: e.target.value })}
                                        placeholder="No. ref transfer / QRIS"
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setBayarTagihanTarget(null)} className="px-4 py-2 text-xs text-slate-600">Batal</button>
                                    <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold">Konfirmasi Bayar &amp; Lunas</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

PenjualanIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Kasir Penjualan', href: '/penjualan' },
    ],
};
