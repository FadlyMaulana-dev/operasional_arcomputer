import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft, Stethoscope, FileText, Cpu, Receipt, ShieldCheck,
    Plus, CheckCircle2, XCircle, PackageCheck, CreditCard, AlertTriangle
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { unduhPdf } from '@/components/dokumen-pdf';
import { KebutuhanServis } from '@/components/kebutuhan-servis';

interface Props {
    servis: any;
    antreanAktif: number;
    pemeriksaans: any[];
    rekomendasisAll: any[];
    estimasis: any[];
    latestEstimasi?: any;
    perluPersetujuanUlang?: boolean;
    detailEstimasisAll: any[];
    kebutuhans: any[];
    tindakans: any[];
    pemeriksaanAkhirs: any[];
    riwayatVerifikasi: any[];
    notaTerkirim?: boolean;
    tagihan: any;
    pembayaran: any;
    penyerahan: any;
    barangs: any[];
    lokasiPenyimpananList: any[];
    transferList: any[];
    barisPengajuanList: any[];
    userRole?: string;
}

export default function ServisShow({
    userRole,
    servis,
    antreanAktif,
    pemeriksaans = [],
    rekomendasisAll = [],
    estimasis = [],
    latestEstimasi,
    perluPersetujuanUlang = false,
    detailEstimasisAll = [],
    kebutuhans = [],
    tindakans = [],
    pemeriksaanAkhirs = [],
    riwayatVerifikasi = [],
    notaTerkirim = false,
    tagihan,
    pembayaran,
    penyerahan,
    barangs = [],
    lokasiPenyimpananList = [],
    transferList = [],
    barisPengajuanList = [],
}: Props) {
    const [tab, setTab] = useState<'pemeriksaan' | 'estimasi' | 'sparepart' | 'tagihan' | 'penyerahan'>('pemeriksaan');

    // 1. Pemeriksaan & Rekomendasi State
    const [pemForm, setPemForm] = useState({
        foto: null as File | null,
        jenis_pemeriksaan: 'Pemeriksaan Awal',
        komponen: '',
        kondisi_awal: '',
        kelengkapan: '',
        hasil_pemeriksaan: '',
        diagnosis: '',
    });
    const [rekForm, setRekForm] = useState({
        id_pemeriksaan: pemeriksaans[0]?.id_pemeriksaan || '',
        uraian_rekomendasi: '',
        pilihan_pelanggan: 'menunggu',
        catatan: '',
    });

    // 2. Estimasi Servis State
    const latest = estimasis[0];
    const [savingEstimate, setSavingEstimate] = useState(false);
    const [estForm, setEstForm] = useState({
        versi_acuan: 0,
        estimasi_waktu: '1-2 Hari Kerja',
        target: '', jenis_pengerjaan: 'Ditinggal',
        items: [
            {
                id_rekomendasi: '',
                id_barang: '',
                jenis_biaya: 'jasa',
                uraian: 'Jasa Perbaikan / Instalasi',
                jumlah: 1,
                harga_satuan: Number(servis.biaya_jasa || 100000),
            },
        ],
    });

    // 3. Kebutuhan & Pemakaian Sparepart + Tindakan + Pemeriksaan Akhir
    const [pakaiTarget, setPakaiTarget] = useState<string>('');
    const [pakaiForm, setPakaiForm] = useState({
        id_lokasi_asal: lokasiPenyimpananList[0]?.id_lokasi || '',
        jumlah_dipakai: 1,
    });
    const [tindakanForm, setTindakanForm] = useState({
        id_rekomendasi: '',
        jenis_tindakan: 'Perbaikan Hardware / Software',
        uraian_tindakan: '',
        kendala: '',
        hasil_tindakan: '',
    });
    const [qcForm, setQcForm] = useState({
        hasil_pengujian: '',
        status_kelulusan: 'lulus',
        catatan: '',
    });

    // 4. Verifikasi, Tagihan, Pembayaran
    const [verForm, setVerForm] = useState({
        id_estimasi: estimasis[0]?.id_estimasi || '',
        jenis_peristiwa: 'kirim_nota',
        catatan_koreksi: '',
        biaya_akhir: Number(estimasis[0]?.total_estimasi || servis.biaya_jasa || 0),
    });

    const approvedEst = latest?.status_estimasi === 'disetujui' ? latest : undefined;
    const references = new Set(estForm.items.map(row => row.id_rekomendasi));
    const sharedReference = references.size === 1 ? estForm.items[0]?.id_rekomendasi || '' : '';
    const totalEstimate = estForm.items.reduce((sum, item) => sum + item.jumlah * item.harga_satuan, 0);
    const editingEstimate = !tagihan && estForm.versi_acuan === Number(latest?.nomor_versi ?? 0);
    const estimateError = (errors: Record<string, string>) => {
        toast.error(Object.values(errors).join(' '));
    };
    const latestQcPassed = pemeriksaanAkhirs[0]?.status_kelulusan === 'lulus';
    const [tagihanForm, setTagihanForm] = useState({
        id_estimasi_disetujui: approvedEst?.id_estimasi || '',
        biaya_jasa: Number(servis.biaya_jasa || 0),
        biaya_sparepart: 0,
        tidak_ada_tagihan: false,
    });
    const [bayarForm, setBayarForm] = useState({
        metode_pembayaran: 'Tunai',
        jumlah_diterima: Number(tagihan?.total_tagihan || 0),
        rujukan_bukti: '',
    });

    const localDateTimeNow = () => {
        const d = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');

        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    // 5. Penyerahan Unit
    const [serahForm, setSerahForm] = useState({
        nama_penerima: servis.nama_pelanggan || '',
        waktu_penyerahan: localDateTimeNow(),
        kelengkapan_dikembalikan: '',
        catatan_penyerahan: '',
        cakupan_garansi: 'Garansi Jasa & Sparepart Terpasang',
        durasi_garansi: '30 Hari',
        durasi_hari: 30,
        ketentuan_garansi: 'Garansi tidak berlaku jika segel rusak atau terkena cairan.',
    });

    const previewAkhirGaransi = (() => {
        if (!serahForm.durasi_hari || Number(serahForm.durasi_hari) <= 0) {
            return '-';
        }

        const base = serahForm.waktu_penyerahan ? new Date(serahForm.waktu_penyerahan) : new Date();

        if (isNaN(base.getTime())) {
            return '-';
        }

        const end = new Date(base);
        end.setDate(end.getDate() + Number(serahForm.durasi_hari) - 1);

        return end.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    })();

    const handleMuatUlangUntukRevisi = (est: any) => {
        const mappedItems = (est.details || []).length > 0
            ? est.details.map((d: any) => ({
                id_rekomendasi: d.id_rekomendasi || '',
                id_barang: d.id_barang || '',
                jenis_biaya: d.jenis_biaya || 'jasa',
                uraian: d.jenis_biaya === 'sparepart' && d.nama_barang ? d.nama_barang : d.uraian || '',
                jumlah: Number(d.jumlah || 1),
                harga_satuan: Number(d.harga_satuan || 0),
            }))
            : estForm.items;
        setEstForm({
            versi_acuan: Number(est.nomor_versi),
            estimasi_waktu: est.estimasi_waktu?.split(/ · (?:Ditunggu|Ditinggal)/)[0] || '1-2 Hari Kerja',
            target: est.estimasi_waktu?.match(/ · (\d{4}-\d\d-\d\d)$/)?.[1] || '',
            jenis_pengerjaan: est.estimasi_waktu?.includes(' · Ditunggu') ? 'Ditunggu' : 'Ditinggal',
            items: mappedItems,
        });
        setTab('estimasi');
    };

    const statusBadgeClass = (st: string) => {
        switch (st) {
            case 'Selesai Dikerjakan': return 'bg-blue-100 text-blue-800';
            case 'Siap Diserahkan': return 'bg-teal-100 text-teal-800';
            case 'Diserahkan': return 'bg-emerald-100 text-emerald-800';
            case 'Estimasi Ditolak': return 'bg-orange-100 text-orange-800';
            case 'Gagal Diperbaiki': return 'bg-red-100 text-red-800';
            case 'Dikerjakan': return 'bg-indigo-100 text-indigo-800';
            default: return 'bg-amber-100 text-amber-800';
        }
    };

    const handlePemeriksaanSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/pemeriksaan`, pemForm, {
            onSuccess: () => setPemForm({ foto: null, jenis_pemeriksaan: 'Pemeriksaan Lanjutan', komponen: '', kondisi_awal: '', kelengkapan: '', hasil_pemeriksaan: '', diagnosis: '' }),
        });
    };

    const handleRekomendasiSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const targetPem = rekForm.id_pemeriksaan || pemeriksaans[0]?.id_pemeriksaan;

        if (!targetPem) {
            return;
        }

        router.post(`/servis/pemeriksaan/${targetPem}/rekomendasi`, rekForm, {
            onSuccess: () => setRekForm({ ...rekForm, uraian_rekomendasi: '', catatan: '' }),
        });
    };

    const handleEstimasiSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!editingEstimate || savingEstimate) {
            return;
        }

        if (references.size > 1 && !confirm('Rujukan rekomendasi berbeda antarbaris. Tetap simpan estimasi ini?')) {
            return;
        }

        setSavingEstimate(true);
        router.post(`/servis/${servis.id_servis}/estimasi`, { ...estForm, draf: (e.nativeEvent as SubmitEvent).submitter?.getAttribute('name') === 'draf' }, {
            onError: estimateError,
            onFinish: () => setSavingEstimate(false),
            onSuccess: ({ props }) => {
                const saved = (props.estimasis as typeof estimasis)[0];
                setVerForm(prev => ({ ...prev, id_estimasi: saved.id_estimasi, biaya_akhir: Number(saved.total_estimasi) }));
                setTagihanForm(prev => ({ ...prev, id_estimasi_disetujui: '' }));
            },
        });
    };


    const handlePakaiSubmit = (e: React.FormEvent, idKeb: string) => {
        e.preventDefault();
        router.post(`/servis/kebutuhan-sparepart/${idKeb}/pakai`, pakaiForm, {
            onError: estimateError,
            onSuccess: () => setPakaiTarget(''),
        });
    };

    const handleTindakanSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/tindakan`, tindakanForm, {
            onSuccess: () => setTindakanForm({ id_rekomendasi: '', jenis_tindakan: 'Perbaikan', uraian_tindakan: '', kendala: '', hasil_tindakan: '' }),
        });
    };

    const handleQcSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/pemeriksaan-akhir`, qcForm, {
            onSuccess: () => setQcForm({ hasil_pengujian: '', status_kelulusan: 'lulus', catatan: '' }),
        });
    };

    const handleVerifikasiSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/verifikasi-biaya`, verForm);
    };

    const handleTagihanSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/tagihan`, tagihanForm);
    };

    const handleBayarSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!tagihan) {
            return;
        }

        router.post(`/servis/tagihan/${tagihan.id_tagihan_servis}/bayar`, bayarForm);
    };

    const handleSerahSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(`/servis/${servis.id_servis}/penyerahan`, serahForm);
    };

    return (
        <>
            <Head title={`Detail Servis ${servis.nomor_servis || servis.id_servis}`} />
            <div className="operational-page">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <Link href="/servis" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
                                <ArrowLeft className="w-3.5 h-3.5" /> Kembali
                            </Link>
                            <span className="font-mono text-xs px-2 py-0.5 bg-slate-100 rounded font-bold text-slate-700">{servis.nomor_servis || servis.id_servis}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusBadgeClass(servis.status_servis)}`}>{servis.status_servis}</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900">
                            {servis.nama_pelanggan || 'Pelanggan'} — {servis.jenis_perangkat || 'Perangkat'} {servis.merek_perangkat || ''} {servis.tipe_perangkat || ''}
                        </h1>
                        <p className="text-sm text-slate-600 mt-1">
                            Cabang: <span className="font-semibold">{servis.nama_cabang || '-'}</span> • Keluhan: <span className="italic">{servis.keluhan}</span>
                        </p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                        <div>No. Seri: <span className="font-mono font-semibold text-slate-800">{servis.nomor_seri || '-'}</span></div>
                        <div>Penerima: <span className="font-semibold text-slate-800">{servis.nama_teknisi_penerima || '-'}</span></div>
                        {pemeriksaans.some(p => p.kondisi_awal && p.kelengkapan) && <button className="text-indigo-700" onClick={() => {
                            const awal = [...pemeriksaans].reverse().find(p => p.kondisi_awal && p.kelengkapan);
                            void unduhPdf('Bukti Penerimaan Perangkat', servis.nomor_servis, [
                                servis.nama_cabang, servis.waktu_pendaftaran || servis.tanggal_servis, 'Nomor seri: ' + (servis.nomor_seri || '-'), servis.nama_pelanggan, [servis.jenis_perangkat, servis.merek_perangkat, servis.tipe_perangkat].join(' '),
                                'Keluhan: ' + servis.keluhan, 'Kondisi awal: ' + (awal.kondisi_awal || '-'), 'Kelengkapan: ' + (awal.kelengkapan || '-'), 'Petugas: ' + servis.nama_teknisi_penerima,
                            ]);
                        }}>Bukti penerimaan PDF</button>}
                        {latestQcPassed && (
                            <div className="mt-2 flex flex-wrap justify-end gap-2">
                                <Link
                                    href={`/servis/${servis.id_servis}/nota`}
                                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cetak / Unduh Nota
                                </Link>
                                {(!tagihan || tagihan.status_tagihan === 'belum_dibayar') && <button
                                    type="button"
                                    onClick={() => router.post(`/servis/${servis.id_servis}/teruskan-kasir`)}
                                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                                >
                                    {notaTerkirim ? 'Kirim Ulang ke Kasir' : 'Teruskan ke Kasir'}
                                </button>}
                            </div>
                        )}
                    </div>
                </div>

                {perluPersetujuanUlang && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-3 text-xs text-amber-900">
                        <div className="flex items-center gap-2 font-semibold">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>
                                Estimasi versi terbaru (#v{latestEstimasi?.nomor_versi}) berstatus <strong>{latestEstimasi?.status_estimasi}</strong> ({latestEstimasi?.keputusan_pelanggan}). Pekerjaan perbaikan & pemakaian sparepart ditahan hingga pelanggan menyetujui estimasi terbaru (FR-SRV-03).
                            </span>
                        </div>
                        <button type="button" onClick={() => setTab('estimasi')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold shrink-0 hover:bg-amber-700">
                            Lihat Estimasi
                        </button>
                    </div>
                )}

                {/* Tab Navigation */}
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'pemeriksaan', label: `1. Pemeriksaan & Rekomendasi (${pemeriksaans.length})`, icon: Stethoscope },
                        { id: 'estimasi', label: `2. Estimasi Biaya (${estimasis.length})`, icon: FileText },
                        { id: 'sparepart', label: `3. Sparepart, Tindakan & QC (${kebutuhans.length}/${tindakans.length})`, icon: Cpu },
                        { id: 'tagihan', label: '4. Verifikasi, Tagihan & Bayar', icon: Receipt },
                        { id: 'penyerahan', label: '5. Penyerahan Unit & Garansi', icon: ShieldCheck },
                    ].map((t) => {
                        const Icon = t.icon;

                        return (
                            <button
                                key={t.id}
                                onClick={() => setTab(t.id as any)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition border ${
                                    tab === t.id
                                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                <Icon className="w-4 h-4" /> {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* TAB 1: PEMERIKSAAN & REKOMENDASI */}
                {tab === 'pemeriksaan' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                <Stethoscope className="w-4 h-4 text-blue-600" /> Catat Pemeriksaan Servis
                            </h3>
                            <form onSubmit={handlePemeriksaanSubmit} className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <input
                                        type="text"
                                        value={pemForm.jenis_pemeriksaan}
                                        onChange={(e) => setPemForm({ ...pemForm, jenis_pemeriksaan: e.target.value })}
                                        placeholder="Jenis Pemeriksaan"
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                    <input
                                        type="text"
                                        value={pemForm.komponen}
                                        onChange={(e) => setPemForm({ ...pemForm, komponen: e.target.value })}
                                        placeholder="Komponen (Mainboard/LCD/SSD)"
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <input
                                        type="text"
                                        value={pemForm.kondisi_awal}
                                        onChange={(e) => setPemForm({ ...pemForm, kondisi_awal: e.target.value })}
                                        placeholder="Kondisi Fisik Awal"
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                    <input
                                        type="text"
                                        value={pemForm.kelengkapan}
                                        onChange={(e) => setPemForm({ ...pemForm, kelengkapan: e.target.value })}
                                        placeholder="Kelengkapan (Charger/Tas)"
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                    />
                                </div>
                            <label className="block text-xs">Foto perangkat (JPG, PNG, WebP hingga 2 MB)
                                <input key={pemeriksaans.length} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPemForm({...pemForm, foto: e.target.files?.[0] ?? null})} />
                            </label>
                                <textarea
                                    value={pemForm.hasil_pemeriksaan}
                                    onChange={(e) => setPemForm({ ...pemForm, hasil_pemeriksaan: e.target.value })}
                                    placeholder="Hasil pemeriksaan teknis..."
                                    rows={2}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                    required
                                />
                                <textarea
                                    value={pemForm.diagnosis}
                                    onChange={(e) => setPemForm({ ...pemForm, diagnosis: e.target.value })}
                                    placeholder="Diagnosis kerusakan..."
                                    rows={2}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                    required
                                />
                                <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold">
                                    Simpan Pemeriksaan
                                </button>
                            </form>

                            {pemeriksaans.length > 0 && (
                                <div className="pt-4 border-t border-slate-100 space-y-3">
                                    <h4 className="font-bold text-xs uppercase text-slate-500">Tambah Rekomendasi Perbaikan</h4>
                                    <form onSubmit={handleRekomendasiSubmit} className="space-y-2.5">
                                        <select
                                            value={rekForm.id_pemeriksaan || pemeriksaans[0]?.id_pemeriksaan}
                                            onChange={(e) => setRekForm({ ...rekForm, id_pemeriksaan: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            {pemeriksaans.map((p) => (
                                                <option key={p.id_pemeriksaan} value={p.id_pemeriksaan}>
                                                    {p.jenis_pemeriksaan} — {p.diagnosis}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            value={rekForm.uraian_rekomendasi}
                                            onChange={(e) => setRekForm({ ...rekForm, uraian_rekomendasi: e.target.value })}
                                            placeholder="Uraian rekomendasi perbaikan..."
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                            required
                                        />
                                        <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold">
                                            Tambah Rekomendasi
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900">Riwayat Pemeriksaan & Pilihan Pelanggan</h3>
                            {pemeriksaans.length === 0 && <p className="text-xs text-slate-400">Belum ada catatan pemeriksaan.</p>}
                            {pemeriksaans.map((p) => (
                                <div key={p.id_pemeriksaan} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                    {p.rujukan_foto && <a className="text-blue-700 text-xs" target="_blank" rel="noopener" href={`/servis/${servis.id_servis}/foto/${p.id_pemeriksaan}`}>Lihat foto</a>}
                                    <div className="flex justify-between text-xs">
                                        <span className="font-bold text-slate-900">{p.jenis_pemeriksaan} {p.komponen ? `(${p.komponen})` : ''}</span>
                                        <span className="text-slate-400">{p.nama_teknisi || '-'}</span>
                                    </div>
                                    <div className="text-xs text-slate-700"><strong>Hasil:</strong> {p.hasil_pemeriksaan}</div>
                                    <div className="text-xs text-slate-700"><strong>Diagnosis:</strong> {p.diagnosis}</div>
                                    {(p.rekomendasis || []).length > 0 && (
                                        <div className="pt-2 border-t border-slate-200 space-y-1.5">
                                            <div className="text-[11px] font-bold text-slate-500">Rekomendasi Perbaikan:</div>
                                            {p.rekomendasis.map((r: any) => (
                                                <div key={r.id_rekomendasi} className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200 text-xs">
                                                    <span>{r.uraian_rekomendasi}</span>
                                                    <div className="flex items-center gap-1">
                                                        <span className={`px-2 py-0.5 rounded font-semibold ${
                                                            r.pilihan_pelanggan === 'disetujui' ? 'bg-emerald-50 text-emerald-700' :
                                                            r.pilihan_pelanggan === 'ditolak' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                                                        }`}>
                                                            {r.pilihan_pelanggan}
                                                        </span>
                                                        <button
                                                            onClick={() => router.post(`/servis/rekomendasi/${r.id_rekomendasi}/pilihan`, { pilihan_pelanggan: 'disetujui' })}
                                                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                                            title="Pelanggan Setuju"
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={() => router.post(`/servis/rekomendasi/${r.id_rekomendasi}/pilihan`, { pilihan_pelanggan: 'ditolak' })}
                                                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                                                            title="Pelanggan Tolak"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 2: ESTIMASI SERVIS */}
                {tab === 'estimasi' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900">Buat Estimasi Servis (Versi Baru)</h3>
                            <p className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                                Jika biaya, sparepart, atau waktu berubah, buat versi baru dan tunggu persetujuan ulang pelanggan sebelum melanjutkan pekerjaan yang terdampak.
                            </p>
                            {!editingEstimate ? (
                                <p className="text-sm text-slate-600">{tagihan ? 'Tagihan sudah diterbitkan. Estimasi dikunci.' : 'Pilih Buat Revisi Baru pada versi terbaru untuk menyalin rinciannya.'}</p>
                            ) : <form onSubmit={handleEstimasiSubmit} className="space-y-3">
                                {rekomendasisAll.length > 0 && <label className="block text-xs font-semibold">
                                    Rekomendasi untuk semua rincian
                                    <select className="mt-1 w-full rounded-lg border bg-white p-2 font-normal"
                                        value={references.size > 1 ? 'mixed' : sharedReference}
                                        onChange={event => setEstForm({...estForm, items: estForm.items.map(row => ({...row, id_rekomendasi: event.target.value}))})}>
                                        {references.size > 1 && <option disabled value="mixed">Rujukan berbeda antarbaris</option>}
                                        <option value="">Tanpa rekomendasi</option>
                                        {rekomendasisAll.map(r => <option key={r.id_rekomendasi} value={r.id_rekomendasi}>{r.uraian_rekomendasi}</option>)}
                                    </select>
                                    {references.size > 1 && <span className="text-amber-700">Periksa rujukan tiap baris atau pilih satu rekomendasi di atas.</span>}
                                    {sharedReference && <span className="mt-1 block font-normal text-slate-600">{rekomendasisAll.find(r => r.id_rekomendasi === sharedReference)?.uraian_rekomendasi}</span>}
                                </label>}
                                <p className="text-xs">Pekerjaan aktif cabang termasuk antrean saat ini <strong>{antreanAktif}</strong>. Perhatikan tingkat kerusakan, stok dan ketersediaan teknisi.</p>
                                <div className="flex flex-wrap gap-3 text-xs">
                                    <label>Target selesai <input type="date" className="rounded border p-2" value={estForm.target} onChange={e => setEstForm({...estForm, target:e.target.value})} /></label>
                                    <label>Pengerjaan <select className="rounded border p-2" value={estForm.jenis_pengerjaan} onChange={e => setEstForm({...estForm, jenis_pengerjaan:e.target.value})}><option>Ditinggal</option><option>Ditunggu</option></select></label>
                                </div>
                                <label className="text-xs">Durasi pengerjaan</label>
                                <input
                                    type="text"
                                    value={estForm.estimasi_waktu}
                                    onChange={(e) => setEstForm({ ...estForm, estimasi_waktu: e.target.value })}
                                    placeholder="Estimasi Waktu (contoh: 2 Hari)"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                />
                                {estForm.items.map((it, idx) => (
                                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                                        <div className="grid grid-cols-2 gap-2">
                                            <select
                                                value={it.jenis_biaya}
                                                onChange={(e) => setEstForm({ ...estForm, items: estForm.items.map((row, i) => i === idx ? { ...row, jenis_biaya: e.target.value, id_barang: '', uraian: '', harga_satuan: 0 } : row) })}
                                                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                            >
                                                <option value="jasa">Biaya Jasa</option>
                                                <option value="sparepart">Sparepart</option>
                                                <option value="lainnya">Lainnya</option>
                                            </select>
                                            <select
                                                value={it.id_barang}
                                                disabled={it.jenis_biaya !== 'sparepart'}
                                                required={it.jenis_biaya === 'sparepart'}
                                                onChange={(e) => {
                                                    const brg = barangs.find(b => b.id_barang === e.target.value);
                                                    setEstForm({
                                                        ...estForm,
                                                        items: estForm.items.map((row, i) => i === idx ? {
                                                            ...row,
                                                            id_barang: e.target.value,
                                                            uraian: brg?.nama_barang || '',
                                                            harga_satuan: Number(brg?.harga_jual || 0),
                                                        } : row)
                                                    });
                                                }}
                                                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                            >
                                                <option value="">-- Barang (jika sparepart) --</option>
                                                {barangs.map(b => <option key={b.id_barang} value={b.id_barang}>{b.nama_barang}</option>)}
                                            </select>
                                        </div>
                                        {it.id_barang && <div className="flex flex-wrap gap-2 text-xs">
                                            {barangs.find(b => b.id_barang === it.id_barang)?.stok_cabang?.map((c: {nama:string; jumlah:number}) =>
                                                <span key={c.nama} className={c.jumlah ? 'text-emerald-800' : 'text-rose-700'}>{c.nama} · {c.jumlah} unit</span>)}
                                            {barangs.filter(b => b.id_barang === it.id_barang && Number(b.harga_jual) !== it.harga_satuan).map(b =>
                                                <p key={b.id_barang} className="w-full font-medium text-amber-800">
                                                    Harga jual katalog Rp {Number(b.harga_jual).toLocaleString('id-ID')} berbeda dari estimasi. Periksa sebelum menyimpan.
                                                </p>)}
                                        </div>}
                                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:grid-cols-12 gap-2">
                                            <input
                                                type="text"
                                                value={it.uraian}
                                                onChange={(e) => setEstForm({ ...estForm, items: estForm.items.map((row, i) => i === idx ? { ...row, uraian: e.target.value } : row) })}
                                                placeholder="Uraian rincian biaya"
                                                className="col-span-full sm:col-span-6 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                required
                                            />
                                            <input
                                                type="number"
                                                min={1}
                                                value={it.jumlah}
                                                onChange={(e) => setEstForm({ ...estForm, items: estForm.items.map((row, i) => i === idx ? { ...row, jumlah: Number(e.target.value) } : row) })}
                                                className="sm:col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                required
                                            />
                                            <input
                                                type="number"
                                                min={0}
                                                value={it.harga_satuan}
                                                onChange={(e) => setEstForm({ ...estForm, items: estForm.items.map((row, i) => i === idx ? { ...row, harga_satuan: Number(e.target.value) } : row) })}
                                                className="sm:col-span-4 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                                required
                                            />
                                        </div>
                                        {rekomendasisAll.length > 0 && (
                                            <select
                                                value={it.id_rekomendasi}
                                                onChange={(e) => setEstForm({ ...estForm, items: estForm.items.map((row, i) => i === idx ? { ...row, id_rekomendasi: e.target.value } : row) })}
                                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                                            >
                                                <option value="">-- Rujuk Rekomendasi (Opsional) --</option>
                                                {rekomendasisAll.map(r => <option key={r.id_rekomendasi} value={r.id_rekomendasi}>{r.uraian_rekomendasi}</option>)}
                                            </select>
                                        )}
                                    </div>
                                ))}
                                <div aria-live="polite" className="rounded-lg bg-blue-50 p-3 text-sm font-bold text-blue-900">Total estimasi Rp {totalEstimate.toLocaleString('id-ID')}</div>
                                <div className="flex items-center justify-between pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setEstForm({ ...estForm, items: [...estForm.items, { id_rekomendasi: sharedReference, id_barang: '', jenis_biaya: 'sparepart', uraian: '', jumlah: 1, harga_satuan: 0 }] })}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600"
                                    >
                                        <Plus className="w-3.5 h-3.5" /> Tambah Rincian
                                    </button>
                                    <button disabled={savingEstimate} type="submit" name="draf" className="text-indigo-700 text-xs">Simpan Draf</button>
                                    <button disabled={savingEstimate} type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold">
                                        Simpan Estimasi Baru
                                    </button>
                                </div>
                            </form>}
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900">Riwayat Versi Estimasi</h3>
                            {estimasis.length === 0 && <p className="text-xs text-slate-400">Belum ada estimasi biaya.</p>}
                            {estimasis.map((e) => (
                                <div key={e.id_estimasi} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="font-bold text-sm text-slate-900">Versi #{e.nomor_versi}</span>
                                            <span className="ml-2 text-xs text-slate-500">({e.estimasi_waktu || '-'})</span>
                                        </div>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                            e.status_estimasi === 'disetujui' ? 'bg-emerald-100 text-emerald-800' :
                                            e.status_estimasi === 'ditolak' ? 'bg-rose-100 text-rose-800' :
                                            e.status_estimasi === 'direvisi' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
                                        }`}>
                                            {e.status_estimasi} ({e.keputusan_pelanggan})
                                        </span>
                                    </div>
                                    <ul className="text-xs space-y-1 bg-white p-2.5 rounded-lg border border-slate-200">
                                        {(e.details || []).map((d: any) => (
                                            <li key={d.id_detail_estimasi} className="flex justify-between">
                                                <span>[{d.jenis_biaya}] {d.uraian} ({d.jumlah}x)
                                                    {d.uraian_rekomendasi && <small className="block text-slate-500">Rujukan · {d.uraian_rekomendasi}</small>}
                                                </span>
                                                <span className="font-semibold">Rp {Number(d.subtotal).toLocaleString('id-ID')}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                        <span className="font-bold text-sm text-slate-900">Total: Rp {Number(e.total_estimasi).toLocaleString('id-ID')}</span>
                                        {e.id_estimasi !== latest?.id_estimasi || tagihan ? <span className="text-xs text-slate-500">Riwayat · terkunci</span> :
                                        <div className="flex flex-wrap gap-1.5">
                                            <button type="button" onClick={() => handleMuatUlangUntukRevisi(e)} className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700">
                                                {e.status_estimasi === 'draf' ? 'Edit Draf' : 'Buat Revisi Baru'}
                                            </button>
                                            {e.status_estimasi === 'diajukan' && e.keputusan_pelanggan === 'menunggu' && <>
                                            <button onClick={() => router.post(`/servis/estimasi/${e.id_estimasi}/keputusan`, { keputusan_pelanggan: 'setuju' }, { onSuccess: () => setTagihanForm(prev => ({ ...prev, id_estimasi_disetujui: e.id_estimasi })), onError: estimateError })} className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Setuju</button>
                                            <button onClick={() => router.post(`/servis/estimasi/${e.id_estimasi}/keputusan`, { keputusan_pelanggan: 'revisi' }, { onError: estimateError })} className="px-2.5 py-1 bg-amber-500 text-white rounded-lg text-xs font-semibold">Minta Revisi</button>
                                            <button onClick={() => router.post(`/servis/estimasi/${e.id_estimasi}/keputusan`, { keputusan_pelanggan: 'tolak' }, { onError: estimateError })} className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-xs font-semibold">Tolak</button>
                                            </>}
                                        </div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 3: SPAREPART, TINDAKAN & QC */}
                {tab === 'sparepart' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900">Kebutuhan & Pemakaian Sparepart</h3>
                            <KebutuhanServis
                                key={latest?.id_estimasi ?? servis.id_servis}
                                service={servis.id_servis}
                                estimated={Boolean(latest)}
                                pending={perluPersetujuanUlang}
                                lines={detailEstimasisAll.filter(d => d.id_estimasi === approvedEst?.id_estimasi
                                    && d.jenis_biaya === 'sparepart'
                                    && !kebutuhans.some(k => k.id_detail_estimasi === d.id_detail_estimasi))}
                                parts={barangs}
                                orders={barisPengajuanList}
                                transfers={transferList}
                            />

                            <div className="space-y-3">
                                {kebutuhans.map((k) => {
                                    const brgObj = barangs.find(b => b.id_barang === k.id_barang);
                                    const remaining = Number(k.jumlah_disetujui ?? k.jumlah_dibutuhkan) - Number(k.total_dipakai);
                                    const stock = Number(brgObj?.total_stok ?? 0);
                                    const canUse = remaining > 0 && stock > 0 && !perluPersetujuanUlang;

                                    return (
                                        <div key={k.id_kebutuhan_sparepart} className="p-4 rounded-xl border border-slate-200 space-y-2">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <div className="font-bold text-sm text-slate-900">{k.nama_barang}</div>
                                                    <div className="text-xs text-slate-500">
                                                        Butuh: {k.jumlah_dibutuhkan} | Disetujui: {k.jumlah_disetujui} | Terpakai: <span className="font-bold text-emerald-700">{k.total_dipakai}</span>
                                                    </div>
                                                </div>
                                                <button
                                                    disabled={!canUse}
                                                    onClick={() => {
                                                        const stocked = lokasiPenyimpananList.filter(l => Number(brgObj?.stok_per_lokasi?.[l.id_lokasi]) > 0);
                                                        const preferred = stocked.find(l => l.kode_lokasi.endsWith('-R04')) ?? stocked[0];
                                                        setPakaiForm({ id_lokasi_asal: preferred?.id_lokasi || '', jumlah_dipakai: 1 });
                                                        setPakaiTarget(pakaiTarget === k.id_kebutuhan_sparepart ? '' : k.id_kebutuhan_sparepart);
                                                    }}
                                                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                                                >
                                                    {remaining <= 0 ? 'Terpenuhi' : !stock ? 'Menunggu stok' : 'Pakai Sparepart'}
                                                </button>
                                            </div>
                                            <p className="text-xs text-slate-600">
                                                Stok lokal {stock} unit
                                                {remaining > stock && ` · Kurang ${remaining - stock} unit`}
                                                {k.nomor_pengajuan && ` · ${k.nomor_pengajuan} (${k.status_pengajuan})`}
                                                {k.id_transfer && ` · ${k.id_transfer}`}
                                            </p>
                                            {canUse && pakaiTarget === k.id_kebutuhan_sparepart && (
                                                <form onSubmit={(e) => handlePakaiSubmit(e, k.id_kebutuhan_sparepart)} className="p-3 bg-blue-50 rounded-xl border border-blue-200 flex flex-wrap gap-2 items-center">
                                                    <select
                                                        value={pakaiForm.id_lokasi_asal}
                                                        onChange={(e) => setPakaiForm({ ...pakaiForm, id_lokasi_asal: e.target.value })}
                                                        className="px-2.5 py-1.5 border rounded-lg text-xs bg-white flex-1"
                                                        required
                                                    >
                                                        <option value="">Pilih lokasi dengan stok tersedia</option>
                                                        {lokasiPenyimpananList.map(l => (
                                                            <option key={l.id_lokasi} value={l.id_lokasi}>
                                                                {l.kode_lokasi} / {l.nama_lokasi} (Stok: {brgObj?.stok_per_lokasi?.[l.id_lokasi] ?? 0})
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={pakaiForm.jumlah_dipakai}
                                                        onChange={(e) => setPakaiForm({ ...pakaiForm, jumlah_dipakai: Number(e.target.value) })}
                                                        className="w-20 px-2.5 py-1.5 border rounded-lg text-xs bg-white"
                                                        required
                                                    />
                                                    <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Konfirmasi</button>
                                                </form>
                                            )}
                                            {(k.pemakaians || []).length > 0 && (
                                                <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                                                    {k.pemakaians.map((pm: any) => (
                                                        <div key={pm.id_pemakaian} className="flex justify-between">
                                                            <span>Diambil {pm.jumlah_dipakai} unit dari {pm.nama_lokasi}</span>
                                                            <span className="font-mono text-slate-400">{pm.id_pemakaian}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-6">
                            {/* Tindakan Perbaikan */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                                <h3 className="font-bold text-slate-900">Tindakan Perbaikan</h3>
                                <form onSubmit={handleTindakanSubmit} className="space-y-2.5">
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            value={tindakanForm.jenis_tindakan}
                                            onChange={(e) => setTindakanForm({ ...tindakanForm, jenis_tindakan: e.target.value })}
                                            placeholder="Jenis Tindakan"
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                            required
                                        />
                                        <select
                                            value={tindakanForm.id_rekomendasi}
                                            onChange={(e) => setTindakanForm({ ...tindakanForm, id_rekomendasi: e.target.value })}
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                        >
                                            <option value="">-- Rujuk Rekomendasi (Opsional) --</option>
                                            {rekomendasisAll.map(r => <option key={r.id_rekomendasi} value={r.id_rekomendasi}>{r.uraian_rekomendasi}</option>)}
                                        </select>
                                    </div>
                                    <textarea
                                        value={tindakanForm.uraian_tindakan}
                                        onChange={(e) => setTindakanForm({ ...tindakanForm, uraian_tindakan: e.target.value })}
                                        placeholder="Uraian tindakan perbaikan yang dilakukan..."
                                        rows={2}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            value={tindakanForm.kendala}
                                            onChange={(e) => setTindakanForm({ ...tindakanForm, kendala: e.target.value })}
                                            placeholder="Kendala (jika ada)"
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                        />
                                        <input
                                            type="text"
                                            value={tindakanForm.hasil_tindakan}
                                            onChange={(e) => setTindakanForm({ ...tindakanForm, hasil_tindakan: e.target.value })}
                                            placeholder="Hasil tindakan"
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                        />
                                    </div>
                                    <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">Simpan Tindakan</button>
                                </form>
                                <div className="space-y-2">
                                    {tindakans.map(t => (
                                        <div key={t.id_tindakan} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                                            <div className="font-bold text-slate-900">{t.jenis_tindakan}</div>
                                            <div className="text-slate-600">{t.uraian_tindakan}</div>
                                            {t.hasil_tindakan && <div className="text-emerald-700 mt-0.5">Hasil: {t.hasil_tindakan}</div>}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Pemeriksaan Akhir (QC) */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                                <h3 className="font-bold text-slate-900">Pemeriksaan Akhir (Quality Control)</h3>
                                <form onSubmit={handleQcSubmit} className="space-y-2.5">
                                    <textarea
                                        value={qcForm.hasil_pengujian}
                                        onChange={(e) => setQcForm({ ...qcForm, hasil_pengujian: e.target.value })}
                                        placeholder="Hasil pengujian fungsi unit setelah perbaikan..."
                                        rows={2}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                        required
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <select
                                            value={qcForm.status_kelulusan}
                                            onChange={(e) => setQcForm({ ...qcForm, status_kelulusan: e.target.value })}
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-black"
                                        >
                                            <option value="lulus">Lulus Uji (Selesai Dikerjakan)</option>
                                            <option value="tidak_lulus">Belum Lulus (Kembali ke Dikerjakan)</option>
                                            <option value="gagal_diperbaiki">Gagal Diperbaiki</option>
                                        </select>
                                        <input
                                            type="text"
                                            value={qcForm.catatan}
                                            onChange={(e) => setQcForm({ ...qcForm, catatan: e.target.value })}
                                            placeholder="Catatan QC"
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-black"
                                        />
                                    </div>
                                    <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold">Simpan Pemeriksaan Akhir</button>
                                </form>
                                {latestQcPassed && (
                                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span className="font-semibold text-emerald-900">QC Lulus! Nota Hasil Servis siap dicetak / diteruskan ke Kasir.</span>
                                        <div className="flex gap-2">
                                            <Link href={`/servis/${servis.id_servis}/nota`} className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100">
                                                Nota Hasil Servis
                                            </Link>
                                            {!tagihan && <button type="button" onClick={() => router.post(`/servis/${servis.id_servis}/teruskan-kasir`)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
                                                Teruskan ke Kasir
                                            </button>}
                                        </div>
                                    </div>
                                )}
                                <div className="space-y-2">
                                    {pemeriksaanAkhirs.map(pa => (
                                        <div key={pa.id_pemeriksaan_akhir} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between">
                                            <div>
                                                <div className="font-semibold text-slate-900">{pa.hasil_pengujian}</div>
                                                {pa.catatan && <div className="text-slate-500">{pa.catatan}</div>}
                                            </div>
                                            <span className={`px-2 py-0.5 rounded h-fit font-bold ${pa.status_kelulusan === 'lulus' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                                {pa.status_kelulusan}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: VERIFIKASI, TAGIHAN & PEMBAYARAN */}
                {tab === 'tagihan' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                            <h3 className="font-bold text-slate-900">Riwayat Verifikasi Biaya Servis</h3>
                            <form onSubmit={handleVerifikasiSubmit} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                                <div className="grid grid-cols-2 gap-2">
                                    <select
                                        value={verForm.jenis_peristiwa}
                                        onChange={(e) => setVerForm({ ...verForm, jenis_peristiwa: e.target.value })}
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                    >
                                        <option value="kirim_nota">Kirim Nota</option>
                                        <option value="koreksi">Koreksi Biaya</option>
                                        <option value="kirim_ulang">Kirim Ulang Nota</option>
                                        <option value="konfirmasi_biaya">Konfirmasi Biaya</option>
                                    </select>
                                    <select
                                        value={verForm.id_estimasi}
                                        onChange={(e) => setVerForm({ ...verForm, id_estimasi: e.target.value })}
                                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                    >
                                        <option value="">-- Pilih Estimasi (Opsional) --</option>
                                        {estimasis.slice(0,1).map(e => <option key={e.id_estimasi} value={e.id_estimasi}>Versi #{e.nomor_versi} (Rp {Number(e.total_estimasi).toLocaleString('id-ID')})</option>)}
                                    </select>
                                </div>
                                <input
                                    type="number"
                                    min={0}
                                    value={verForm.biaya_akhir}
                                    onChange={(e) => setVerForm({ ...verForm, biaya_akhir: Number(e.target.value) })}
                                    placeholder="Biaya akhir (Rp)"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                />
                                <input
                                    type="text"
                                    value={verForm.catatan_koreksi}
                                    onChange={(e) => setVerForm({ ...verForm, catatan_koreksi: e.target.value })}
                                    placeholder="Catatan verifikasi / koreksi"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                                />
                                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">Catat Peristiwa Verifikasi</button>
                            </form>

                            <div className="space-y-2">
                                {riwayatVerifikasi.map(rv => (
                                    <div key={rv.id_verifikasi} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between">
                                        <div>
                                            <span className="font-bold uppercase text-indigo-700">{rv.jenis_peristiwa}</span>
                                            {rv.catatan_koreksi && <div className="text-slate-600">{rv.catatan_koreksi}</div>}
                                        </div>
                                        <div className="text-right">
                                            {rv.biaya_akhir !== null && <div className="font-bold">Rp {Number(rv.biaya_akhir).toLocaleString('id-ID')}</div>}
                                            <div className="text-slate-400">{rv.nama_petugas || '-'}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
                            <h3 className="font-bold text-slate-900">Tagihan Final & Pembayaran Servis</h3>

                            {!tagihan ? (
                                <form onSubmit={handleTagihanSubmit} className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-3">
                                    <div className="text-xs font-bold text-amber-900">Terbitkan Tagihan Final Servis (1:0..1)</div>
                                    <select
                                        value={tagihanForm.id_estimasi_disetujui}
                                        onChange={(e) => setTagihanForm({ ...tagihanForm, id_estimasi_disetujui: e.target.value })}
                                        className="w-full px-3 py-2 border border-amber-200 rounded-xl text-xs bg-white"
                                    >
                                        <option value="">-- Estimasi Disetujui (Opsional) --</option>
                                        {estimasis.filter(e => e.id_estimasi === approvedEst?.id_estimasi).map(e => (
                                            <option key={e.id_estimasi} value={e.id_estimasi}>Versi #{e.nomor_versi} (Rp {Number(e.total_estimasi).toLocaleString('id-ID')})</option>
                                        ))}
                                    </select>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-amber-900 mb-1">Biaya Jasa (Rp)</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={tagihanForm.biaya_jasa}
                                                onChange={(e) => setTagihanForm({ ...tagihanForm, biaya_jasa: Number(e.target.value) })}
                                                className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-amber-900 mb-1">Biaya Sparepart (Rp)</label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={tagihanForm.biaya_sparepart}
                                                onChange={(e) => setTagihanForm({ ...tagihanForm, biaya_sparepart: Number(e.target.value) })}
                                                className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <label className="flex items-center gap-2 text-xs text-amber-900">
                                        <input
                                            type="checkbox"
                                            checked={tagihanForm.tidak_ada_tagihan}
                                            onChange={(e) => setTagihanForm({ ...tagihanForm, tidak_ada_tagihan: e.target.checked })}
                                        />
                                        Tandai "Tidak Ada Tagihan" (Garansi / Gratis)
                                    </label>
                                    <button type="submit" className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold">
                                        Konfirmasi & Terbitkan Tagihan Final
                                    </button>
                                </form>
                            ) : (
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="font-mono text-xs text-slate-500">{tagihan.id_tagihan_servis}</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                            tagihan.status_tagihan === 'lunas' || tagihan.status_tagihan === 'tidak_ada_tagihan'
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : 'bg-amber-100 text-amber-800'
                                        }`}>
                                            {tagihan.status_tagihan}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-xs"><span>Biaya Jasa</span><span>Rp {Number(tagihan.biaya_jasa).toLocaleString('id-ID')}</span></div>
                                    <div className="flex justify-between text-xs"><span>Biaya Sparepart</span><span>Rp {Number(tagihan.biaya_sparepart).toLocaleString('id-ID')}</span></div>
                                    <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200">
                                        <span>Total Tagihan</span>
                                        <span>Rp {Number(tagihan.total_tagihan).toLocaleString('id-ID')}</span>
                                    </div>
                                </div>
                            )}

                            {tagihan?.status_tagihan === 'koreksi' && <form className="space-y-3 rounded-xl bg-amber-50 p-4 text-xs" onSubmit={e => {
                                e.preventDefault();
                                const data = new FormData(e.currentTarget);
                                router.post(`/servis/${servis.id_servis}/teruskan-kasir`, data, {onError: estimateError});
                            }}>
                                <strong>Koreksi dari kasir</strong>
                                <p>{riwayatVerifikasi.find(rv => rv.jenis_peristiwa === 'koreksi')?.catatan_koreksi}</p>
                                <label className="block">Jasa (Rp) <input type="number" name="biaya_jasa" required min="0" defaultValue={tagihan.biaya_jasa} className="rounded border bg-white p-2" /></label>
                                <label className="block">Sparepart (Rp) <input type="number" name="biaya_sparepart" required min="0" defaultValue={tagihan.biaya_sparepart} className="rounded border bg-white p-2" /></label>
                                <textarea name="catatan" required placeholder="Penjelasan hasil koreksi" className="w-full rounded border bg-white p-2" />
                                <button className="rounded-lg bg-indigo-700 p-2 text-white">Kirim Ulang ke Kasir</button>
                            </form>}
                            {tagihan && tagihan.status_tagihan === 'belum_dibayar' && !pembayaran && (!['admin', 'pemilik'].includes(userRole ?? '') ?
                                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Menunggu pembayaran di kasir cabang ini.</p> :
                                <form onSubmit={handleBayarSubmit} className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                                        <CreditCard className="w-4 h-4" /> Proses Pembayaran Servis
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <select
                                            value={bayarForm.metode_pembayaran}
                                            onChange={(e) => setBayarForm({ ...bayarForm, metode_pembayaran: e.target.value })}
                                            className="px-3 py-2 border rounded-xl text-xs bg-white"
                                        >
                                            <option value="Tunai">Tunai</option>
                                            <option value="Transfer Bank">Transfer Bank</option>
                                            <option value="QRIS">QRIS</option>
                                        </select>
                                        <input
                                            type="number"
                                            min={tagihan.total_tagihan}
                                            value={bayarForm.jumlah_diterima}
                                            onChange={(e) => setBayarForm({ ...bayarForm, jumlah_diterima: Number(e.target.value) })}
                                            className="px-3 py-2 border rounded-xl text-xs bg-white font-bold"
                                            required
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        value={bayarForm.rujukan_bukti}
                                        onChange={(e) => setBayarForm({ ...bayarForm, rujukan_bukti: e.target.value })}
                                        placeholder="Referensi / Rujukan Bukti Bayar (Opsional)"
                                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                                    />
                                    <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
                                        Konfirmasi Pelunasan Pembayaran
                                    </button>
                                </form>
                            )}

                            {pembayaran && (
                                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-1">
                                    <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                                        <CheckCircle2 className="w-4 h-4" /> Bukti Pembayaran: {pembayaran.nomor_bukti}
                                    </div>
                                    <div>Metode: {pembayaran.metode_pembayaran} • Dibayar: Rp {Number(pembayaran.nominal_pembayaran).toLocaleString('id-ID')}</div>
                                    <div>Diterima: Rp {Number(pembayaran.jumlah_diterima).toLocaleString('id-ID')} • Kembalian: Rp {Number(pembayaran.kembalian).toLocaleString('id-ID')}</div>
                                    <div className="text-emerald-700">Kasir: {pembayaran.nama_kasir || '-'}</div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 5: PENYERAHAN UNIT & GARANSI */}
                {tab === 'penyerahan' && (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-2xl space-y-4">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <PackageCheck className="w-5 h-5 text-indigo-600" /> Penyerahan Unit & Informasi Garansi
                        </h3>

                        {/* Status Pembayaran dari Modul Penjualan / Kasir */}
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                            <div className="font-bold text-slate-800 flex items-center justify-between">
                                <span>Status Pembayaran (Modul Penjualan / Kasir)</span>
                                <span className={`px-2 py-0.5 rounded font-bold uppercase ${
                                    pembayaran || tagihan?.status_tagihan === 'lunas' || tagihan?.status_tagihan === 'tidak_ada_tagihan'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                }`}>
                                    {tagihan ? (tagihan.status_tagihan === 'lunas' ? 'LUNAS' : tagihan.status_tagihan) : 'Belum Ada Tagihan'}
                                </span>
                            </div>
                            {tagihan && (
                                <div className="text-slate-700">
                                    Total Tagihan: <strong>Rp {Number(tagihan.total_tagihan || 0).toLocaleString('id-ID')}</strong>
                                    {pembayaran && (
                                        <span className="ml-2 text-emerald-700">
                                            (Bukti: {pembayaran.nomor_bukti} • {pembayaran.metode_pembayaran} • {new Date(pembayaran.waktu_bayar).toLocaleString('id-ID')})
                                        </span>
                                    )}
                                </div>
                            )}
                            {servis.status_servis === 'Selesai Dikerjakan' && (!tagihan || tagihan.status_tagihan === 'belum_lunas') && (
                                <div className="text-amber-700 font-medium">
                                    Unit berstatus "Selesai Dikerjakan" — menunggu verifikasi/pelunasan di Kasir agar menjadi "Siap Diserahkan".
                                </div>
                            )}
                        </div>

                        {tagihan && !['lunas', 'tidak_ada_tagihan'].includes(tagihan.status_tagihan) && (
                            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-xs text-rose-800 font-semibold">
                                <AlertTriangle className="w-5 h-5 shrink-0" />
                                Tagihan servis berstatus "{tagihan.status_tagihan}". Pelunasan pembayaran wajib dilakukan di Kasir sebelum penyerahan unit.
                            </div>
                        )}

                        {!penyerahan ? (
                            <form onSubmit={handleSerahSubmit} className="space-y-3">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Penerima Unit</label>
                                        <input
                                            type="text"
                                            value={serahForm.nama_penerima}
                                            onChange={(e) => setSerahForm({ ...serahForm, nama_penerima: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal & Jam Serah Terima</label>
                                        <input
                                            type="datetime-local"
                                            value={serahForm.waktu_penyerahan}
                                            onChange={(e) => setSerahForm({ ...serahForm, waktu_penyerahan: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kelengkapan Dikembalikan</label>
                                        <input
                                            type="text"
                                            value={serahForm.kelengkapan_dikembalikan}
                                            onChange={(e) => setSerahForm({ ...serahForm, kelengkapan_dikembalikan: e.target.value })}
                                            placeholder="Unit + Charger + Tas"
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white text-black"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cakupan Garansi</label>
                                        <input
                                            type="text"
                                            value={serahForm.cakupan_garansi}
                                            onChange={(e) => setSerahForm({ ...serahForm, cakupan_garansi: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-black"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Label Durasi</label>
                                        <input
                                            type="text"
                                            value={serahForm.durasi_garansi}
                                            onChange={(e) => setSerahForm({ ...serahForm, durasi_garansi: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-black"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi (Hari)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={serahForm.durasi_hari}
                                            onChange={(e) => setSerahForm({ ...serahForm, durasi_hari: Number(e.target.value) })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-black"
                                        />
                                    </div>
                                </div>
                                <div className="text-xs text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg border border-indigo-200">
                                    Garansi sampai <strong>{previewAkhirGaransi}</strong>. Tanggal serah terima dihitung sebagai hari pertama.
                                </div>
                                <textarea
                                    value={serahForm.ketentuan_garansi}
                                    onChange={(e) => setSerahForm({ ...serahForm, ketentuan_garansi: e.target.value })}
                                    placeholder="Ketentuan garansi..."
                                    rows={2}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                />
                                <textarea
                                    value={serahForm.catatan_penyerahan}
                                    onChange={(e) => setSerahForm({ ...serahForm, catatan_penyerahan: e.target.value })}
                                    placeholder="Catatan serah terima unit..."
                                    rows={2}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                                />
                                <button
                                    type="submit"
                                    disabled={tagihan ? !latestQcPassed || !['lunas', 'tidak_ada_tagihan'].includes(tagihan.status_tagihan) : latest?.status_estimasi !== 'ditolak' || tindakans.length > 0}
                                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 text-white rounded-xl text-sm font-semibold"
                                >
                                    Konfirmasi Penyerahan Unit
                                </button>
                            </form>
                        ) : (
                            <div className="p-5 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2 text-sm">
                                <div className="font-bold text-indigo-900 flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Unit Telah Diserahkan ({penyerahan.id_penyerahan})
                                </div>
                                <div><strong>Penerima:</strong> {penyerahan.nama_penerima}</div>
                                <div><strong>Kelengkapan:</strong> {penyerahan.kelengkapan_dikembalikan || '-'}</div>
                                <div><strong>Garansi:</strong> {penyerahan.cakupan_garansi || '-'} ({penyerahan.durasi_garansi || '-'}, s/d {penyerahan.tanggal_akhir_garansi || '-'})</div>
                                <div className="text-xs text-indigo-700">{penyerahan.ketentuan_garansi}</div>
                            <div>{!penyerahan.tanggal_akhir_garansi ? 'Tidak ada garansi' : penyerahan.tanggal_akhir_garansi >= localDateTimeNow().slice(0, 10) ? 'Garansi aktif' : 'Garansi berakhir'}</div>
                            <button className="text-indigo-700" onClick={() => void unduhPdf('Bukti Penyerahan Unit', servis.nomor_servis, [
                                servis.nama_cabang, servis.nama_pelanggan, servis.jenis_perangkat, penyerahan.waktu_penyerahan,
                                'Penerima: ' + penyerahan.nama_penerima, 'Kelengkapan: ' + (penyerahan.kelengkapan_dikembalikan || '-'),
                                'Garansi: ' + (penyerahan.cakupan_garansi || '-'), 'Berlaku sampai: ' + (penyerahan.tanggal_akhir_garansi || '-'), penyerahan.ketentuan_garansi || '-',
                            ])}>Bukti penyerahan PDF</button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

ServisShow.layout = ({ servis }: Props) => ({
    breadcrumbs: [
        { title: 'AR Computer', href: '/dashboard' },
        { title: 'Servis', href: '/servis' },
        { title: servis.nomor_servis || servis.id_servis, href: `/servis/${servis.id_servis}` },
    ],
});
