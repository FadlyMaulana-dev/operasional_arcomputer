import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import {
    MapPin, Plus, Search, Warehouse, Store, CheckCircle2,
    Edit3, Power, Layers, Star, X, ShieldAlert
} from 'lucide-react';

interface LokasiItem {
    id_toko: string;
    nama_toko: string;
    jenis_lokasi: string;
    is_pusat?: boolean;
    alamat?: string;
    is_active: boolean;
    total_item_stok: number;
    total_unit_stok: number;
}

interface Props {
    lokasiList: LokasiItem[];
    userRole?: string;
    filters: { search?: string };
}

export default function LokasiIndex({ lokasiList = [], userRole = 'gudang', filters = {} }: Props) {
    const isOwner = userRole === 'pemilik';
    const [search, setSearch] = useState(filters.search || '');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<LokasiItem | null>(null);

    const [form, setForm] = useState({
        id_toko: '',
        nama_toko: '',
        jenis_lokasi: 'Cabang / Toko',
        is_pusat: false,
        alamat: '',
        is_active: true
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/lokasi', { search }, { preserveState: true });
    };

    const openAddModal = () => {
        const nextId = 'LOC-' + String(lokasiList.length + 1).padStart(2, '0');
        setForm({
            id_toko: nextId,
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
        if (!editItem) return;
        router.put(`/lokasi/${editItem.id_toko}`, form, {
            onSuccess: () => setEditItem(null)
        });
    };

    const handleSetPusat = (id: string, nama: string) => {
        if (confirm(`Tetapkan "${nama}" (${id}) sebagai Gudang Pusat utama? Pemeriksaan pengajuan kebutuhan akan otomatis memeriksa stok di lokasi ini.`)) {
            router.post(`/lokasi/${id}/set-pusat`);
        }
    };

    const handleToggle = (id: string) => {
        if (confirm('Apakah Anda yakin ingin mengubah status aktif lokasi ini?')) {
            router.post(`/lokasi/${id}/toggle`);
        }
    };

    const gudangPusat = lokasiList.find(l => l.is_pusat);

    return (
        <AppLayout breadcrumbs={[{ title: 'AR Computer', href: '/dashboard' }, { title: 'Lokasi Penyimpanan', href: '/lokasi' }]}>
            <Head title="Lokasi Penyimpanan & Konfigurasi Gudang Pusat" />

            <div className="flex flex-col gap-6 p-8 bg-slate-50 min-h-screen">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                                <MapPin className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lokasi Penyimpanan Multi-Cabang</h1>
                                <p className="text-sm text-slate-500">
                                    Konfigurasi master cabang & penetapan Gudang Pusat dinamis untuk pemenuhan pengadaan dan transfer.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Tambah Lokasi
                    </button>
                </div>

                {/* Banner Info Gudang Pusat Terkonfigurasi */}
                <div className="bg-gradient-to-r from-amber-500/10 via-amber-50 to-amber-100/30 border border-amber-200/80 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
                            <Star className="w-5 h-5 fill-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Gudang Pusat Aktif Saat Ini:</span>
                                <span className="font-extrabold text-slate-900 text-sm">
                                    {gudangPusat ? `${gudangPusat.nama_toko} (${gudangPusat.id_toko})` : 'Belum ditetapkan'}
                                </span>
                            </div>
                            <p className="text-xs text-amber-900/80 mt-0.5">
                                Seluruh pengajuan kebutuhan cabang akan otomatis membandingkan stok dengan lokasi ini untuk alokasi transfer barang sebelum mengusulkan pembelian ke pemilik.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Filter and Overview Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                            <Warehouse className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">TOTAL LOKASI</div>
                            <div className="text-xl font-bold text-slate-900">{lokasiList.length} Titik Lokasi</div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">LOKASI AKTIF</div>
                            <div className="text-xl font-bold text-slate-900">{lokasiList.filter(l => l.is_active).length} Lokasi Beroperasi</div>
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                            <Layers className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-slate-500 font-medium">TOTAL UNIT TERDATA</div>
                            <div className="text-xl font-bold text-slate-900">
                                {lokasiList.reduce((acc, curr) => acc + Number(curr.total_unit_stok || 0), 0)} Unit
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table Section */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                        <form onSubmit={handleSearch} className="relative w-full md:w-80">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari nama lokasi, kode, atau alamat..."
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
                                    <th className="px-6 py-4">Kode Lokasi</th>
                                    <th className="px-6 py-4">Nama Gudang / Cabang</th>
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
                                            {lokasi.id_toko}
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900">
                                            <div className="flex items-center gap-2">
                                                {lokasi.jenis_lokasi.includes('Gudang') ? (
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
                                                        title="Tetapkan sebagai Gudang Pusat"
                                                    >
                                                        <Star className="w-3.5 h-3.5 text-amber-600" />
                                                        Jadikan Pusat
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => openEditModal(lokasi)}
                                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    title="Ubah Lokasi"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleToggle(lokasi.id_toko)}
                                                    disabled={lokasi.is_pusat}
                                                    className={`p-1.5 rounded-lg transition ${
                                                        lokasi.is_pusat
                                                            ? 'text-slate-300 cursor-not-allowed'
                                                            : lokasi.is_active 
                                                                ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50' 
                                                                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                                    }`}
                                                    title={lokasi.is_pusat ? 'Gudang pusat tidak bisa dinonaktifkan' : (lokasi.is_active ? 'Nonaktifkan' : 'Aktifkan')}
                                                >
                                                    <Power className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {lokasiList.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                            Belum ada lokasi penyimpanan terdaftar.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Tambah / Ubah */}
                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {isAddOpen ? 'Tambah Lokasi Penyimpanan' : `Ubah Lokasi (${editItem?.id_toko})`}
                                </h3>
                                <button
                                    onClick={() => { setIsAddOpen(false); setEditItem(null); }}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={isAddOpen ? handleCreate : handleUpdate} className="p-6 space-y-4">
                                {isAddOpen && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kode / ID Lokasi</label>
                                        <input
                                            type="text"
                                            value={form.id_toko}
                                            onChange={(e) => setForm({ ...form, id_toko: e.target.value.toUpperCase() })}
                                            placeholder="Contoh: GUDANG-UTAMA atau BANTUL"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                                            required
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lokasi</label>
                                    <input
                                        type="text"
                                        value={form.nama_toko}
                                        onChange={(e) => setForm({ ...form, nama_toko: e.target.value })}
                                        placeholder="Contoh: Gudang Sentral Bantul"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Lokasi</label>
                                    <select
                                        value={form.jenis_lokasi}
                                        onChange={(e) => setForm({ ...form, jenis_lokasi: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                                    >
                                        <option value="Gudang Pusat">Gudang Pusat / Logistik</option>
                                        <option value="Cabang / Toko">Cabang / Toko Ritel</option>
                                        <option value="Gudang Servis">Gudang Servis & Sparepart</option>
                                        <option value="Transit">Lokasi Transit</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
                                    <textarea
                                        value={form.alamat}
                                        onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                        placeholder="Alamat detail lokasi..."
                                        rows={3}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                </div>

                                {isOwner && (
                                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2.5">
                                        <input
                                            type="checkbox"
                                            id="is_pusat"
                                            checked={form.is_pusat}
                                            onChange={(e) => setForm({ ...form, is_pusat: e.target.checked })}
                                            className="mt-0.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                                        />
                                        <div>
                                            <label htmlFor="is_pusat" className="text-xs font-bold text-amber-900 block cursor-pointer">
                                                Tetapkan sebagai Gudang Pusat
                                            </label>
                                            <p className="text-[11px] text-amber-700">
                                                Menjadikan lokasi ini rujukan utama pemeriksaan ketersediaan stok pada modul pengadaan kebutuhan cabang.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center gap-2 pt-1">
                                    <input
                                        type="checkbox"
                                        id="is_active"
                                        checked={form.is_active}
                                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="is_active" className="text-xs font-medium text-slate-700">
                                        Status Lokasi Aktif & Siap Menerima Stok
                                    </label>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => { setIsAddOpen(false); setEditItem(null); }}
                                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl transition shadow-sm"
                                    >
                                        {isAddOpen ? 'Simpan Lokasi' : 'Perbarui'}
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
