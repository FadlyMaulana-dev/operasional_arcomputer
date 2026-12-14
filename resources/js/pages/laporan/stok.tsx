import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { FileSpreadsheet, Printer, Filter } from 'lucide-react';

export default function LaporanStok({ rows = [], koreksiList = [], summary = {}, cabangList = [], filters = {} }: any) {
    const [cabang, setCabang] = useState(filters.cabang || 'semua');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/laporan/stok', { cabang }, { preserveState: true });
    };

    return (
        <>
            <Head title="Laporan Stok & Aset" />
            <div className="operational-page">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl"><FileSpreadsheet className="w-6 h-6" /></div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Laporan Persediaan per Lokasi & Nilai Aset</h1>
                            <p className="text-sm text-slate-500">Valuasi aset persediaan per cabang/rak penyimpanan, peringatan batas minimum, dan riwayat koreksi opname.</p>
                        </div>
                    </div>
                    <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium print:hidden">
                        <Printer className="w-4 h-4" /> Cetak Laporan
                    </button>
                </div>

                <form onSubmit={applyFilter} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-end print:hidden">
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Filter Cabang</label>
                        <select value={cabang} onChange={(e) => setCabang(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                            <option value="semua">Semua Cabang</option>
                            {cabangList.map((c: any) => <option key={c.id_toko} value={c.id_toko}>{c.nama_toko}</option>)}
                        </select>
                    </div>
                    <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium">
                        <Filter className="w-4 h-4" /> Terapkan
                    </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">BARIS PERSEDIAAN</div><div className="text-xl font-bold">{summary.total_baris_lokasi || 0}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL UNIT FISIK</div><div className="text-xl font-bold">{summary.total_unit || 0} Unit</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">NILAI ASET (HPP)</div><div className="text-xl font-bold text-emerald-700">Rp {Number(summary.total_nilai_aset || 0).toLocaleString('id-ID')}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">STOK KRITIS PER CABANG</div><div className="text-xl font-bold text-rose-600">{summary.item_kritis || 0} Barang</div></div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                            <tr>
                                <th className="px-6 py-3">Barang</th>
                                <th className="px-6 py-3">Cabang & Lokasi Penyimpanan</th>
                                <th className="px-6 py-3 text-center">Stok Lokasi</th>
                                <th className="px-6 py-3 text-center">Total Cabang / Minimum</th>
                                <th className="px-6 py-3 text-right">Harga Beli</th>
                                <th className="px-6 py-3 text-right">Nilai Aset</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.map((r: any) => (
                                <tr key={r.id_persediaan} className="hover:bg-slate-50">
                                    <td className="px-6 py-3">
                                        <div className="font-semibold text-slate-900">{r.nama_barang}</div>
                                        <div className="text-xs text-slate-400">{r.id_barang} • {r.nama_kategori || '-'}</div>
                                    </td>
                                    <td className="px-6 py-3 text-xs">
                                        <div className="font-semibold text-slate-800">{r.nama_cabang}</div>
                                        <div className="text-slate-500">{r.nama_lokasi} ({r.kode_lokasi})</div>
                                    </td>
                                    <td className={`px-6 py-3 text-center font-bold ${Number(r.stok_cabang) <= Number(r.batas_minimum) ? 'text-rose-600' : 'text-slate-900'}`}>
                                        {r.jumlah_stok} {r.satuan}
                                    </td>
                                    <td className="px-6 py-3 text-center text-xs text-slate-500">{r.stok_cabang} / {r.batas_minimum}</td>
                                    <td className="px-6 py-3 text-right text-xs">Rp {Number(r.harga_beli || 0).toLocaleString('id-ID')}</td>
                                    <td className="px-6 py-3 text-right font-bold">Rp {Number(r.nilai_aset || 0).toLocaleString('id-ID')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {koreksiList.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm">Riwayat Pengajuan Koreksi Persediaan (Opname)</div>
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-3">ID Koreksi / Opname</th>
                                    <th className="px-6 py-3">Barang & Lokasi</th>
                                    <th className="px-6 py-3 text-center">Koreksi</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Alasan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {koreksiList.map((k: any) => (
                                    <tr key={k.id_koreksi}>
                                        <td className="px-6 py-3 font-mono text-xs">{k.id_koreksi} / {k.id_opname}</td>
                                        <td className="px-6 py-3 text-xs">{k.nama_barang} ({k.lokasi})</td>
                                        <td className="px-6 py-3 text-center font-bold">{k.jumlah_koreksi > 0 ? `+${k.jumlah_koreksi}` : k.jumlah_koreksi}</td>
                                        <td className="px-6 py-3 text-xs font-semibold">{k.status}</td>
                                        <td className="px-6 py-3 text-xs text-slate-600">{k.alasan}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

LaporanStok.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Laporan Stok & Aset', href: '/laporan/stok' },
    ],
};
