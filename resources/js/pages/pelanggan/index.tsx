import { Head, Link, router } from '@inertiajs/react';
import { Users, Search, UserPlus, Laptop, Trash2, Edit3, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PhoneInput } from '@/components/phone-input';

interface PerangkatItem {
    id_perangkat: string;
    id_pelanggan: string;
    jenis_perangkat: string;
    merek?: string;
    tipe?: string;
    nomor_seri?: string;
}

interface PelangganItem {
    id_pelanggan: string;
    nama_pelanggan: string;
    no_hp?: string;
    email?: string;
    alamat?: string;
    total_perangkat: number;
    total_servis: number;
    total_transaksi: number;
    perangkats: PerangkatItem[];
}

interface Props {
    pelanggan: PelangganItem[];
    filters?: { search?: string };
}

export default function PelangganIndex({ pelanggan = [], filters = {} }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editItem, setEditItem] = useState<PelangganItem | null>(null);
    const [selectedPelangganForDevice, setSelectedPelangganForDevice] = useState<PelangganItem | null>(null);

    const [form, setForm] = useState({
        nama_pelanggan: '',
        no_hp: '',
        email: '',
        alamat: '',
    });

    const [deviceForm, setDeviceForm] = useState({
        jenis_perangkat: 'Laptop',
        merek: '',
        tipe: '',
        nomor_seri: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/pelanggan', { search }, { preserveState: true });
    };

    const [errors, setErrors] = useState<Record<string, string>>({});
    const showErrors = (messages: Record<string, string>) => {
        setErrors(messages);
        toast.error(Object.values(messages).join(' '));
    };
    const openAdd = () => {
        setErrors({});
        setForm({ nama_pelanggan: '', no_hp: '', email: '', alamat: '' });
        setIsAddOpen(true);
    };

    const openEdit = (p: PelangganItem) => {
        setErrors({});
        setForm({
            nama_pelanggan: p.nama_pelanggan,
            no_hp: p.no_hp || '',
            email: p.email || '',
            alamat: p.alamat || '',
        });
        setEditItem(p);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        if (editItem) {
            router.put(`/pelanggan/${editItem.id_pelanggan}`, form, {
                onError: showErrors,
                onSuccess: () => setEditItem(null),
            });
        } else {
            router.post('/pelanggan', form, {
                onError: showErrors,
                onSuccess: () => {
                    setSearch(''); setIsAddOpen(false);
                },
            });
        }
    };

    const handleDelete = (p: PelangganItem) => {
        if (confirm(`Hapus pelanggan "${p.nama_pelanggan}"?`)) {
            router.delete(`/pelanggan/${p.id_pelanggan}`);
        }
    };

    const handleAddDevice = (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedPelangganForDevice) {
            return;
        }

        router.post(`/pelanggan/${selectedPelangganForDevice.id_pelanggan}/perangkat`, deviceForm, {
            onSuccess: () => {
                setDeviceForm({ jenis_perangkat: 'Laptop', merek: '', tipe: '', nomor_seri: '' });
                setSelectedPelangganForDevice(null);
            },
        });
    };

    const handleDeleteDevice = (idPerangkat: string) => {
        if (confirm('Hapus perangkat ini?')) {
            router.delete(`/perangkat/${idPerangkat}`);
        }
    };

    return (
        <>
            <Head title="Pelanggan & Perangkat" />
            <div className="operational-page">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Data Pelanggan & Perangkat</h1>
                        <p className="text-sm text-slate-500 mt-1">Untuk pembelian tanpa data pribadi, pilih Pembeli Umum di kasir. Pendaftaran pelanggan bersifat opsional untuk penjualan.</p>
                    </div>
                    <button
                        onClick={openAdd}
                        className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm text-sm"
                    >
                        <UserPlus className="w-4 h-4" /> Tambah Pelanggan
                    </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <form onSubmit={handleSearch} className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari pelanggan, HP, email..."
                                className="pl-9 pr-4 py-2 w-full sm:w-[300px] border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </form>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <Users className="w-4 h-4" />
                            <span className="font-medium">{pelanggan.length} pelanggan</span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID</th>
                                    <th className="px-6 py-4">Nama Pelanggan</th>
                                    <th className="px-6 py-4">Kontak</th>
                                    <th className="px-6 py-4">Perangkat Terdaftar</th>
                                    <th className="px-6 py-4 text-center">Riwayat</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pelanggan.map((p) => (
                                    <tr key={p.id_pelanggan} className="hover:bg-slate-50 transition-colors align-top">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{p.id_pelanggan}</td>
                                        <td className="px-6 py-4">
                                            <Link href={`/pelanggan/${encodeURIComponent(p.id_pelanggan)}`} className="font-semibold text-blue-700 hover:underline">{p.nama_pelanggan}</Link>
                                            <div className="text-xs text-slate-500 mt-0.5 max-w-[240px] truncate">{p.alamat ?? '-'}</div>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-600">
                                            <div>{p.no_hp ?? '-'}</div>
                                            <div className="text-slate-400">{p.email ?? ''}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1.5">
                                                {(p.perangkats || []).map((d) => (
                                                    <span key={d.id_perangkat} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs border border-slate-200">
                                                        <Laptop className="w-3 h-3 text-indigo-600" />
                                                        <span>{d.jenis_perangkat} {d.merek} {d.tipe}</span>
                                                        {d.nomor_seri && <span className="font-mono text-[10px] text-slate-400">({d.nomor_seri})</span>}
                                                        <button
                                                            onClick={() => handleDeleteDevice(d.id_perangkat)}
                                                            className="text-slate-400 hover:text-rose-600"
                                                            title="Hapus Perangkat"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                                <button
                                                    onClick={() => setSelectedPelangganForDevice(p)}
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold border border-indigo-200 transition"
                                                >
                                                    <Plus className="w-3 h-3" /> Perangkat
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center text-xs text-slate-600">
                                            <div>{p.total_transaksi} Belanja</div>
                                            <div className="text-amber-700 font-medium">{p.total_servis} Servis</div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Link href={`/pelanggan/${encodeURIComponent(p.id_pelanggan)}`} className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">Detail</Link>
                                                <button onClick={() => openEdit(p)} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => handleDelete(p)} className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {pelanggan.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-slate-500">Tidak ada data pelanggan.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Tambah / Edit Pelanggan */}
                {(isAddOpen || editItem) && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-lg">
                                    {editItem ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}
                                </h3>
                                <button onClick={() => {
                                    setIsAddOpen(false); setEditItem(null);
                                }} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form noValidate onSubmit={handleSave} className="p-6 space-y-4">
                                <p className="text-xs text-slate-600">Hanya nama yang wajib diisi. Nomor HP, email dan alamat opsional.</p>
                                {errors.nama_pelanggan && <p role="alert" className="text-sm text-red-700">{errors.nama_pelanggan}</p>}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pelanggan</label>
                                    <input
                                        type="text"
                                        value={form.nama_pelanggan}
                                        onChange={(e) => {
                                            setErrors({...errors, nama_pelanggan: ''}); setForm({ ...form, nama_pelanggan: e.target.value });
                                        }}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">No. HP</label>
                                        <PhoneInput
                                            value={form.no_hp}
                                            placeholder="081234567899"
                                            onValue={(value) => {
                                                setErrors({...errors, no_hp: ''});
                                                setForm({ ...form, no_hp: value });
                                            }}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        />
                                        {errors.no_hp && <div role="alert" className="mt-1 text-xs text-red-700">
                                            {errors.no_hp}
                                            <button type="button" className="block text-blue-700 underline" onClick={() => {
                                                setErrors({...errors, no_hp: ''});
                                                setForm({...form, no_hp: ''});
                                            }}>Kosongkan nomor</button>
                                        </div>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={form.email}
                                            onChange={(e) => {
                                                setErrors({...errors, email: ''}); setForm({ ...form, email: e.target.value });
                                            }}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        />
                                        {errors.email && <p role="alert" className="mt-1 text-xs text-red-700">{errors.email}</p>}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
                                    <textarea
                                        value={form.alamat}
                                        onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                        rows={2}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button type="button" onClick={() => {
                                        setIsAddOpen(false); setEditItem(null);
                                    }} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700">Simpan</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Modal Tambah Perangkat Pelanggan */}
                {selectedPelangganForDevice && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 text-base">
                                    Tambah Perangkat — {selectedPelangganForDevice.nama_pelanggan}
                                </h3>
                                <button onClick={() => setSelectedPelangganForDevice(null)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleAddDevice} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Perangkat</label>
                                    <select
                                        value={deviceForm.jenis_perangkat}
                                        onChange={(e) => setDeviceForm({ ...deviceForm, jenis_perangkat: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                    >
                                        <option value="Laptop">Laptop</option>
                                        <option value="PC / Desktop">PC / Desktop</option>
                                        <option value="Printer">Printer</option>
                                        <option value="Monitor">Monitor</option>
                                        <option value="Perangkat Jaringan">Perangkat Jaringan</option>
                                        <option value="Lainnya">Lainnya</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Merek</label>
                                        <input
                                            type="text"
                                            value={deviceForm.merek}
                                            onChange={(e) => setDeviceForm({ ...deviceForm, merek: e.target.value })}
                                            placeholder="Asus / Lenovo / Epson"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe / Model</label>
                                        <input
                                            type="text"
                                            value={deviceForm.tipe}
                                            onChange={(e) => setDeviceForm({ ...deviceForm, tipe: e.target.value })}
                                            placeholder="ROG Strix / L3110"
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Seri (Opsional)</label>
                                    <input
                                        type="text"
                                        value={deviceForm.nomor_seri}
                                        onChange={(e) => setDeviceForm({ ...deviceForm, nomor_seri: e.target.value })}
                                        placeholder="SN-XXXXXX"
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button type="button" onClick={() => setSelectedPelangganForDevice(null)} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700">Daftarkan Perangkat</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

PelangganIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Pelanggan & Perangkat', href: '/pelanggan' },
    ],
};
