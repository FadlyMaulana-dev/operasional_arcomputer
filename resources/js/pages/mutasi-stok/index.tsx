import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { 
    ArrowRightLeft, Search, LogIn, LogOut, RefreshCw, 
    SlidersHorizontal, Filter, Plus, X, Calendar, MapPin, Package,
    ShieldCheck, User, Hash, FileText, CheckCircle2, AlertTriangle, ArrowRight
} from 'lucide-react';

interface MutasiItem {
    id_mutasi: string;
    rujukan_transaksi?: string;
    tanggal_mutasi: string;
    created_at?: string;
    id_barang: string;
    nama_barang: string;
    merek?: string;
    satuan?: string;
    jenis_mutasi: string;
    jumlah: number;
    stok_sebelum?: number;
    stok_sesudah?: number;
    lokasi?: string;
    lokasi_asal?: string;
    lokasi_tujuan?: string;
    keterangan: string;
    id_pengguna?: string;
    nama_pengguna?: string;
}

interface BarangBrief {
    id_barang: string;
    nama_barang: string;
}

interface LokasiBrief {
    id_toko: string;
    nama_toko: string;
    is_pusat?: boolean;
}

interface Props {
    mutasi_stok: MutasiItem[];
    barangList: BarangBrief[];
    lokasiList: LokasiBrief[];
    jenisKegiatanList: string[];
    filters: {
        search?: string;
        jenis?: string;
        barang?: string;
        lokasi?: string;
        tanggal_mulai?: string;
        tanggal_selesai?: string;
    };
}

export default function MutasiStokIndex({
    mutasi_stok = [],
    barangList = [],
    lokasiList = [],
    jenisKegiatanList = [],
    filters = {}
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [activeJenis, setActiveJenis] = useState(filters.jenis || 'semua');
    const [selectedBarang, setSelectedBarang] = useState(filters.barang || 'semua');
    const [selectedLokasi, setSelectedLokasi] = useState(filters.lokasi || 'semua');
    const [tanggalMulai, setTanggalMulai] = useState(filters.tanggal_mulai || '');
    const [tanggalSelesai, setTanggalSelesai] = useState(filters.tanggal_selesai || '');
    
    const [isAddOpen, setIsAddOpen] = useState(false);

    const [form, setForm] = useState({
        id_barang: barangList[0]?.id_barang || '',
        id_toko: lokasiList[0]?.id_toko || '',
        jenis_mutasi: 'Masuk',
        jumlah: '1',
        keterangan: ''
    });

    const applyFilters = (params: any) => {
        router.get('/mutasi-stok', {
            search,
            jenis: activeJenis,
            barang: selectedBarang,
            lokasi: selectedLokasi,
            tanggal_mulai: tanggalMulai,
            tanggal_selesai: tanggalSelesai,
            ...params
        }, { preserveState: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handleFilterJenis = (jenis: string) => {
        setActiveJenis(jenis);
        applyFilters({ jenis });
    };

    const handleResetFilters = () => {
        setSearch('');
        setActiveJenis('semua');
        setSelectedBarang('semua');
        setSelectedLokasi('semua');
        setTanggalMulai('');
        setTanggalSelesai('');
        router.get('/mutasi-stok', {}, { preserveState: true });
    };

    const handleSubmitAdd = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/mutasi-stok', form, {
            onSuccess: () => setIsAddOpen(false)
        });
    };

    const getBadgeStyle = (jenis: string) => {
        if (jenis.includes('Penerimaan')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (jenis.includes('Transfer Masuk')) return 'bg-teal-50 text-teal-700 border-teal-200';
        if (jenis.includes('Transfer Keluar')) return 'bg-blue-50 text-blue-700 border-blue-200';
        if (jenis.includes('Koreksi') || jenis.includes('Opname')) return 'bg-purple-50 text-purple-700 border-purple-200';
        if (jenis.includes('Masuk')) return 'bg-green-50 text-green-700 border-green-200';
        if (jenis.includes('Keluar')) return 'bg-rose-50 text-rose-700 border-rose-200';
        return 'bg-slate-50 text-slate-700 border-slate-200';
    };

    // Calculate quick stats
    const totalMasuk = mutasi_stok.filter(m => m.jumlah > 0).reduce((acc, curr) => acc + Number(curr.jumlah), 0);
    const totalKeluar = mutasi_stok.filter(m => m.jumlah < 0).reduce((acc, curr) => acc + Math.abs(Number(curr.jumlah)), 0);
    const totalKoreksi = mutasi_stok.filter(m => m.jenis_mutasi.includes('Koreksi') || m.jenis_mutasi.includes('Opname')).length;

    return (
        <AppLayout breadcrumbs={[{ title: 'AR Computer', href: '/dashboard' }, { title: 'Riwayat Mutasi Stok', href: '/mutasi-stok' }]}>
            <Head title="Riwayat Mutasi Stok Multi-Lokasi" />

            <div className="flex flex-col gap-6 p-8 bg-slate-50 min-h-screen">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                                <ArrowRightLeft className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Riwayat Mutasi Stok</h1>
                                <p className="text-sm text-slate-500">
                                    Catatan jejak audit mutasi barang: penerimaan supplier, transfer antarlokasi, dan koreksi hasil stock opname.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setIsAddOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Penyesuaian Manual
                        </button>
                    </div>
                </div>

                {/* Audit Integrity Banner */}
                <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-md">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-500/30">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-blue-400">Jaminan Integritas Saldo Stok Multi-Lokasi</div>
                            <p className="text-xs text-slate-300 mt-0.5">
                                Seluruh mutasi yang telah dikonfirmasi tersimpan secara permanen dan tidak dapat diedit atau dihapus secara bebas demi keabsahan laporan audit persediaan.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono">
                        <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                            <span className="text-emerald-400 font-bold">+{totalMasuk}</span> Unit Masuk
                        </div>
                        <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                            <span className="text-rose-400 font-bold">-{totalKeluar}</span> Unit Keluar
                        </div>
                        <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                            <span className="text-purple-400 font-bold">{totalKoreksi}</span> Koreksi Opname
                        </div>
                    </div>
                </div>

                {/* Filter Controls Bar */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                        <form onSubmit={handleSearch} className="relative w-full md:w-80">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari kode mutasi, rujukan, barang, lokasi..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </form>

                        {/* Quick filter jenis */}
                        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
                            <button
                                type="button"
                                onClick={() => handleFilterJenis('semua')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                                    activeJenis === 'semua'
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                Semua Kegiatan
                            </button>
                            {jenisKegiatanList.map((j) => (
                                <button
                                    key={j}
                                    type="button"
                                    onClick={() => handleFilterJenis(j)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                        activeJenis === j
                                            ? 'bg-blue-600 text-white shadow-sm'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {j}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Secondary Filters: Barang, Lokasi, Periode */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-3 border-t border-slate-100 items-end">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Filter Barang</label>
                            <select
                                value={selectedBarang}
                                onChange={(e) => {
                                    setSelectedBarang(e.target.value);
                                    applyFilters({ barang: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-medium"
                            >
                                <option value="semua">Semua Barang</option>
                                {barangList.map(b => (
                                    <option key={b.id_barang} value={b.id_barang}>{b.nama_barang}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Lokasi Penyimpanan</label>
                            <select
                                value={selectedLokasi}
                                onChange={(e) => {
                                    setSelectedLokasi(e.target.value);
                                    applyFilters({ lokasi: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-medium"
                            >
                                <option value="semua">Semua Lokasi</option>
                                {lokasiList.map(l => (
                                    <option key={l.id_toko} value={l.nama_toko}>
                                        {l.nama_toko} {l.is_pusat ? '(Pusat)' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Periode Dari</label>
                            <input
                                type="date"
                                value={tanggalMulai}
                                onChange={(e) => {
                                    setTanggalMulai(e.target.value);
                                    applyFilters({ tanggal_mulai: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Sampai Tanggal</label>
                            <input
                                type="date"
                                value={tanggalSelesai}
                                onChange={(e) => {
                                    setTanggalSelesai(e.target.value);
                                    applyFilters({ tanggal_selesai: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
                            />
                        </div>

                        <div>
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="w-full px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                            >
                                Reset Filter
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table Section */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-5 py-4">Nomor & Rujukan</th>
                                    <th className="px-5 py-4">Waktu & Pengguna</th>
                                    <th className="px-5 py-4">Barang</th>
                                    <th className="px-5 py-4">Lokasi Mutasi</th>
                                    <th className="px-5 py-4 text-center">Jenis Kegiatan</th>
                                    <th className="px-5 py-4 text-center font-bold">Jumlah</th>
                                    <th className="px-5 py-4 text-center">Stok Sebelum &rarr; Sesudah</th>
                                    <th className="px-5 py-4">Keterangan / Alasan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {mutasi_stok.map((m) => (
                                    <tr key={m.id_mutasi} className="hover:bg-slate-50/60 transition">
                                        <td className="px-5 py-4">
                                            <div className="font-mono font-bold text-xs text-slate-900">{m.id_mutasi}</div>
                                            {m.rujukan_transaksi && (
                                                <div className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                                                    <FileText className="w-2.5 h-2.5 text-slate-400" />
                                                    {m.rujukan_transaksi}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-xs">
                                            <div className="font-medium text-slate-800">{m.tanggal_mutasi}</div>
                                            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                <User className="w-3 h-3 text-slate-400" />
                                                <span>{m.nama_pengguna || m.id_pengguna || 'Sistem'}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="font-bold text-slate-900">{m.nama_barang}</div>
                                            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                                                <span>{m.id_barang}</span>
                                                {m.merek && <span className="bg-slate-100 px-1.5 rounded">{m.merek}</span>}
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 text-xs">
                                            <div className="font-semibold text-slate-800">{m.lokasi || '-'}</div>
                                            {(m.lokasi_asal || m.lokasi_tujuan) && (
                                                <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                                                    <span>{m.lokasi_asal || '-'}</span>
                                                    <span className="text-slate-400">&rarr;</span>
                                                    <span className="text-blue-600 font-medium">{m.lokasi_tujuan || '-'}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-center">
                                            <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${getBadgeStyle(m.jenis_mutasi)}`}>
                                                {m.jenis_mutasi}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-center font-black">
                                            <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${
                                                m.jumlah > 0 
                                                    ? 'bg-emerald-100 text-emerald-800' 
                                                    : 'bg-rose-100 text-rose-800'
                                            }`}>
                                                {m.jumlah > 0 ? `+${m.jumlah}` : m.jumlah} {m.satuan || 'Pcs'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-center">
                                            {m.stok_sebelum !== undefined && m.stok_sebelum !== null && m.stok_sesudah !== undefined && m.stok_sesudah !== null ? (
                                                <div className="inline-flex items-center gap-2 font-mono text-xs bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                                                    <span className="text-slate-500 font-medium">{m.stok_sebelum}</span>
                                                    <ArrowRight className="w-3 h-3 text-slate-400" />
                                                    <span className="text-slate-900 font-bold">{m.stok_sesudah}</span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-xs text-slate-600 max-w-xs">
                                            <p className="line-clamp-2">{m.keterangan || '-'}</p>
                                        </td>
                                    </tr>
                                ))}
                                {mutasi_stok.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                                            Tidak ada data riwayat mutasi stok yang sesuai dengan kriteria filter.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* MODAL INPUT MUTASI PENYESUAIAN MANUAL */}
                {isAddOpen && (
                    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-base">Penyesuaian Mutasi Stok</h3>
                                    <p className="text-xs text-slate-500">Dicatat ke dalam transaksi mutasi dengan audit sebelum & sesudah.</p>
                                </div>
                                <button onClick={() => setIsAddOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmitAdd} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Barang</label>
                                    <select
                                        value={form.id_barang}
                                        onChange={(e) => setForm({ ...form, id_barang: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        required
                                    >
                                        {barangList.map(b => (
                                            <option key={b.id_barang} value={b.id_barang}>{b.nama_barang} ({b.id_barang})</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Penyimpanan</label>
                                    <select
                                        value={form.id_toko}
                                        onChange={(e) => setForm({ ...form, id_toko: e.target.value })}
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        required
                                    >
                                        {lokasiList.map(l => (
                                            <option key={l.id_toko} value={l.id_toko}>
                                                {l.nama_toko} {l.is_pusat ? '(Gudang Pusat)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Penyesuaian</label>
                                        <select
                                            value={form.jenis_mutasi}
                                            onChange={(e) => setForm({ ...form, jenis_mutasi: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                                        >
                                            <option value="Masuk">Masuk (+) Tambah Stok</option>
                                            <option value="Keluar">Keluar (-) Kurangi Stok</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Unit</label>
                                        <input
                                            type="number"
                                            value={form.jumlah}
                                            onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
                                            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                            min="1"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan Penyesuaian (Wajib Audit)</label>
                                    <textarea
                                        value={form.keterangan}
                                        onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                                        rows={3}
                                        placeholder="Penerimaan bonus sampel supplier, barang rusak dimusnahkan..."
                                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                                        required
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddOpen(false)}
                                        className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm"
                                    >
                                        Simpan Mutasi
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
