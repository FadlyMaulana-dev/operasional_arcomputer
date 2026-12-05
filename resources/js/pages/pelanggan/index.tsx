import { Head, usePage } from '@inertiajs/react';
import { dashboard } from '@/routes';
import { Users, Search, UserPlus } from 'lucide-react';

export default function PelangganIndex() {
    const { pelanggan } = usePage().props as any;

    return (
        <>
            <Head title="Pelanggan" />
            <div className="flex flex-col gap-6 p-8 bg-slate-50 min-h-screen">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Data Pelanggan</h1>
                        <p className="text-sm text-slate-500 mt-1">Kelola daftar pelanggan AR Computer.</p>
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
                        <UserPlus className="w-4 h-4" /> Tambah Pelanggan
                    </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari pelanggan..."
                                className="pl-9 pr-4 py-2 w-[300px] border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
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
                                    <th className="px-6 py-4">No. HP</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Alamat</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pelanggan.map((p: any) => (
                                    <tr key={p.id_pelanggan} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{p.id_pelanggan}</td>
                                        <td className="px-6 py-4 font-semibold text-slate-900">{p.nama_pelanggan}</td>
                                        <td className="px-6 py-4 text-slate-600">{p.no_hp ?? '-'}</td>
                                        <td className="px-6 py-4 text-slate-600">{p.email ?? '-'}</td>
                                        <td className="px-6 py-4 text-slate-600 max-w-[200px] truncate" title={p.alamat}>
                                            {p.alamat ?? '-'}
                                        </td>
                                    </tr>
                                ))}
                                {pelanggan.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                            Tidak ada data pelanggan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}

PelangganIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: dashboard() },
        { title: 'Pelanggan', href: '/pelanggan' },
    ],
};
