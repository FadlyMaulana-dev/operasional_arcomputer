import { Head, router } from '@inertiajs/react';
import { FileSpreadsheet, Printer, Filter } from 'lucide-react';
import { useState } from 'react';

export default function LaporanPenjualan({ rows = [], summary = {}, perMetode = [], cabangList = [], filters = {} }: any) {
    const [mulai, setMulai] = useState(filters.tanggal_mulai || '');
    const [selesai, setSelesai] = useState(filters.tanggal_selesai || '');
    const [cabang, setCabang] = useState(filters.cabang || 'semua');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/laporan/penjualan', { tanggal_mulai: mulai, tanggal_selesai: selesai, cabang }, { preserveState: true });
    };

    return (
        <>
            <Head title="Laporan Penjualan" />
            <div className="operational-page">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl"><FileSpreadsheet className="w-6 h-6" /></div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Laporan Penjualan & Diskon</h1>
                            <p className="text-sm text-slate-500">Rekap transaksi penjualan per cabang, metode pembayaran, dan potongan diskon.</p>
                        </div>
                    </div>
                    <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium print:hidden">
                        <Printer className="w-4 h-4" /> Cetak Laporan
                    </button>
                </div>

                <form onSubmit={applyFilter} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-end print:hidden">
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Mulai</label>
                        <input type="date" value={mulai} onChange={(e) => setMulai(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Selesai</label>
                        <input type="date" value={selesai} onChange={(e) => setSelesai(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Cabang</label>
                        <select value={cabang} onChange={(e) => setCabang(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                            <option value="semua">Semua Cabang</option>
                            {cabangList.map((c: any) => <option key={c.id_toko} value={c.id_toko}>{c.nama_toko}</option>)}
                        </select>
                    </div>
                    <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium">
                        <Filter className="w-4 h-4" /> Terapkan
                    </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL TRANSAKSI</div><div className="text-xl font-bold">{summary.total_transaksi || 0}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">BRUTO SEBELUM DISKON</div><div className="text-xl font-bold">Rp {Number(summary.total_sebelum_diskon || 0).toLocaleString('id-ID')}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL DISKON</div><div className="text-xl font-bold text-emerald-600">Rp {Number(summary.total_diskon || 0).toLocaleString('id-ID')}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">OMSET BERSIH</div><div className="text-xl font-bold text-blue-700">Rp {Number(summary.total_omset || 0).toLocaleString('id-ID')}</div></div>
                </div>

                {perMetode.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                        {perMetode.map((m: any) => (
                            <div key={m.metode} className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-xs">
                                <span className="font-bold text-slate-800">{m.metode}:</span> {m.jumlah}x (Rp {Number(m.total).toLocaleString('id-ID')})
                            </div>
                        ))}
                    </div>
                )}

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-3">Nomor Transaksi</th>
                                    <th className="px-6 py-3">Tanggal</th>
                                    <th className="px-6 py-3">Cabang / Kasir</th>
                                    <th className="px-6 py-3">Pelanggan</th>
                                    <th className="px-6 py-3">Metode</th>
                                    <th className="px-6 py-3 text-right">Diskon</th>
                                    <th className="px-6 py-3 text-right">Total Bayar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((r: any) => (
                                    <tr key={r.id_penjualan} className="hover:bg-slate-50">
                                        <td className="px-6 py-3 font-mono text-xs font-bold">{r.nomor_transaksi || r.id_penjualan}</td>
                                        <td className="px-6 py-3 text-xs">{r.tanggal_penjualan}</td>
                                        <td className="px-6 py-3 text-xs">{r.nama_cabang || '-'} ({r.nama_kasir || '-'})</td>
                                        <td className="px-6 py-3">{r.nama_pelanggan || 'Pembeli Umum'}</td>
                                        <td className="px-6 py-3 text-xs">{r.metode_pembayaran}</td>
                                        <td className="px-6 py-3 text-right text-emerald-600 text-xs">-Rp {Number(r.nominal_diskon || 0).toLocaleString('id-ID')}</td>
                                        <td className="px-6 py-3 text-right font-bold">Rp {Number(r.total_bayar).toLocaleString('id-ID')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}

LaporanPenjualan.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Laporan Penjualan', href: '/laporan/penjualan' },
    ],
};
