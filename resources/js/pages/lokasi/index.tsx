import { Head, router } from '@inertiajs/react';
import {
    MapPin, Plus, Search, Warehouse, Store,
    Edit3, Power, Layers, Star, X, Boxes
} from 'lucide-react';
import { useState } from 'react';

interface LokasiItem {
    id_toko: string;
    kode_cabang?: string;
    nama_toko: string;
    jenis_lokasi: string;
    is_pusat?: boolean;
    alamat?: string;
    is_active: boolean;
    total_item_stok: number;
    total_unit_stok: number;
}

interface PenyimpananItem {
    id_lokasi: string;
    id_cabang: string;
    nama_cabang: string;
    kode_lokasi: string;
    nama_lokasi: string;
    jenis_lokasi: string;
    area_rak?: string;
    is_active: boolean;
    total_unit_stok: number;
    total_item_stok: number;
}

interface Props {
    lokasiList: LokasiItem[];
    penyimpananList: PenyimpananItem[];
    userRole?: string;
    filters: { search?: string };
}

export default function LokasiIndex({ lokasiList = [], penyimpananList = [], userRole = 'gudang', filters = {} }: Props) {
    const isOwner = ['admin', 'pemilik'].includes(userRole);
    const [search, setSearch] = useState(filters.search || '');
    const [activeSection, setActiveSection] = useState<'cabang' | 'penyimpanan'>('cabang');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<LokasiItem | null>(null);

    const [form, setForm] = useState({
        id_toko: '',
        kode_cabang: '',
        nama_toko: '',
        jenis_lokasi: 'Cabang / Toko',
        is_pusat: false,
        alamat: '',
        is_active: true
    });

    // Modal Lokasi Penyimpanan
    const [isAddStorageOpen, setIsAddStorageOpen] = useState(false);
    const [editStorageItem, setEditStorageItem] = useState<PenyimpananItem | null>(null);
    const [storageForm, setStorageForm] = useState({
        id_cabang: lokasiList[0]?.id_toko || '',
        kode_lokasi: '',
        nama_lokasi: '',
        jenis_lokasi: 'Gudang Utama',
        area_rak: '',
        is_active: true,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/lokasi', { search }, { preserveState: true });
    };

    const openAddModal = () => {
        const nextId = 'CAB-' + String(lokasiList.length + 1).padStart(2, '0');
        setForm({
            id_toko: nextId,
            kode_cabang: nextId,
            nama_toko: '',
            jenis_lokasi: 'Cabang / Toko',
            is_pusat: false,
            alamat: '',
            is_active: true
        });
        setIsAddOpen(true);
    };

    const openEditModal = (item: LokasiItem) => {
        setEditItem(item);
        setForm({
            id_toko: item.id_toko,
            kode_cabang: item.kode_cabang || item.id_toko,
            nama_toko: item.nama_toko,
            jenis_lokasi: item.jenis_lokasi || 'Cabang / Toko',
            is_pusat: Boolean(item.is_pusat),
            alamat: item.alamat || '',
            is_active: Boolean(item.is_active)
        });
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/lokasi', form, {
            onSuccess: () => setIsAddOpen(false)
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editItem) {
            return;
        }

        router.put(`/lokasi/${editItem.id_toko}`, form, {
            onSuccess: () => setEditItem(null)
        });
    };

    const handleSetPusat = (id: string, nama: string) => {
        if (confirm(`Tetapkan "${nama}" (${id}) sebagai Gudang Pusat utama?`)) {
            router.post(`/lokasi/${id}/set-pusat`);
        }
    };

    const handleToggle = (id: string) => {
        if (confirm('Apakah Anda yakin ingin mengubah status aktif cabang ini?')) {
            router.post(`/lokasi/${id}/toggle`);
        }
    };

    const openAddStorage = () => {
        setStorageForm({
            id_cabang: lokasiList[0]?.id_toko || '',
            kode_lokasi: 'RAK-' + String(penyimpananList.length + 1).padStart(2, '0'),
            nama_lokasi: '',
            jenis_lokasi: 'Rak Penyimpanan',
            area_rak: '',
            is_active: true,
        });
        setIsAddStorageOpen(true);
    };

    const openEditStorage = (item: PenyimpananItem) => {
        setEditStorageItem(item);
        setStorageForm({
            id_cabang: item.id_cabang,
            kode_lokasi: item.kode_lokasi,
            nama_lokasi: item.nama_lokasi,
            jenis_lokasi: item.jenis_lokasi,
            area_rak: item.area_rak || '',
            is_active: Boolean(item.is_active),
        });
    };

    const handleSaveStorage = (e: React.FormEvent) => {
        e.preventDefault();

        if (editStorageItem) {
            router.put(`/lokasi/penyimpanan/${editStorageItem.id_lokasi}`, storageForm, {
                onError: errors => alert(Object.values(errors)[0]),
                onSuccess: () => setEditStorageItem(null)
            });
        } else {
            router.post('/lokasi/penyimpanan', storageForm, {
                onSuccess: () => setIsAddStorageOpen(false)
            });
        }
    };

    const handleToggleStorage = (idLokasi: string) => {
        router.post(`/lokasi/penyimpanan/${idLokasi}/toggle`, {}, { onError: errors => alert(Object.values(errors)[0]) });
    };

    const gudangPusat = isOwner ? lokasiList.find(l => l.is_pusat) : lokasiList[0];

    return (
        <>
            <Head title="Cabang & Lokasi Penyimpanan" />

            <div className="operational-page">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                            <MapPin className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Cabang & Lokasi Penyimpanan</h1>
                            <p className="text-sm text-slate-500">
                                Kelola master Cabang (Toko), penetapan Gudang Pusat, dan sub-lokasi Rak / Etalase Penyimpanan.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={openAddStorage}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                        >
                            <Boxes className="w-4 h-4" /> Tambah Rak / Lokasi Simpan
                        </button>
                        {isOwner && <button
                            onClick={openAddModal}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Tambah Cabang
                        </button>}
                    </div>
                </div>

                {/* Banner Gudang Pusat */}
                <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-amber-100/30 border border-amber-200/80 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
                            <Star className="w-5 h-5 fill-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">{isOwner ? 'Gudang Pusat Aktif' : 'Cabang Anda'}</span>
                                <span className="font-extrabold text-slate-900 text-sm">
                                    {gudangPusat ? `${gudangPusat.nama_toko} (${gudangPusat.kode_cabang || gudangPusat.id_toko})` : 'Belum ditetapkan'}
                                </span>
                            </div>
                            <p className="text-xs text-amber-900/80 mt-0.5">
                                Setiap cabang dapat memiliki beberapa lokasi penyimpanan fisik (Gudang, Etalase, Rak Sparepart) untuk pencatatan persediaan per lokasi.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Overview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Warehouse className="w-5 h-5" /></div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">TOTAL CABANG</div>
                            <div className="text-xl font-bold text-slate-900">{lokasiList.length} Cabang</div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><Boxes className="w-5 h-5" /></div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">LOKASI PENYIMPANAN</div>
                            <div className="text-xl font-bold text-slate-900">{penyimpananList.length} Rak / Area</div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Layers className="w-5 h-5" /></div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">TOTAL UNIT TERDATA</div>
                            <div className="text-xl font-bold text-slate-900">
                                {lokasiList.reduce((acc, curr) => acc + Number(curr.total_unit_stok || 0), 0)} Unit
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sub-Tab Switcher */}
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                    <button
                        onClick={() => setActiveSection('cabang')}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${activeSection === 'cabang' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'}`}
                    >
                        Master Cabang ({lokasiList.length})
                    </button>
                    <button
                        onClick={() => setActiveSection('penyimpanan')}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${activeSection === 'penyimpanan' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'}`}
                    >
                        Lokasi Penyimpanan Fisik ({penyimpananList.length})
                    </button>
                </div>

                {activeSection === 'cabang' ? (
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                            <form onSubmit={handleSearch} className="relative w-full md:w-80">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    placeholder="Cari nama cabang, kode, atau alamat..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                                />
                            </form>
                            <div className="text-xs text-slate-500">
                                Penetapan Gudang Pusat bersifat dinamis dan dapat diubah sewaktu-waktu oleh Pemilik.
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-6 py-4">Kode Cabang</th>
                                        <th className="px-6 py-4">Nama Cabang</th>
                                        <th className="px-6 py-4">Jenis & Peran</th>
                                        <th className="px-6 py-4">Alamat</th>
                                        <th className="px-6 py-4 text-center">Stok Terdata</th>
                                        <th className="px-6 py-4 text-center">Status</th>
                                        <th className="px-6 py-4 text-right">Aksi & Peran</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {lokasiList.map((lokasi) => (
                                        <tr key={lokasi.id_toko} className={`hover:bg-slate-50/60 transition ${lokasi.is_pusat ? 'bg-amber-50/20' : ''}`}>
                                            <td className="px-6 py-4 font-mono font-bold text-xs text-slate-700">
                                                {lokasi.kode_cabang || lokasi.id_toko}
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">
                                                <div className="flex items-center gap-2">
                                                    {lokasi.jenis_lokasi.includes('Gudang') || lokasi.jenis_lokasi.includes('Pusat') ? (
                                                        <Warehouse className="w-4 h-4 text-blue-600" />
                                                    ) : (
                                                        <Store className="w-4 h-4 text-indigo-600" />
                                                    )}
                                                    <span>{lokasi.nama_toko}</span>
                                                    {lokasi.is_pusat && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                                                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> PUSAT
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                    {lokasi.jenis_lokasi}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 text-xs max-w-xs truncate">
                                                {lokasi.alamat || '-'}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="inline-flex flex-col items-center">
                                                    <span className="font-bold text-slate-900">{lokasi.total_unit_stok} Unit</span>
                                                    <span className="text-[11px] text-slate-400">({lokasi.total_item_stok} SKU)</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {lokasi.is_active ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Aktif
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span> Nonaktif
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {!lokasi.is_pusat && isOwner && (
                                                        <button
                                                            onClick={() => handleSetPusat(lokasi.id_toko, lokasi.nama_toko)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition"
                                                        >
                                                            <Star className="w-3.5 h-3.5 text-amber-600" />
                                                            Jadikan Pusat
                                                        </button>
                                                    )}
                                                    {isOwner && <button
                                                        onClick={() => openEditModal(lokasi)}
                                                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>}
                                                    {isOwner && <button
                                                        onClick={() => handleToggle(lokasi.id_toko)}
                                                        disabled={lokasi.is_pusat}
                                                        className={`p-1.5 rounded-lg transition ${
                                                            lokasi.is_pusat
                                                                ? 'text-slate-300 cursor-not-allowed'
                                                                : lokasi.is_active
                                                                    ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                                                                    : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                                        }`}
                                                    >
                                                        <Power className="w-4 h-4" />
                                                    </button>}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {lokasiList.map((cabang) => {
                            const listCabang = penyimpananList.filter((lp) => lp.id_cabang === cabang.id_toko);
                            const totalUnitCabang = listCabang.reduce((sum, lp) => sum + Number(lp.total_unit_stok || 0), 0);

                            return (
                                <div key={cabang.id_toko} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                                    <div className={`p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cabang.is_pusat ? 'bg-amber-50/40' : 'bg-indigo-50/40'}`}>
                                        <div className="flex items-center gap-2.5">
                                            <div className={`p-2 rounded-lg ${cabang.is_pusat ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                                {cabang.is_pusat ? <Warehouse className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-bold text-slate-900">
                                                        Lokasi Penyimpanan — {cabang.nama_toko}
                                                    </span>
                                                    {cabang.is_pusat && (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                                            Gudang Pusat
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-slate-500">
                                                    {listCabang.length} area/rak terdaftar • Total {totalUnitCabang} Unit tersimpan
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStorageForm({
                                                    id_cabang: cabang.id_toko,
                                                    kode_lokasi: 'RAK-' + String(penyimpananList.length + 1).padStart(2, '0'),
                                                    nama_lokasi: '',
                                                    jenis_lokasi: 'Rak Penyimpanan',
                                                    area_rak: '',
                                                    is_active: true,
                                                });
                                                setIsAddStorageOpen(true);
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition shadow-xs"
                                        >
                                            <Plus className="w-3.5 h-3.5" /> Tambah di {cabang.nama_toko}
                                        </button>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                                <tr>
                                                    <th className="px-6 py-3.5">Kode Lokasi</th>
                                                    <th className="px-6 py-3.5">Nama Lokasi</th>
                                                    <th className="px-6 py-3.5">Jenis / Area Rak</th>
                                                    <th className="px-6 py-3.5 text-center">Stok Tersimpan</th>
                                                    <th className="px-6 py-3.5 text-center">Status</th>
                                                    <th className="px-6 py-3.5 text-right">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {listCabang.map((lp) => (
                                                    <tr key={lp.id_lokasi} className="hover:bg-slate-50/60 transition">
                                                        <td className="px-6 py-3.5 font-mono text-xs font-bold text-indigo-700">{lp.kode_lokasi}</td>
                                                        <td className="px-6 py-3.5 font-medium text-slate-900">{lp.nama_lokasi}</td>
                                                        <td className="px-6 py-3.5 text-xs text-slate-600">
                                                            <span className="px-2 py-0.5 bg-slate-100 rounded border border-slate-200 font-medium">{lp.jenis_lokasi}</span>
                                                            {lp.area_rak && <span className="ml-2 text-slate-500">({lp.area_rak})</span>}
                                                        </td>
                                                        <td className="px-6 py-3.5 text-center font-bold text-slate-900">
                                                            {lp.total_unit_stok} Unit <span className="text-xs font-normal text-slate-400">({lp.total_item_stok} SKU)</span>
                                                        </td>
                                                        <td className="px-6 py-3.5 text-center">
                                                            {lp.is_active ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Aktif</span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">Nonaktif</span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-3.5 text-right">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <button onClick={() => openEditStorage(lp)} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
                                                                    <Edit3 className="w-4 h-4" />
                                                                </button>
                                                                <button onClick={() => handleToggleStorage(lp.id_lokasi)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition">
                                                                    <Power className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {listCabang.length === 0 && (
                                                    <tr>
                                                        <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-xs">
                                                            Belum ada lokasi penyimpanan fisik terdaftar untuk {cabang.nama_toko}.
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

                {/* Modal Tambah / Ubah Cabang */}
                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {isAddOpen ? 'Tambah Cabang Baru' : `Ubah Cabang (${editItem?.id_toko})`}
                                </h3>
                                <button onClick={() => {
                                    setIsAddOpen(false); setEditItem(null);
                                }} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={isAddOpen ? handleCreate : handleUpdate} className="p-6 space-y-4">
                                {isAddOpen && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">ID / Kode Cabang</label>
                                        <input
                                            type="text"
                                            value={form.id_toko}
                                            onChange={(e) => setForm({ ...form, id_toko: e.target.value.toUpperCase(), kode_cabang: e.target.value.toUpperCase() })}
                                            placeholder="Contoh: SLEMAN atau CAB-03"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                                            required
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Cabang</label>
                                    <input
                                        type="text"
                                        value={form.nama_toko}
                                        onChange={(e) => setForm({ ...form, nama_toko: e.target.value })}
                                        placeholder="Contoh: Cabang Sleman"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Cabang</label>
                                    <select
                                        value={form.jenis_lokasi}
                                        onChange={(e) => setForm({ ...form, jenis_lokasi: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                    >
                                        <option value="Pusat & Gudang Sumber">Pusat & Gudang Sumber</option>
                                        <option value="Cabang / Toko">Cabang / Toko Ritel</option>
                                        <option value="Gudang Servis">Gudang Servis & Sparepart</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
                                    <textarea
                                        value={form.alamat}
                                        onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                        rows={2}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                    />
                                </div>

                                {isOwner && (
                                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2.5">
                                        <input
                                            type="checkbox"
                                            id="is_pusat"
                                            checked={form.is_pusat}
                                            onChange={(e) => setForm({ ...form, is_pusat: e.target.checked })}
                                            className="mt-0.5 rounded border-amber-300 text-amber-600"
                                        />
                                        <label htmlFor="is_pusat" className="text-xs font-bold text-amber-900 cursor-pointer">
                                            Tetapkan sebagai Gudang Pusat
                                        </label>
                                    </div>
                                )}

                                <div className="flex items-center gap-2 pt-1">
                                    <input
                                        type="checkbox"
                                        id="is_active"
                                        checked={form.is_active}
                                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                    />
                                    <label htmlFor="is_active" className="text-xs font-medium text-slate-700">Status Cabang Aktif</label>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                    <button type="button" onClick={() => {
                                        setIsAddOpen(false); setEditItem(null);
                                    }} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl">Simpan</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Tambah / Ubah Lokasi Penyimpanan */}
                {(isAddStorageOpen || editStorageItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {editStorageItem ? 'Ubah Lokasi Penyimpanan' : 'Tambah Lokasi Penyimpanan'}
                                </h3>
                                <button onClick={() => {
                                    setIsAddStorageOpen(false); setEditStorageItem(null);
                                }} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSaveStorage} className="p-6 space-y-4">
                                {!editStorageItem && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang</label>
                                        <select
                                            value={storageForm.id_cabang}
                                            onChange={(e) => setStorageForm({ ...storageForm, id_cabang: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                            required
                                        >
                                            {lokasiList.map((c) => (
                                                <option key={c.id_toko} value={c.id_toko}>{c.nama_toko}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Lokasi (Unik per Cabang)</label>
                                    <input
                                        type="text"
                                        value={storageForm.kode_lokasi}
                                        onChange={(e) => setStorageForm({ ...storageForm, kode_lokasi: e.target.value.toUpperCase() })}
                                        placeholder="Contoh: RAK-A1 atau ETALASE-01"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lokasi Penyimpanan</label>
                                    <input
                                        type="text"
                                        value={storageForm.nama_lokasi}
                                        onChange={(e) => setStorageForm({ ...storageForm, nama_lokasi: e.target.value })}
                                        placeholder="Contoh: Rak Sparepart Lantai 2"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Lokasi</label>
                                        <select
                                            value={storageForm.jenis_lokasi}
                                            onChange={(e) => setStorageForm({ ...storageForm, jenis_lokasi: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="Gudang Utama">Gudang Utama</option>
                                            <option value="Rak Penyimpanan">Rak Penyimpanan</option>
                                            <option value="Etalase Toko">Etalase Toko</option>
                                            <option value="Rak Sparepart">Rak Sparepart</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Zona Rak</label>
                                        <input
                                            type="text"
                                            value={storageForm.area_rak}
                                            onChange={(e) => setStorageForm({ ...storageForm, area_rak: e.target.value })}
                                            placeholder="Zona A / Lt 1"
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                    <button type="button" onClick={() => {
                                        setIsAddStorageOpen(false); setEditStorageItem(null);
                                    }} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl">Simpan</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

LokasiIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Cabang & Lokasi Penyimpanan', href: '/lokasi' },
    ],
};
