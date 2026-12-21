import { Head, Link, router } from '@inertiajs/react';
import { History, Search, Wrench, Eye, FileText, CheckCircle2, XCircle, AlertTriangle, Clock } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Props {
    riwayat: any[];
    userRole: string;
    filters: {
        search?: string;
        status?: string;
    };
}

const statusOptions = [
    { key: 'semua', label: 'Semua Status' },
    { key: 'arsip_selesai', label: 'Arsip Final (Diserahkan/Ditolak/Gagal)' },
    { key: 'Diserahkan', label: 'Diserahkan' },
    { key: 'Siap Diserahkan', label: 'Siap Diserahkan' },
    { key: 'Selesai Dikerjakan', label: 'Selesai Dikerjakan' },
    { key: 'Estimasi Ditolak', label: 'Estimasi Ditolak' },
    { key: 'Gagal Diperbaiki', label: 'Gagal Diperbaiki' },
    { key: 'Dikerjakan', label: 'Dikerjakan' },
    { key: 'Menunggu', label: 'Menunggu' },
];

export default function ServisRiwayat({ riwayat, filters }: Props) {
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || 'semua');

    const applyFilter = (nextStatus: string, nextSearch = search) => {
        setStatus(nextStatus);
        router.get('/servis/riwayat', {
            search: nextSearch || undefined,
            status: nextStatus !== 'semua' ? nextStatus : undefined,
        }, { preserveState: true, replace: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilter(status, search);
    };

    const renderStatusBadge = (st: string) => {
        switch (st) {
            case 'Diserahkan':
            case 'Diambil':
            case 'Sudah Diambil':
                return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"><CheckCircle2 className="h-3 w-3" /> {st}</span>;
            case 'Siap Diserahkan':
                return <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800"><CheckCircle2 className="h-3 w-3" /> Siap Diserahkan</span>;
            case 'Selesai Dikerjakan':
            case 'Selesai':
                return <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800"><CheckCircle2 className="h-3 w-3" /> {st}</span>;
            case 'Estimasi Ditolak':
                return <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800"><XCircle className="h-3 w-3" /> Estimasi Ditolak</span>;
            case 'Gagal Diperbaiki':
                return <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800"><AlertTriangle className="h-3 w-3" /> Gagal Diperbaiki</span>;
            case 'Dikerjakan':
            case 'Dalam Proses':
            case 'Proses':
                return <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800"><Wrench className="h-3 w-3" /> {st}</span>;
            default:
                return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"><Clock className="h-3 w-3" /> {st || 'Menunggu'}</span>;
        }
    };

    const fmtRp = (val: number | string | null | undefined) => {
        const num = Number(val || 0);

        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
    };

    return (
        <>
            <Head title="Riwayat Servis - AR Computer" />

            <div className="operational-page">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-slate-900">
                            <History className="h-6 w-6 text-indigo-600" />
                            Riwayat & Arsip Servis (FR-SRV-08)
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Cari riwayat servis lama berdasarkan nomor servis, nama pelanggan, atau identitas perangkat — termasuk unit diserahkan, estimasi ditolak, dan gagal diperbaiki.
                        </p>
                    </div>
                    <Link href="/servis">
                        <Button variant="outline" className="bg-white border-slate-300 text-slate-800 hover:bg-slate-100">
                            <Wrench className="h-4 w-4 mr-2" /> Kembali ke Antrean Servis
                        </Button>
                    </Link>
                </div>

                {/* Filter & Pencarian */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
                    <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nomor servis (SRV-...), nama pelanggan, merek, tipe, jenis perangkat, atau no. seri..."
                                className="pl-9 bg-white text-black border-slate-300"
                            />
                        </div>
                        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            <Search className="h-4 w-4 mr-1.5" /> Cari Riwayat
                        </Button>
                    </form>

                    <div className="flex flex-wrap gap-2">
                        {statusOptions.map((opt) => (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => applyFilter(opt.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                                    status === opt.key
                                        ? 'bg-indigo-600 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tabel Riwayat */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                                <tr>
                                    <th className="px-4 py-3">No. Servis & Tanggal</th>
                                    <th className="px-4 py-3">Pelanggan</th>
                                    <th className="px-4 py-3">Perangkat & No. Seri</th>
                                    <th className="px-4 py-3">Cabang / Teknisi</th>
                                    <th className="px-4 py-3">Status Servis</th>
                                    <th className="px-4 py-3">Tagihan / Penyerahan</th>
                                    <th className="px-4 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {riwayat.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                                            Tidak ada riwayat servis yang cocok dengan pencarian Anda.
                                        </td>
                                    </tr>
                                ) : (
                                    riwayat.map((item) => (
                                        <tr key={item.id_servis} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 align-top">
                                                <div className="font-mono font-semibold text-indigo-700">{item.nomor_servis}</div>
                                                <div className="text-xs text-slate-500">{item.tanggal_servis ? new Date(item.tanggal_servis).toLocaleDateString('id-ID') : '-'}</div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="font-medium text-slate-900">{item.nama_pelanggan || '-'}</div>
                                                <div className="text-xs text-slate-500">{item.no_hp_pelanggan || '-'}</div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="font-medium text-slate-800">
                                                    {item.jenis_perangkat} {item.merek_perangkat} {item.tipe_perangkat}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    SN: <span className="font-mono">{item.nomor_seri || '-'}</span>
                                                </div>
                                                <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">{item.keluhan}</div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="text-slate-800">{item.nama_cabang || '-'}</div>
                                                <div className="text-xs text-slate-500">Teknisi: {item.nama_teknisi_penerima || '-'}</div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                {renderStatusBadge(item.status_servis)}
                                            </td>
                                            <td className="px-4 py-3 align-top text-xs space-y-1">
                                                {item.total_tagihan ? (
                                                    <div>
                                                        <span className="font-semibold text-slate-900">{fmtRp(item.total_tagihan)}</span>{' '}
                                                        <span className={`px-1.5 py-0.5 rounded font-semibold ${item.status_tagihan === 'lunas' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                                            {item.status_tagihan === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400">Belum ada tagihan</span>
                                                )}
                                                {item.waktu_penyerahan && (
                                                    <div className="text-slate-600">
                                                        Diserahkan ke <span className="font-medium">{item.nama_penerima}</span> ({new Date(item.waktu_penyerahan).toLocaleDateString('id-ID')})
                                                        {item.tanggal_akhir_garansi && (
                                                            <div className="text-emerald-700 font-medium">Garansi s.d. {new Date(item.tanggal_akhir_garansi).toLocaleDateString('id-ID')}</div>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 align-top text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    <Link href={`/servis/${item.id_servis}`}>
                                                        <Button size="sm" variant="outline" className="h-8 text-xs border-slate-300 text-slate-800 hover:bg-slate-100">
                                                            <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                                                        </Button>
                                                    </Link>
                                                    <Link href={`/servis/${item.id_servis}/nota`}>
                                                        <Button size="sm" variant="outline" className="h-8 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                                                            <FileText className="h-3.5 w-3.5 mr-1" /> Nota
                                                        </Button>
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}

ServisRiwayat.layout = {
    breadcrumbs: [
        { title: 'Antrean & Servis', href: '/servis' },
        { title: 'Riwayat Servis', href: '/servis/riwayat' },
    ],
};
