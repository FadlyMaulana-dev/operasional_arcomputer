import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { FileSpreadsheet, Printer, Filter } from 'lucide-react';

export default function LaporanServis({ analisis = [], rows = [], summary = {}, cabangList = [], filters = {} }: any) {
    const [mulai, setMulai] = useState(filters.tanggal_mulai || '');
    const [selesai, setSelesai] = useState(filters.tanggal_selesai || '');
    const [cabang, setCabang] = useState(filters.cabang || 'semua');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/laporan/servis', { tanggal_mulai: mulai, tanggal_selesai: selesai, cabang }, { preserveState: true });
    };

    return (
        <>
            <Head title="Laporan Servis" />
            <div className="operational-page">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl"><FileSpreadsheet className="w-6 h-6" /></div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Laporan Layanan Servis & Garansi</h1>
                            <p className="text-sm text-slate-500">Rekap order servis, perangkat pelanggan, tagihan jasa/sparepart, pelunasan, dan penyerahan unit.</p>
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
                    <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-medium">
                        <Filter className="w-4 h-4" /> Terapkan
                    </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL ORDER SERVIS</div><div className="text-xl font-bold">{summary.total_servis || 0}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">SELESAI / DIAMBIL</div><div className="text-xl font-bold text-emerald-600">{summary.servis_selesai_atau_diambil || 0}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TOTAL TAGIHAN SERVIS</div><div className="text-xl font-bold text-amber-700">Rp {Number(summary.total_tagihan || 0).toLocaleString('id-ID')}</div></div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200"><div className="text-xs text-slate-500">TERBAYAR LUNAS</div><div className="text-xl font-bold text-blue-700">Rp {Number(summary.total_terbayar || 0).toLocaleString('id-ID')}</div></div>
                </div>

                <section className="rounded-2xl bg-white p-5 border border-slate-200">
                    <h2 className="font-semibold">Servis lulus berdasarkan tanggal QC terakhir</h2>
                    <p className="text-xs text-slate-600">Satu servis dihitung sekali per jenis tindakan. Tabel order di bawah menggunakan tanggal pendaftaran.</p>
                    {!analisis.length ? <p>Data belum tersedia untuk periode ini.</p> : <div className="overflow-x-auto print:overflow-visible">
                        <table className="mt-3 w-full text-left text-sm">
                            <thead><tr><th>Jenis tindakan</th><th>Jumlah servis</th><th>Perbandingan</th></tr></thead>
                            <tbody>{analisis.map((a: {jenis: string; jumlah: number}) => <tr key={a.jenis}><td className="capitalize">{a.jenis}</td><td>{a.jumlah}</td><td className="w-1/3"><progress className="w-full" value={a.jumlah} max={analisis[0].jumlah} /></td></tr>)}</tbody>
                        </table>
                    </div>}
                </section>
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-3">Nomor Servis</th>
                                    <th className="px-6 py-3">Pelanggan & Perangkat</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Tagihan & Pembayaran</th>
                                    <th className="px-6 py-3">Penyerahan & Garansi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((r: any) => (
                                    <tr key={r.id_servis} className="hover:bg-slate-50">
                                        <td className="px-6 py-3">
                                            <div className="font-mono text-xs font-bold">{r.nomor_servis || r.id_servis}</div>
                                            <div className="text-xs text-slate-400">{r.tanggal_servis} • {r.nama_cabang || '-'}</div>
                                        </td>
                                        <td className="px-6 py-3 text-xs">
                                            <div className="font-semibold text-slate-900">{r.nama_pelanggan || '-'}</div>
                                            <div className="text-slate-500">{r.jenis_perangkat ? `${r.jenis_perangkat} ${r.merek_perangkat || ''} ${r.tipe_perangkat || ''}` : '-'}</div>
                                        </td>
                                        <td className="px-6 py-3 text-xs font-semibold">{r.status_servis}</td>
                                        <td className="px-6 py-3 text-xs">
                                            <div>Rp {Number(r.total_tagihan ?? r.biaya_jasa ?? 0).toLocaleString('id-ID')}</div>
                                            <div className="text-slate-400">{r.status_tagihan || 'belum_ditagih'} {r.nomor_bukti ? `(${r.nomor_bukti})` : ''}</div>
                                        </td>
                                        <td className="px-6 py-3 text-xs">
                                            {r.nama_penerima ? `${r.nama_penerima} (Garansi s/d ${r.tanggal_akhir_garansi || '-'})` : '-'}
                                        </td>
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

LaporanServis.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Laporan Servis', href: '/laporan/servis' },
    ],
};
