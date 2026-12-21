import { Head, router } from '@inertiajs/react';
import { 
    Package, Search, Plus, Edit3, Trash2,
    Barcode, X, Power, Eye
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { BarcodePreview, PrintBarcode, ScanButton } from '@/components/barcode';

interface Kategori {
    id_kategori: string;
    nama_kategori: string;
}

interface BarangItem {
    id_barang: string;
    barcode?: string;
    nama_barang: string;
    is_active: boolean;
    merek?: string;
    tipe?: string;
    satuan?: string;
    spesifikasi?: string;
    id_kategori?: string;
    nama_kategori?: string;
    harga_beli: number;
    harga_jual: number;
    stok_gudang: number;
    stok_toko: number;
    total_stok: number;
    stok_minimum: number;
    status_stok: string;
}

interface Props {
    userBranch?: string;
    barangs: BarangItem[];
    kategoriList: Kategori[];
    filters: {
        search?: string;
        kategori?: string;
        status_active?: string;
    };
}

export default function BarangIndex({ userBranch, barangs = [], kategoriList = [], filters = {} }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedKategori, setSelectedKategori] = useState(filters.kategori || '');
    const [statusActive, setStatusActive] = useState(filters.status_active || 'semua');
    
    // Modal states
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<BarangItem | null>(null);
    const [detailItem, setDetailItem] = useState<BarangItem | null>(null);

    // Form state
    const [form, setForm] = useState({
        id_barang: '',
        barcode: '',
        nama_barang: '',
        id_kategori: '',
        merek: '',
        tipe: '',
        satuan: 'Pcs',
        spesifikasi: '',
        harga_beli: '',
        harga_jual: '',
        stok_gudang: '0',
        stok_minimum: '5',
        is_active: true
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/barang', { search, kategori: selectedKategori, status_active: statusActive }, { preserveState: true });
    };

    const handleKategoriChange = (katId: string) => {
        setSelectedKategori(katId);
        router.get('/barang', { search, kategori: katId, status_active: statusActive }, { preserveState: true });
    };

    const handleStatusActiveChange = (st: string) => {
        setStatusActive(st);
        router.get('/barang', { search, kategori: selectedKategori, status_active: st }, { preserveState: true });
    };

    const openAddModal = () => {
        const nextId = 'BRG-' + String(barangs.length + 1).padStart(3, '0');
        setForm({
            id_barang: nextId,
            barcode: '',
            nama_barang: '',
            id_kategori: kategoriList[0]?.id_kategori || '',
            merek: '',
            tipe: '',
            satuan: 'Pcs',
            spesifikasi: '',
            harga_beli: '',
            harga_jual: '',
            stok_gudang: '0',
            stok_minimum: '5',
            is_active: true
        });
        setIsAddOpen(true);
    };

    const openEditModal = (item: BarangItem) => {
        setEditItem(item);
        setForm({
            id_barang: item.id_barang,
            barcode: item.barcode || '',
            nama_barang: item.nama_barang,
            id_kategori: item.id_kategori || '',
            merek: item.merek || '',
            tipe: item.tipe || '',
            satuan: item.satuan || 'Pcs',
            spesifikasi: item.spesifikasi || '',
            harga_beli: String(item.harga_beli),
            harga_jual: String(item.harga_jual),
            stok_gudang: String(item.stok_gudang),
            stok_minimum: String(item.stok_minimum),
            is_active: item.is_active
        });
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/barang', form, {
            onError: errors => {
                toast.error(Object.values(errors).join(' '));
            },
            onSuccess: () => setIsAddOpen(false)
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editItem) {
            return;
        }

        router.put(`/barang/${editItem.id_barang}`, form, {
            onError: errors => {
                toast.error(Object.values(errors).join(' '));
            },
            onSuccess: () => setEditItem(null)
        });
    };

    const handleToggle = (id: string) => {
        router.post(`/barang/${id}/toggle`);
    };

    const handleDelete = (id: string) => {
        if (confirm('Barang yang memiliki transaksi akan dinonaktifkan tanpa menghapus riwayat. Lanjutkan?')) {
            router.delete(`/barang/${id}`);
        }
    };

    return (
        <>
            <Head title="Katalog Barang" />

            <div className="operational-page">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                                <Package className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Katalog Barang</h1>
                                <p className="text-sm text-slate-500">Kelola informasi barcode, merek, tipe, satuan, spesifikasi, serta status aktif barang.</p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Tambah Barang
                    </button>
                </div>

                {/* Filters */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
                    <form onSubmit={handleSearch} className="relative w-full md:w-80">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Cari barcode, nama, merek, tipe..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                        />
                    </form>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                        <select
                            value={selectedKategori}
                            onChange={(e) => handleKategoriChange(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                            <option value="">Semua Kategori</option>
                            {kategoriList.map(k => (
                                <option key={k.id_kategori} value={k.id_kategori}>{k.nama_kategori}</option>
                            ))}
                        </select>

                        <select
                            value={statusActive}
                            onChange={(e) => handleStatusActiveChange(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                            <option value="semua">Semua Status</option>
                            <option value="aktif">Hanya Aktif</option>
                            <option value="nonaktif">Hanya Nonaktif</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">Kode & Barcode</th>
                                    <th className="px-6 py-4">Nama & Spesifikasi</th>
                                    <th className="px-6 py-4">Kategori</th>
                                    <th className="px-6 py-4">Merek / Tipe</th>
                                    <th className="px-6 py-4 text-right">Harga Jual</th>
                                    <th className="px-6 py-4 text-center">Total Stok</th>
                                    <th className="px-6 py-4 text-center">Status</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {barangs.map((b) => (
                                    <tr key={b.id_barang} className={`hover:bg-slate-50/60 transition ${!b.is_active ? 'opacity-60 bg-slate-50/40' : ''}`}>
                                        <td className="px-6 py-4 font-mono text-xs">
                                            <div className="font-bold text-slate-900">{b.id_barang}</div>
                                            {(b.barcode || b.id_barang) && (
                                                <div className="text-slate-400 flex items-center gap-1 mt-0.5">
                                                    <Barcode className="w-3.5 h-3.5" /> {b.barcode || b.id_barang}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-900">{b.nama_barang}</div>
                                            {b.spesifikasi && (
                                                <div className="text-xs text-slate-500 truncate max-w-xs mt-0.5">
                                                    {b.spesifikasi}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                                                {b.nama_kategori || 'Tanpa Kategori'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-600">
                                            <div>{b.merek || '-'}</div>
                                            <div className="text-slate-400">{b.tipe || ''}</div>
                                        </td>
                                        <td className="px-6 py-4 text-right font-semibold text-slate-900">
                                            Rp {Number(b.harga_jual || 0).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                                                b.total_stok <= b.stok_minimum 
                                                    ? 'bg-rose-100 text-rose-800' 
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}>
                                                {b.total_stok} {b.satuan || 'Pcs'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {b.is_active ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                    Aktif
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <PrintBarcode item={b} />
                                                <button
                                                    onClick={() => setDetailItem(b)}
                                                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                                    title="Lihat Rincian"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => openEditModal(b)}
                                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    title="Ubah Barang"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleToggle(b.id_barang)}
                                                    className={`p-1.5 rounded-lg transition ${
                                                        b.is_active 
                                                            ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50' 
                                                            : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                                    }`}
                                                    title={b.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                >
                                                    <Power className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(b.id_barang)}
                                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                                    title="Hapus / Nonaktifkan"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {barangs.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                            Tidak ada data barang yang sesuai.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Detail Modal */}
                {detailItem && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-lg">{detailItem.nama_barang}</h3>
                                    <p className="text-xs text-slate-500 font-mono">{detailItem.id_barang} • Barcode: {detailItem.barcode || detailItem.id_barang}</p>
                                </div>
                                <button onClick={() => setDetailItem(null)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-6 space-y-4 text-sm">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-slate-50 rounded-xl">
                                        <div className="text-xs text-slate-500">Merek & Tipe</div>
                                        <div className="font-bold text-slate-900">{detailItem.merek || '-'} / {detailItem.tipe || '-'}</div>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-xl">
                                        <div className="text-xs text-slate-500">Satuan</div>
                                        <div className="font-bold text-slate-900">{detailItem.satuan || 'Pcs'}</div>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-xl">
                                        <div className="text-xs text-slate-500">Harga Beli Terkini</div>
                                        <div className="font-bold text-slate-900">Rp {Number(detailItem.harga_beli || 0).toLocaleString('id-ID')}</div>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-xl">
                                        <div className="text-xs text-slate-500">Harga Jual</div>
                                        <div className="font-bold text-slate-900">Rp {Number(detailItem.harga_jual || 0).toLocaleString('id-ID')}</div>
                                    </div>
                                </div>
                                <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                                    <div className="text-xs text-blue-700 font-semibold mb-1">Sebaran Stok</div>
                                    <div className="flex justify-between text-xs text-slate-700">
                                        {userBranch ? <span>{userBranch} · <b>{detailItem.total_stok}</b></span> : <><span>Gudang Utama: <b>{detailItem.stok_gudang}</b></span>
                                        <span>Cabang / Toko: <b>{detailItem.stok_toko}</b></span></>}
                                        <span>Batas Min: <b>{detailItem.stok_minimum}</b></span>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500 mb-1">Spesifikasi Lengkap</div>
                                    <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 whitespace-pre-wrap">
                                        {detailItem.spesifikasi || 'Tidak ada spesifikasi khusus.'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Tambah / Ubah */}
                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {isAddOpen ? 'Tambah Barang Baru' : `Ubah Barang (${editItem?.id_barang})`}
                                </h3>
                                <button onClick={() => {
                                    setIsAddOpen(false); setEditItem(null);
                                }} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={isAddOpen ? handleCreate : handleUpdate} className="p-6 overflow-y-auto space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {isAddOpen && (
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Kode / ID Barang</label>
                                            <input
                                                type="text"
                                                value={form.id_barang}
                                                onChange={(e) => setForm({ ...form, id_barang: e.target.value.toUpperCase() })}
                                                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                                required
                                            />
                                        </div>
                                    )}
                                    <div>
                                        <label htmlFor="barang-barcode" className="block text-xs font-semibold text-slate-700 mb-1">Kode Barcode</label>
                                        <div className="flex gap-2">
                                        <input
                                            id="barang-barcode"
                                            type="text"
                                            value={form.barcode}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                }
                                            }}
                                            onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                                            placeholder={form.id_barang || 'Kode pabrik'}
                                            className="min-w-0 flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        />
                                        <ScanButton onScan={barcode => setForm(prev => ({...prev, barcode}))} />
                                        </div>
                                        <p className="mt-1 text-xs text-slate-500">Kosongkan untuk memakai ID barang.</p>
                                    </div>
                                </div>
                                <div className="mx-auto max-w-xs text-xs">
                                    <BarcodePreview code={form.barcode.trim() || form.id_barang.trim()} />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Barang</label>
                                    <input
                                        type="text"
                                        value={form.nama_barang}
                                        onChange={(e) => setForm({ ...form, nama_barang: e.target.value })}
                                        placeholder="Contoh: SSD NVMe 512GB Kingston NV2"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                                        <select
                                            value={form.id_kategori}
                                            onChange={(e) => setForm({ ...form, id_kategori: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        >
                                            <option value="">Pilih Kategori</option>
                                            {kategoriList.map(k => (
                                                <option key={k.id_kategori} value={k.id_kategori}>{k.nama_kategori}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Merek</label>
                                        <input
                                            type="text"
                                            value={form.merek}
                                            onChange={(e) => setForm({ ...form, merek: e.target.value })}
                                            placeholder="Contoh: Asus, Logitech"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe / Model</label>
                                        <input
                                            type="text"
                                            value={form.tipe}
                                            onChange={(e) => setForm({ ...form, tipe: e.target.value })}
                                            placeholder="Contoh: G102, NV2"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan</label>
                                        <input
                                            type="text"
                                            value={form.satuan}
                                            onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                                            placeholder="Pcs, Unit, Box, dsb"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Beli</label>
                                        <input
                                            type="number"
                                            value={form.harga_beli}
                                            onChange={(e) => setForm({ ...form, harga_beli: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Jual</label>
                                        <input
                                            type="number"
                                            value={form.harga_jual}
                                            onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Batas Stok Minimum</label>
                                        <input
                                            type="number"
                                            disabled={Boolean(userBranch)}
                                            value={form.stok_minimum}
                                            onChange={(e) => setForm({ ...form, stok_minimum: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                            required
                                        />
                                    </div>
                                    {isAddOpen && (
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Stok Awal Gudang {userBranch || 'Pusat'}</label>
                                            <input
                                                type="number"
                                                value={form.stok_gudang}
                                                onChange={(e) => setForm({ ...form, stok_gudang: e.target.value })}
                                                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Spesifikasi Barang</label>
                                    <textarea
                                        value={form.spesifikasi}
                                        onChange={(e) => setForm({ ...form, spesifikasi: e.target.value })}
                                        rows={3}
                                        placeholder="Spesifikasi teknis, garansi, kompatibilitas..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>

                                <div className="flex items-center gap-2 pt-2">
                                    <input
                                        type="checkbox"
                                        id="barang_is_active"
                                        checked={form.is_active}
                                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="barang_is_active" className="text-xs font-medium text-slate-700">
                                        Barang Aktif & Tersedia untuk Transaksi
                                    </label>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsAddOpen(false); setEditItem(null);
                                        }}
                                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl transition shadow-sm"
                                    >
                                        {isAddOpen ? 'Simpan Barang' : 'Perbarui'}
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

BarangIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Katalog Barang', href: '/barang' },
    ],
};
