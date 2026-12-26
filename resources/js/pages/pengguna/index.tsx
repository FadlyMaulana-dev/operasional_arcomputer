import { Head, router } from '@inertiajs/react';
import { Users, Search, UserPlus, Edit3, Trash2, Shield, X } from 'lucide-react';
import { useState } from 'react';

interface PenggunaItem {
    id_pengguna: string;
    username: string;
    id_cabang: string | null;
    role: 'pemilik' | 'admin' | 'gudang' | 'penjualan' | 'service';
}

interface Props {
    cabangList: Record<string, string>;
    penggunaList: PenggunaItem[];
    userRole: string;
    currentUserId?: string;
    filters?: { search?: string; role?: string };
}

const roleBadge: Record<string, { label: string; cls: string }> = {
    admin: { label: 'Admin', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
    pemilik: { label: 'Pemilik', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    gudang: { label: 'Gudang', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    penjualan: { label: 'Kasir', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    service: { label: 'Teknisi', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export default function PenggunaIndex({
    penggunaList = [], cabangList = {},
    userRole = 'gudang',
    currentUserId,
    filters = {},
}: Props) {
    const isOwner = userRole === 'pemilik';
    const canManage = isOwner || userRole === 'admin';
    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || 'semua');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<PenggunaItem | null>(null);

    const [form, setForm] = useState({
        username: '',
        password: '',
        id_cabang: '', role: 'gudang' as 'pemilik' | 'admin' | 'gudang' | 'penjualan' | 'service',
    });

    const handleFilter = (nextRole?: string) => {
        const r = nextRole ?? roleFilter;
        setRoleFilter(r);
        router.get('/pengguna', { search, role: r }, { preserveState: true });
    };

    const openAdd = () => {
        setForm({ username: '', password: '', id_cabang: '', role: 'gudang' });
        setIsAddOpen(true);
    };

    const openEdit = (item: PenggunaItem) => {
        setForm({ username: item.username, password: '', role: item.role, id_cabang: item.id_cabang ?? '' });
        setEditItem(item);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editItem) {
            router.put(`/pengguna/${editItem.id_pengguna}`, form, {
                onSuccess: () => setEditItem(null),
            });
        } else {
            router.post('/pengguna', form, {
                onSuccess: () => setIsAddOpen(false),
            });
        }
    };

    const handleDelete = (item: PenggunaItem) => {
        if (confirm(`Hapus akun "${item.username}"?`)) {
            router.delete(`/pengguna/${item.id_pengguna}`);
        }
    };

    return (
        <>
            <Head title="Manajemen Data Pengguna" />
            <div className="operational-page">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Data Pengguna & Hak Akses</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Kelola akun, peran, dan cabang pengguna.
                        </p>
                    </div>
                    {canManage && (
                        <button
                            onClick={openAdd}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm shadow-sm"
                        >
                            <UserPlus className="w-4 h-4" /> Tambah Pengguna
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:flex sm:flex-wrap">
                    {['semua', 'pemilik', 'admin', 'gudang', 'penjualan', 'service'].map((r) => (
                        <button
                            key={r}
                            onClick={() => handleFilter(r)}
                            className={`px-1 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                                roleFilter === r ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            {r === 'semua' ? 'Semua Peran' : roleBadge[r]?.label || r}
                        </button>
                    ))}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleFilter();
                            }}
                            className="relative"
                        >
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari username atau ID..."
                                className="pl-9 pr-4 py-2 w-full sm:w-[300px] border border-slate-200 rounded-lg text-sm bg-white"
                            />
                        </form>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <Users className="w-4 h-4" />
                            <span className="font-medium">{penggunaList.length} akun</span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="mobile-cards w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID Pengguna</th>
                                    <th className="px-6 py-4">Username</th>
                                    <th className="px-6 py-4">Peran / Role</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {penggunaList.map((u) => {
                                    const badge = roleBadge[u.role] || { label: u.role, cls: 'bg-slate-100 text-slate-700 border-slate-200' };

                                    return (
                                        <tr key={u.id_pengguna} className="hover:bg-slate-50">
                                            <td data-label="ID Pengguna" className="px-6 py-4 font-mono text-xs text-slate-500">{u.id_pengguna}</td>
                                            <td data-label="Username" className="px-6 py-4 font-semibold text-slate-900">
                                                {u.username}
                                                {u.id_pengguna === currentUserId && (
                                                    <span className="ml-2 px-2 py-0.5 text-[10px] rounded bg-slate-100 text-slate-600 font-semibold">Anda</span>
                                                )}
                                            </td>
                                            <td data-label="Peran" className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}>
                                                    <Shield className="w-3 h-3" /> {badge.label} · {['admin', 'pemilik'].includes(u.role) ? 'Semua cabang' : cabangList[u.id_cabang ?? ''] ?? 'Belum ditetapkan'}
                                                </span>
                                            </td>
                                            <td data-label="Aksi" className="px-6 py-4 text-right">
                                                {canManage && (isOwner || u.role !== 'pemilik') && (
                                                    <div className="flex justify-end gap-1.5">
                                                        <button aria-label={`Edit ${u.username}`} onClick={() => openEdit(u)} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        {u.id_pengguna !== currentUserId && (
                                                            <button aria-label={`Hapus ${u.username}`} onClick={() => handleDelete(u)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg">
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {editItem ? `Edit Pengguna (${editItem.username})` : 'Tambah Pengguna Baru'}
                                </h3>
                                <button onClick={() => {
                                    setIsAddOpen(false); setEditItem(null);
                                }} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                                    <input
                                        type="text"
                                        value={form.username}
                                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Peran / Role</label>
                                    <select
                                        value={form.role}
                                        onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                    >
                                        {isOwner && <option value="pemilik">Pemilik Toko</option>}
                                        <option value="admin">Admin</option>
                                        <option value="gudang">Staf Gudang</option>
                                        <option value="penjualan">Kasir Penjualan</option>
                                        <option value="service">Teknisi Servis</option>
                                    </select>
                                    {!['admin', 'pemilik'].includes(form.role) && <label className="mt-3 block text-sm">Cabang penugasan
                                        <select required className="mt-1 w-full rounded-lg border border-slate-200 p-2" value={form.id_cabang} onChange={e => setForm({...form, id_cabang:e.target.value})}>
                                            <option value="">Pilih cabang</option>
                                            {Object.entries(cabangList).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
                                        </select>
                                    </label>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        {editItem ? 'Password Baru (Kosongkan jika tidak diubah)' : 'Password (Min. 6 karakter)'}
                                    </label>
                                    <input
                                        type="password"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required={!editItem}
                                        minLength={6}
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button type="button" onClick={() => {
                                        setIsAddOpen(false); setEditItem(null);
                                    }} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium">Simpan</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

PenggunaIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Data Pengguna', href: '/pengguna' },
    ],
};
