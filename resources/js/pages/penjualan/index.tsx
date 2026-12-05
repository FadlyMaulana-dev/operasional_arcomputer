import { Head, usePage } from '@inertiajs/react';
import { dashboard } from '@/routes';
import { ShoppingCart, Search } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export default function PenjualanIndex() {
    const { penjualan } = usePage().props as any;

    return (
        <>
            <Head title="Penjualan" />
            <div className="flex flex-col gap-6 p-8 bg-slate-50 min-h-screen">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Data Penjualan</h1>
                        <p className="text-sm text-slate-500 mt-1">Riwayat seluruh transaksi penjualan.</p>
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
                        <ShoppingCart className="w-4 h-4" /> Tambah Penjualan
                    </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
                        <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari transaksi..."
                                className="pl-9 pr-4 py-2 w-[300px] border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
                        <span className="text-sm text-slate-500 font-medium">{penjualan.length} transaksi</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">ID Transaksi</th>
                                    <th className="px-6 py-4">Tanggal</th>
                                    <th className="px-6 py-4">Pelanggan</th>
                                    <th className="px-6 py-4 text-center">Metode</th>
                                    <th className="px-6 py-4 text-right">Total Bayar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {penjualan.map((p: any) => (
                                    <tr key={p.id_penjualan} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{p.id_penjualan}</td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {format(new Date(p.tanggal_penjualan), 'dd MMM yyyy', { locale: id })}
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900">
                                            {p.nama_pelanggan ?? <span className="text-slate-400 italic">-</span>}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                                                {p.metode_pembayaran}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-900">
                                            Rp {Number(p.total_bayar).toLocaleString('id-ID')}
                                        </td>
                                    </tr>
                                ))}
                                {penjualan.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                            Tidak ada data penjualan.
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

PenjualanIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: dashboard() },
        { title: 'Penjualan', href: '/penjualan' },
    ],
};
