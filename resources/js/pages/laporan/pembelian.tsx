import { Head, router } from '@inertiajs/react';
import { FileSpreadsheet, Printer, Filter } from 'lucide-react';
import { useState } from 'react';

export default function LaporanPembelian({ cabangList = [], rows = [], penerimaans = [], summary = {}, filters = {} }: any) {
    const [mulai, setMulai] = useState(filters.tanggal_mulai || '');
    const [selesai, setSelesai] = useState(filters.tanggal_selesai || '');
    const [cabang, setCabang] = useState(filters.cabang || 'semua');
    const [status, setStatus] = useState(filters.status || 'semua');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/laporan/pembelian', { tanggal_mulai: mulai, tanggal_selesai: selesai, status, cabang }, { preserveState: true });
    };

    return (
        <>
            <Head title="Laporan Pembelian & Penerimaan" />
            <div className="operational-page">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl"><FileSpreadsheet className="w-6 h-6" /></div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Laporan Pembelian & Penerimaan Barang</h1>
                            <p className="text-sm text-slate-500">Rekap PO supplier, status persetujuan pemilik, serta unit layak vs ditolak saat penerimaan.</p>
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
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Status PO</label>
                        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                            <option value="semua">Semua Status</option>
                            <option value="menunggu_persetujuan">Menunggu Persetujuan</option>
                            <option value="disetujui">Disetujui</option>
                            <option value="diterima_sebagian">Diterima Sebagian</option>
                            <option value="diterima">Diterima</option>
                            <option value="ditolak">Ditolak</option>
                        </select>
                    </div>
                    <label className="text-xs font-semibold text-slate-600">Cabang penerima
                        <select className="mt-1 block rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={cabang} onChange={e => setCabang(e.target.value)}>
                            <option value="semua">Semua cabang</option>
                            {cabangList.map((t: {id_toko:string; nama_toko:string}) => <option key={t.id_toko} value={t.id_toko}>{t.nama_toko}</option>)}
                        </select>
                    </label>
                    <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium">
                        <Filter className="w-4 h-4" /> Terapkan
                    </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL PO</div><div className="text-xl font-bold">{summary.total_po || 0}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL NILAI PO</div><div className="text-xl font-bold text-indigo-700">Rp {Number(summary.total_nilai_po || 0).toLocaleString('id-ID')}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">UNIT DITERIMA LAYAK</div><div className="text-xl font-bold text-emerald-600">{summary.total_unit_layak || 0} Unit</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">UNIT DITOLAK/RUSAK</div><div className="text-xl font-bold text-rose-600">{summary.total_unit_ditolak || 0} Unit</div></div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm">Daftar Pesanan Pembelian (PO)</div>
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-3">Nomor PO</th>
                                    <th className="px-6 py-3">Tanggal</th>
                                    <th className="px-6 py-3">Supplier</th>
                                    <th className="px-6 py-3">Cabang Penerima</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((r: any) => (
                                    <tr key={r.id_pembelian}>
                                        <td className="px-6 py-3 font-mono text-xs font-bold">{r.nomor_pesanan || r.id_pembelian}</td>
                                        <td className="px-6 py-3 text-xs">{r.tanggal_pembelian}</td>
                                        <td className="px-6 py-3">{r.nama_supplier || '-'}</td>
                                        <td className="px-6 py-3 text-xs">{r.nama_cabang_penerima || '-'}</td>
                                        <td className="px-6 py-3 text-xs font-semibold">{r.status}</td>
                                        <td className="px-6 py-3 text-right font-bold">Rp {Number(r.total_pembelian || 0).toLocaleString('id-ID')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {penerimaans.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 font-bold text-sm">Riwayat Penerimaan Fisik</div>
                        <div className="overflow-x-auto print:overflow-visible">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-6 py-3">ID Penerimaan</th>
                                        <th className="px-6 py-3">PO / Barang</th>
                                        <th className="px-6 py-3 text-center">Datang</th>
                                        <th className="px-6 py-3 text-center">Layak</th>
                                        <th className="px-6 py-3 text-center">Ditolak</th>
                                        <th className="px-6 py-3">Lokasi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {penerimaans.map((p: any) => (
                                        <tr key={p.id_penerimaan}>
                                            <td className="px-6 py-3 font-mono text-xs">{p.id_penerimaan}</td>
                                            <td className="px-6 py-3 text-xs">{p.id_pembelian} — {p.nama_barang}</td>
                                            <td className="px-6 py-3 text-center">{p.jumlah_diterima}</td>
                                            <td className="px-6 py-3 text-center text-emerald-700 font-bold">{p.jumlah_layak}</td>
                                            <td className="px-6 py-3 text-center text-rose-600">{p.jumlah_ditolak}</td>
                                            <td className="px-6 py-3 text-xs">{p.lokasi_penerimaan}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

LaporanPembelian.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Laporan Pembelian', href: '/laporan/pembelian' },
    ],
};
