import { Head, router } from '@inertiajs/react';
import {
    Truck, Search, Plus, Edit3, Trash2, Power, Phone,
    History, X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { PhoneInput } from '@/components/phone-input';

interface RiwayatItem {
    id_pembelian: string;
    tanggal_pembelian: string;
    total_pembelian: number;
    status: string;
}

interface SupplierItem {
    id_supplier: string;
    nama_supplier: string;
    is_active: boolean;
    alamat?: string;
    no_hp?: string;
    email?: string | null;
    total_transaksi: number;
    total_nominal_pembelian: number;
    pembelian_terakhir?: string;
    riwayat?: RiwayatItem[];
}

interface Props {
    supplier: SupplierItem[];
    filters: { search?: string };
}

export default function SupplierIndex({ supplier = [], filters = {} }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<SupplierItem | null>(null);
    const [viewRiwayatItem, setViewRiwayatItem] = useState<SupplierItem | null>(null);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const showErrors = (messages: Record<string, string>) => {
        setErrors(messages);
        toast.error(Object.values(messages).join(' '));
    };
    const [form, setForm] = useState({
        email: '',
        nama_supplier: '',
        no_hp: '',
        alamat: '',
        is_active: true
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/supplier', { search }, { preserveState: true });
    };

    const openAddModal = () => {
        setErrors({});
        setForm({
            email: '',
            nama_supplier: '',
            no_hp: '',
            alamat: '',
            is_active: true
        });
        setIsAddOpen(true);
    };

    const openEditModal = (item: SupplierItem) => {
        setErrors({});
        setEditItem(item);
        setForm({
            email: item.email || '',
            nama_supplier: item.nama_supplier,
            no_hp: item.no_hp || '',
            alamat: item.alamat || '',
            is_active: item.is_active
        });
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/supplier', form, {
            onError: showErrors,
            onSuccess: () => {
                setSearch('');
                setIsAddOpen(false);
            }
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editItem) {
            return;
        }

        router.put(`/supplier/${editItem.id_supplier}`, form, {
            onError: showErrors,
            onSuccess: () => setEditItem(null)
        });
    };

    const handleToggle = (id: string) => {
        router.post(`/supplier/${id}/toggle`);
    };

    const handleDelete = (id: string) => {
        if (confirm('Apakah Anda yakin ingin menghapus / menonaktifkan supplier ini?')) {
            router.delete(`/supplier/${id}`);
        }
    };

    return (
        <>
            <Head title="Supplier" />

            <div className="operational-page">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                                <Truck className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Supplier & Rekanan</h1>
                                <p className="text-sm text-slate-500">Kelola identitas, kontak, alamat, status aktif, serta pantau riwayat transaksi setiap supplier.</p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Tambah Supplier
                    </button>
                </div>

                {/* Table Section */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-3">
                        <form onSubmit={handleSearch} className="relative w-full md:w-80">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari nama, telepon, email, alamat..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                            />
                            {filters.search && (
                                <button type="button" aria-label="Hapus filter supplier" className="absolute right-2 top-2 text-slate-500" onClick={() => router.get('/supplier')}>
                                    <X size={18} />
                                </button>
                            )}
                        </form>
                        <div className="text-sm text-slate-500 font-medium">
                            {supplier.length} Supplier Terdaftar
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID Supplier</th>
                                    <th className="px-6 py-4">Nama Supplier</th>
                                    <th className="px-6 py-4">Kontak (HP/WA)</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Alamat</th>
                                    <th className="px-6 py-4 text-center">Riwayat Pembelian</th>
                                    <th className="px-6 py-4 text-center">Status</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {supplier.map((s) => (
                                    <tr key={s.id_supplier} className="hover:bg-slate-50/60 transition">
                                        <td className="px-6 py-4 font-mono font-semibold text-slate-700">{s.id_supplier}</td>
                                        <td className="px-6 py-4 font-bold text-slate-900">
                                            {s.nama_supplier}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">
                                            <div className="flex items-center gap-1.5 text-xs">
                                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                                {s.no_hp || '-'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-600">{s.email || '-'}</td>
                                        <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate">
                                            {s.alamat || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button
                                                onClick={() => setViewRiwayatItem(s)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition border border-blue-200"
                                            >
                                                <History className="w-3.5 h-3.5" />
                                                <span>{s.total_transaksi} Transaksi</span>
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {s.is_active ? (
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
                                                <button
                                                    onClick={() => openEditModal(s)}
                                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    title="Ubah Supplier"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleToggle(s.id_supplier)}
                                                    className={`p-1.5 rounded-lg transition ${
                                                        s.is_active 
                                                            ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50' 
                                                            : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                                    }`}
                                                    title={s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                >
                                                    <Power className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(s.id_supplier)}
                                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                                    title="Hapus Supplier"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {supplier.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                            Belum ada data supplier.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Riwayat Pembelian */}
                {viewRiwayatItem && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-lg">
                                        Riwayat Pembelian: {viewRiwayatItem.nama_supplier}
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Total belanja: Rp {Number(viewRiwayatItem.total_nominal_pembelian || 0).toLocaleString('id-ID')}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setViewRiwayatItem(null)}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 max-h-96 overflow-y-auto space-y-3">
                                {viewRiwayatItem.riwayat && viewRiwayatItem.riwayat.length > 0 ? (
                                    viewRiwayatItem.riwayat.map((r) => (
                                        <div key={r.id_pembelian} className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
                                            <div>
                                                <div className="font-mono font-semibold text-xs text-blue-600">{r.id_pembelian}</div>
                                                <div className="text-xs text-slate-500 mt-0.5">Tanggal: {r.tanggal_pembelian}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-bold text-sm text-slate-900">
                                                    Rp {Number(r.total_pembelian || 0).toLocaleString('id-ID')}
                                                </div>
                                                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase mt-0.5 ${
                                                    r.status === 'diterima' ? 'bg-emerald-100 text-emerald-800' :
                                                    r.status === 'disetujui' ? 'bg-blue-100 text-blue-800' :
                                                    r.status === 'ditolak' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                                                }`}>
                                                    {r.status.replace('_', ' ')}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-8 text-center text-slate-400 text-sm">
                                        Belum ada riwayat pesanan pembelian untuk supplier ini.
                                    </div>
                                )}
                            </div>

                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                                <button
                                    onClick={() => setViewRiwayatItem(null)}
                                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
                                >
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Tambah / Ubah */}
                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {isAddOpen ? 'Tambah Supplier Baru' : `Ubah Supplier (${editItem?.id_supplier})`}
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

                            <form noValidate onSubmit={isAddOpen ? handleCreate : handleUpdate} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Supplier / PT</label>
                                    <input
                                        type="text"
                                        value={form.nama_supplier}
                                        onChange={(e) => {
                                            setErrors({ ...errors, nama_supplier: '' });
                                            setForm({ ...form, nama_supplier: e.target.value });
                                        }}
                                        placeholder="Contoh: PT Surya Komputindo"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                        required
                                    />
                                    {errors.nama_supplier && <p role="alert" className="mt-1 text-sm text-red-600">{errors.nama_supplier}</p>}
                                    {errors.nama_supplier && form.nama_supplier.trim() && (
                                        <button type="button" className="mt-2 text-sm font-semibold text-blue-700 underline"
                                            onClick={() => router.get('/supplier', { search: form.nama_supplier.trim() }, { preserveState: false })}>
                                            Cari supplier di daftar
                                        </button>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Kontak / WhatsApp (wajib)</label>
                                    <PhoneInput
                                        supplier
                                        value={form.no_hp}
                                        onValue={(value) => {
                                            setErrors({ ...errors, no_hp: '' });
                                            setForm({ ...form, no_hp: value });
                                        }}
                                        placeholder="Contoh: 081234567890"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                    {errors.no_hp && <p role="alert" className="mt-1 text-sm text-red-600">{errors.no_hp}</p>}
                                </div>
                                <div>
                                    <label htmlFor="supplier-email" className="block text-xs font-semibold text-slate-700 mb-1">Email (opsional)</label>
                                    <input
                                        id="supplier-email"
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => {
                                            setErrors({ ...errors, email: '' });
                                            setForm({ ...form, email: e.target.value });
                                        }}
                                        placeholder="supplier@example.com"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                    {errors.email && <p role="alert" className="mt-1 text-sm text-red-600">{errors.email}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Kantor / Gudang</label>
                                    <textarea
                                        value={form.alamat}
                                        onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                        placeholder="Alamat lengkap supplier..."
                                        rows={3}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    />
                                </div>

                                <div className="flex items-center gap-2 pt-2">
                                    <input
                                        type="checkbox"
                                        id="sup_is_active"
                                        checked={form.is_active}
                                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="sup_is_active" className="text-xs font-medium text-slate-700">
                                        Status Supplier Aktif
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
                                        {isAddOpen ? 'Simpan Supplier' : 'Perbarui'}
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

SupplierIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Supplier', href: '/supplier' },
    ],
};
