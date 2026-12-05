import { Head, usePage } from '@inertiajs/react';
import { dashboard } from '@/routes';
import { Wrench, Search } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const statusColor: Record<string, string> = {
    'Menunggu': 'bg-yellow-50 text-yellow-700 border-yellow-100',
    'Proses': 'bg-blue-50 text-blue-700 border-blue-100',
    'Selesai': 'bg-emerald-50 text-emerald-700 border-emerald-100',
    'Diambil': 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function ServisIndex() {
    const { servis } = usePage().props as any;

    return (
        <>
            <Head title="Servis" />
            <div className="flex flex-col gap-6 p-8 bg-slate-50 min-h-screen">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Data Servis</h1>
                        <p className="text-sm text-slate-500 mt-1">Antrian dan riwayat perbaikan perangkat.</p>
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white font-medium rounded-lg hover:bg-amber-700 transition-colors shadow-sm">
                        <Wrench className="w-4 h-4" /> Tambah Servis
                    </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari servis..."
                                className="pl-9 pr-4 py-2 w-[300px] border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
                        <span className="text-sm text-slate-500 font-medium">{servis.length} item</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID Servis</th>
                                    <th className="px-6 py-4">Tanggal</th>
                                    <th className="px-6 py-4">Pelanggan</th>
                                    <th className="px-6 py-4">Keluhan</th>
                                    <th className="px-6 py-4 text-center">Status</th>
                                    <th className="px-6 py-4 text-right">Biaya Jasa</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {servis.map((s: any) => (
                                    <tr key={s.id_servis} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{s.id_servis}</td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {format(new Date(s.tanggal_servis), 'dd MMM yyyy', { locale: id })}
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900">
                                            {s.nama_pelanggan ?? <span className="text-slate-400 italic">-</span>}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 max-w-[200px] truncate" title={s.keluhan}>
                                            {s.keluhan}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${statusColor[s.status_servis] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                                {s.status_servis}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-900">
                                            Rp {Number(s.biaya_jasa).toLocaleString('id-ID')}
                                        </td>
                                    </tr>
                                ))}
                                {servis.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                                            Tidak ada data servis.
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

ServisIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: dashboard() },
        { title: 'Servis', href: '/servis' },
    ],
};
