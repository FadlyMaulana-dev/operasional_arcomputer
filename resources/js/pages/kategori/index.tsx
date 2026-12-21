import { Head, router } from '@inertiajs/react';
import {
    Tags, Search, Plus, Edit3, Trash2, X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface KategoriItem {
    id_kategori: string;
    nama_kategori: string;
    deskripsi?: string;
    jumlah_barang: number;
}

interface Props {
    kategori: KategoriItem[];
    filters: { search?: string };
}

export default function KategoriIndex({ kategori = [], filters = {} }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<KategoriItem | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const showErrors = (messages: Record<string, string>) => {
        setErrors(messages);
        toast.error(Object.values(messages).join(' '));
    };

    const [form, setForm] = useState({
        id_kategori: '',
        nama_kategori: '',
        deskripsi: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/kategori', { search }, { preserveState: true });
    };

    const openAddModal = () => {
        setErrors({});
        const nextId = 'KAT-' + String(kategori.length + 1).padStart(3, '0');
        setForm({
            id_kategori: nextId,
            nama_kategori: '',
            deskripsi: ''
        });
        setIsAddOpen(true);
    };

    const openEditModal = (item: KategoriItem) => {
        setErrors({});
        setEditItem(item);
        setForm({
            id_kategori: item.id_kategori,
            nama_kategori: item.nama_kategori,
            deskripsi: item.deskripsi || ''
        });
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/kategori', form, {
            onError: showErrors,
            onSuccess: () => setIsAddOpen(false)
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editItem) {
            return;
        }

        router.put(`/kategori/${editItem.id_kategori}`, form, {
            onError: showErrors,
            onSuccess: () => setEditItem(null)
        });
    };

    const handleDelete = (id: string, count: number) => {
        if (count > 0) {
            alert('Kategori tidak dapat dihapus karena masih digunakan oleh produk barang.');

            return;
        }

        if (confirm('Apakah Anda yakin ingin menghapus kategori ini?')) {
            router.delete(`/kategori/${id}`);
        }
    };

    return (
        <>
            <Head title="Kategori Barang" />

            <div className="operational-page">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                                <Tags className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kategori Barang</h1>
                                <p className="text-sm text-slate-500">Kelompokkan barang agar pencarian, persediaan, dan penyaringan lebih mudah (perangkat komputer, aksesori, sparepart).</p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Tambah Kategori
                    </button>
                </div>

                {/* Table Section */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                        <form onSubmit={handleSearch} className="relative w-full md:w-80">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari nama kategori atau ID..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                            />
                        </form>
                        <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
                            <span>Total {kategori.length} Kategori Terdaftar</span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID Kategori</th>
                                    <th className="px-6 py-4">Nama Kategori</th>
                                    <th className="px-6 py-4">Deskripsi / Contoh</th>
                                    <th className="px-6 py-4 text-center">Jumlah Barang Terkait</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {kategori.map((k) => (
                                    <tr key={k.id_kategori} className="hover:bg-slate-50/60 transition">
                                        <td className="px-6 py-4 font-mono font-semibold text-slate-700">{k.id_kategori}</td>
                                        <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
                                            {k.nama_kategori}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-xs">
                                            {k.deskripsi || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">
                                                {k.jumlah_barang} Produk
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => openEditModal(k)}
                                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    title="Ubah Kategori"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(k.id_kategori, k.jumlah_barang)}
                                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                                    title="Hapus Kategori"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {kategori.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                                            Belum ada kategori barang.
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
                                    {isAddOpen ? 'Tambah Kategori Barang' : `Ubah Kategori (${editItem?.id_kategori})`}
                                </h3>
                                <button
                                    onClick={() => {
                                        setIsAddOpen(false); setEditItem(null);
                                    }}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={isAddOpen ? handleCreate : handleUpdate} className="p-6 space-y-4">
                                {isAddOpen && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">ID Kategori</label>
                                        <input
                                            type="text"
                                            value={form.id_kategori}
                                            onChange={(e) => {
                                                setErrors({ ...errors, id_kategori: '' });
                                                setForm({ ...form, id_kategori: e.target.value.toUpperCase() });
                                            }}
                                            placeholder="Contoh: KAT-001"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                                            required
                                        />
                                        {errors.id_kategori && <p role="alert" className="mt-1 text-sm text-red-600">{errors.id_kategori}</p>}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kategori</label>
                                    <input
                                        type="text"
                                        value={form.nama_kategori}
                                        onChange={(e) => {
                                            setErrors({ ...errors, nama_kategori: '' });
                                            setForm({ ...form, nama_kategori: e.target.value });
                                        }}
                                        placeholder="Contoh: Sparepart Komputer, Aksesori, dsb"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                        required
                                    />
                                    {errors.nama_kategori && <p role="alert" className="mt-1 text-sm text-red-600">{errors.nama_kategori}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi / Contoh Produk</label>
                                    <textarea
                                        value={form.deskripsi}
                                        onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                                        placeholder="Keterangan cakupan kategori barang..."
                                        rows={3}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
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
                                        {isAddOpen ? 'Simpan Kategori' : 'Perbarui'}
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

KategoriIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Kategori Barang', href: '/kategori' },
    ],
};
