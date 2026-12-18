import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Wrench, Search, Plus, Laptop, ArrowRight, CheckCircle2, Clock, X } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const statusColor: Record<string, string> = {
    Menunggu: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    Proses: 'bg-blue-50 text-blue-700 border-blue-200',
    Dikerjakan: 'bg-blue-50 text-blue-700 border-blue-200',
    'Selesai Dikerjakan': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Siap Diserahkan': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Diserahkan: 'bg-slate-100 text-slate-700 border-slate-200',
    'Estimasi Ditolak': 'bg-rose-50 text-rose-700 border-rose-200',
    'Gagal Diperbaiki': 'bg-red-50 text-red-800 border-red-200',
    Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Diambil: 'bg-slate-100 text-slate-700 border-slate-200',
};

interface ServisRow {
    id_servis: string;
    nomor_servis?: string;
    tanggal_servis: string;
    nama_pelanggan?: string;
    no_hp_pelanggan?: string;
    jenis_perangkat?: string;
    merek_perangkat?: string;
    tipe_perangkat?: string;
    nomor_seri?: string;
    nama_cabang?: string;
    keluhan: string;
    status_servis: string;
    estimasi_waktu?: string;
    biaya_jasa: number;
    id_tagihan_servis?: string;
    total_tagihan?: number;
    status_tagihan?: string;
    id_pembayaran_servis?: string;
    id_penyerahan?: string;
}

interface PelangganOption {
    id_pelanggan: string;
    nama_pelanggan: string;
    no_hp?: string;
}

interface PerangkatOption {
    id_perangkat: string;
    id_pelanggan: string;
    jenis_perangkat: string;
    merek?: string;
    tipe?: string;
    nomor_seri?: string;
}

interface CabangOption {
    id_toko: string;
    nama_toko: string;
}

interface Props {
    servis: ServisRow[];
    pelanggans: PelangganOption[];
    perangkats: PerangkatOption[];
    cabangList: CabangOption[];
    filters?: { search?: string; status?: string };
}

export default function ServisIndex({
    servis = [],
    pelanggans = [],
    perangkats = [],
    cabangList = [],
    filters = {},
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'semua');
    const [isAddOpen, setIsAddOpen] = useState(false);

    const [form, setForm] = useState({
        id_pelanggan: pelanggans[0]?.id_pelanggan || '',
        id_cabang: cabangList[0]?.id_toko || '',
        id_perangkat: '',
        mode_perangkat: 'baru' as 'pilih' | 'baru',
        perangkat_baru_jenis: 'Laptop',
        perangkat_baru_merek: '',
        perangkat_baru_tipe: '',
        perangkat_baru_seri: '',
        keluhan: '',
        biaya_jasa: 0,
    });

    const perangkatPelanggan = perangkats.filter((d) => d.id_pelanggan === form.id_pelanggan);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/servis', { search, status: statusFilter }, { preserveState: true });
    };

    const handleFilterStatus = (status: string) => {
        setStatusFilter(status);
        router.get('/servis', { search, status }, { preserveState: true });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            id_pelanggan: form.id_pelanggan,
            id_cabang: form.id_cabang,
            id_perangkat: form.mode_perangkat === 'pilih' ? form.id_perangkat : null,
            perangkat_baru_jenis: form.mode_perangkat === 'baru' ? form.perangkat_baru_jenis : null,
            perangkat_baru_merek: form.mode_perangkat === 'baru' ? form.perangkat_baru_merek : null,
            perangkat_baru_tipe: form.mode_perangkat === 'baru' ? form.perangkat_baru_tipe : null,
            perangkat_baru_seri: form.mode_perangkat === 'baru' ? form.perangkat_baru_seri : null,
            keluhan: form.keluhan,
            biaya_jasa: form.biaya_jasa,
        };
        router.post('/servis', payload, {
            onSuccess: () => setIsAddOpen(false),
        });
    };

    return (
        <>
            <Head title="Layanan & Antrean Servis" />
            <div className="operational-page">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Layanan & Antrean Servis</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Kelola pendaftaran unit, pemeriksaan, rekomendasi, estimasi berversi, sparepart, tagihan, pembayaran, dan penyerahan garansi.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/servis/riwayat"
                            className="flex items-center gap-2 px-4 py-2.5 bg-white text-slate-700 border border-slate-300 font-medium rounded-xl hover:bg-slate-100 transition-colors shadow-sm text-sm"
                        >
                            Riwayat Servis
                        </Link>
                        <button
                            onClick={() => setIsAddOpen(true)}
                            className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 text-white font-medium rounded-xl hover:bg-amber-700 transition-colors shadow-sm text-sm"
                        >
                            <Plus className="w-4 h-4" /> Daftar Servis Baru
                        </button>
                    </div>
                </div>

                {/* Filter Status */}
                <div className="flex flex-wrap items-center gap-2">
                    {['semua', 'Menunggu', 'Dikerjakan', 'Selesai Dikerjakan', 'Siap Diserahkan', 'Diserahkan', 'Estimasi Ditolak', 'Gagal Diperbaiki'].map((st) => (
                        <button
                            key={st}
                            onClick={() => handleFilterStatus(st)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                                statusFilter === st
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            {st === 'semua' ? 'Semua Status' : st}
                        </button>
                    ))}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <form onSubmit={handleSearch} className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nomor servis, pelanggan, perangkat..."
                                className="pl-9 pr-4 py-2 w-full sm:w-[320px] border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </form>
                        <span className="text-sm text-slate-500 font-medium">{servis.length} order servis</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">Nomor Servis</th>
                                    <th className="px-6 py-4">Pelanggan & Perangkat</th>
                                    <th className="px-6 py-4">Keluhan</th>
                                    <th className="px-6 py-4 text-center">Status Servis</th>
                                    <th className="px-6 py-4 text-center">Tagihan & Serah Terima</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {servis.map((s) => (
                                    <tr key={s.id_servis} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-mono text-xs font-bold text-slate-800">{s.nomor_servis || s.id_servis}</div>
                                            <div className="text-[11px] text-slate-400 mt-0.5">
                                                {format(new Date(s.tanggal_servis), 'dd MMM yyyy', { locale: id })} • {s.nama_cabang || '-'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-semibold text-slate-900">
                                                {s.nama_pelanggan ?? <span className="text-slate-400 italic">-</span>}
                                            </div>
                                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                                <Laptop className="w-3 h-3 text-indigo-500" />
                                                {s.jenis_perangkat ? `${s.jenis_perangkat} ${s.merek_perangkat || ''} ${s.tipe_perangkat || ''}` : 'Perangkat belum ditautkan'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 max-w-[240px] truncate" title={s.keluhan}>
                                            {s.keluhan}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${statusColor[s.status_servis] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                                {s.status_servis}
                                            </span>
                                    {s.estimasi_waktu && <div className="text-xs mt-1">{s.estimasi_waktu}</div>}
                                    {['Menunggu', 'Proses', 'Dikerjakan'].includes(s.status_servis) && (s.estimasi_waktu?.match(/ · (\d{4}-\d\d-\d\d)$/)?.[1] ?? '9999') < format(new Date(), 'yyyy-MM-dd') &&
                                        <strong className="text-xs text-red-700">Melewati target</strong>}
                                        </td>
                                        <td className="px-6 py-4 text-center text-xs">
                                            <div className="flex flex-col items-center gap-1">
                                                {s.id_tagihan_servis ? (
                                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                                                        s.status_tagihan === 'lunas' || s.status_tagihan === 'tidak_ada_tagihan'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-amber-50 text-amber-700'
                                                    }`}>
                                                        {s.status_tagihan === 'lunas' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                                        Rp {Number(s.total_tagihan || 0).toLocaleString('id-ID')} ({s.status_tagihan})
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">Belum ditagih (Jasa: Rp {Number(s.biaya_jasa || 0).toLocaleString('id-ID')})</span>
                                                )}
                                                {s.id_penyerahan && (
                                                    <span className="text-[11px] font-semibold text-indigo-600">Unit Sudah Diserahkan</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <Link
                                                href={`/servis/${s.id_servis}`}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition"
                                            >
                                                Kelola Servis <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {servis.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-slate-500">Tidak ada data servis.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Pendaftaran Servis Baru */}
                {isAddOpen && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                        <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-2">
                                    <Wrench className="w-5 h-5 text-amber-600" />
                                    <h3 className="font-bold text-slate-900 text-lg">Pendaftaran Servis Baru</h3>
                                </div>
                                <button onClick={() => setIsAddOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Pelanggan</label>
                                        <select
                                            value={form.id_pelanggan}
                                            onChange={(e) => {
                                                const plg = e.target.value;
                                                const devs = perangkats.filter((d) => d.id_pelanggan === plg);
                                                setForm({
                                                    ...form,
                                                    id_pelanggan: plg,
                                                    mode_perangkat: devs.length > 0 ? 'pilih' : 'baru',
                                                    id_perangkat: devs[0]?.id_perangkat || '',
                                                });
                                            }}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                            required
                                        >
                                            {pelanggans.map((p) => (
                                                <option key={p.id_pelanggan} value={p.id_pelanggan}>{p.nama_pelanggan}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cabang Penerima</label>
                                        <select
                                            value={form.id_cabang}
                                            onChange={(e) => setForm({ ...form, id_cabang: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                            required
                                        >
                                            {cabangList.map((c) => (
                                                <option key={c.id_toko} value={c.id_toko}>{c.nama_toko}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold text-slate-700">Perangkat Pelanggan</label>
                                        <div className="flex gap-2 text-xs">
                                            {perangkatPelanggan.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setForm({ ...form, mode_perangkat: 'pilih', id_perangkat: perangkatPelanggan[0].id_perangkat })}
                                                    className={`px-2 py-0.5 rounded font-semibold ${form.mode_perangkat === 'pilih' ? 'bg-indigo-600 text-white' : 'bg-white border text-slate-600'}`}
                                                >
                                                    Pilih Terdaftar ({perangkatPelanggan.length})
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setForm({ ...form, mode_perangkat: 'baru', id_perangkat: '' })}
                                                className={`px-2 py-0.5 rounded font-semibold ${form.mode_perangkat === 'baru' ? 'bg-indigo-600 text-white' : 'bg-white border text-slate-600'}`}
                                            >
                                                + Perangkat Baru
                                            </button>
                                        </div>
                                    </div>

                                    {form.mode_perangkat === 'pilih' && perangkatPelanggan.length > 0 ? (
                                        <select
                                            value={form.id_perangkat}
                                            onChange={(e) => setForm({ ...form, id_perangkat: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                            required
                                        >
                                            {perangkatPelanggan.map((d) => (
                                                <option key={d.id_perangkat} value={d.id_perangkat}>
                                                    {d.jenis_perangkat} {d.merek} {d.tipe} {d.nomor_seri ? `(${d.nomor_seri})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <select
                                                value={form.perangkat_baru_jenis}
                                                onChange={(e) => setForm({ ...form, perangkat_baru_jenis: e.target.value })}
                                                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                            >
                                                <option value="Laptop">Laptop</option>
                                                <option value="PC / Desktop">PC / Desktop</option>
                                                <option value="Printer">Printer</option>
                                                <option value="Monitor">Monitor</option>
                                                <option value="Lainnya">Lainnya</option>
                                            </select>
                                            <input
                                                type="text"
                                                value={form.perangkat_baru_merek}
                                                onChange={(e) => setForm({ ...form, perangkat_baru_merek: e.target.value })}
                                                placeholder="Merek (Asus/Lenovo)"
                                                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                            />
                                            <input
                                                type="text"
                                                value={form.perangkat_baru_tipe}
                                                onChange={(e) => setForm({ ...form, perangkat_baru_tipe: e.target.value })}
                                                placeholder="Tipe / Model"
                                                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                            />
                                            <input
                                                type="text"
                                                value={form.perangkat_baru_seri}
                                                onChange={(e) => setForm({ ...form, perangkat_baru_seri: e.target.value })}
                                                placeholder="No. Seri (Opsional)"
                                                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-mono"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Keluhan Pelanggan</label>
                                    <textarea
                                        value={form.keluhan}
                                        onChange={(e) => setForm({ ...form, keluhan: e.target.value })}
                                        rows={3}
                                        placeholder="Deskripsikan kerusakan / keluhan awal..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Awal Biaya Jasa (Rp, Opsional)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={form.biaya_jasa}
                                        onChange={(e) => setForm({ ...form, biaya_jasa: Number(e.target.value) })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 text-sm text-slate-600">Batal</button>
                                    <button type="submit" className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-medium">Daftarkan Servis</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

ServisIndex.layout = {
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Layanan Servis', href: '/servis' },
    ],
};
