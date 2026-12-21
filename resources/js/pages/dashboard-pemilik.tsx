import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    ClipboardCheck,
    FileCheck2,
    PackageSearch,
    Repeat,
} from 'lucide-react';
import { historyLink, ownerTools } from '@/components/owner-navigation';

const queues = [
    {
        tab: 'pengajuan',
        title: 'Pengajuan kebutuhan',
        path: 'pengadaan',
        icon: PackageSearch,
    },
    {
        tab: 'persetujuan',
        title: 'Pesanan pembelian',
        path: 'pengadaan',
        icon: FileCheck2,
    },
    {
        tab: 'transfer',
        title: 'Transfer dan selisih',
        path: 'stok',
        icon: Repeat,
    },
    {
        tab: 'opname',
        title: 'Koreksi stok opname',
        path: 'stok',
        icon: ClipboardCheck,
    },
] as const;

type Props = {
    periode: string;
    analisis: Analysis;
    cabang: {
        selisih: number;
        nama: string;
        omzet: number;
        transaksi: number;
    }[];
    aset: number;
    kritis: number;
    keputusan: Record<(typeof queues)[number]['tab'], number>;
};

const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

export default function DashboardPemilik({
    periode,
    analisis,
    cabang,
    aset,
    kritis,
    keputusan,
}: Props) {
    const omzet = cabang.reduce((sum, row) => sum + row.omzet, 0);
    const transaksi = cabang.reduce((sum, row) => sum + row.transaksi, 0);
    const pending = queues.filter(({ tab }) => keputusan[tab] > 0);
    const total = pending.reduce((sum, { tab }) => sum + keputusan[tab], 0);

    return (
        <div className="operational-page">
            <Head title="Dashboard Pemilik" />
            <header>
                <p className="text-sm font-semibold text-blue-700">
                    Pemilik · Semua cabang aktif
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                    Ringkasan usaha
                </h1>
            </header>
            <div className="grid gap-4 lg:grid-cols-3">
                {[
                    [
                        'Omzet bulan ini',
                        rupiah.format(omzet),
                        transaksi + ' transaksi selesai · ' + periode,
                    ],
                    [
                        'Nilai persediaan',
                        rupiah.format(aset),
                        'Stok saat ini berdasarkan harga beli',
                    ],
                    [
                        'Stok menipis',
                        kritis,
                        'Barang pada atau di bawah batas minimum, dihitung per cabang',
                    ],
                ].map(([label, value, hint]) => (
                    <section
                        key={label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs first:border-blue-700 first:bg-blue-700 first:text-white"
                    >
                        <h2 className="text-sm font-medium">{label}</h2>
                        <p className="my-2 text-2xl font-bold tabular-nums">
                            {value}
                        </p>
                        <p className="text-sm opacity-80">{hint}</p>
                    </section>
                ))}
            </div>
            {analisis.prioritas && (
                <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
                    <h2 className="font-bold">Prioritas pengisian stok</h2>
                    <p>
                        {analisis.prioritas.barang} di{' '}
                        {analisis.prioritas.cabang} terjual{' '}
                        {analisis.prioritas.unit} unit bulan ini. Stok tersisa{' '}
                        {analisis.prioritas.stok} unit dengan batas minimum{' '}
                        {analisis.prioritas.batas} unit. Periksa ketersediaan di
                        cabang lain sebelum memesan.
                    </p>
                </aside>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="mb-4 text-lg font-bold">
                        Menunggu keputusan ({total})
                    </h2>
                    <Link
                        href={historyLink.href}
                        className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline"
                    >
                        <historyLink.icon size={17} />
                        {historyLink.title}
                        <ArrowRight size={15} />
                    </Link>
                    {!total && (
                        <p className="flex items-center gap-2 text-sm text-emerald-700">
                            <CheckCircle2 size={18} /> Semua pengajuan sudah
                            ditinjau.
                        </p>
                    )}
                    {pending.map(({ tab, path, title, icon: Icon }) => (
                        <Link
                            key={tab}
                            href={'/' + path + '?tab=' + tab}
                            className="flex items-center gap-3 border-t border-slate-100 py-4 text-sm font-semibold hover:text-blue-700"
                        >
                            <Icon
                                size={19}
                                className="shrink-0 text-blue-700"
                            />
                            {title}
                            <span className="ml-auto rounded-lg bg-amber-50 px-3 py-1 text-amber-800">
                                {keputusan[tab]}
                            </span>
                            <ArrowRight size={16} />
                        </Link>
                    ))}
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Omzet per cabang</h2>
                    <p className="text-sm text-slate-500">
                        {periode} · Persentase dari total omzet
                    </p>
                    {cabang.map(
                        ({
                            nama,
                            omzet: nilai,
                            transaksi: jumlah,
                            selisih,
                        }) => {
                            const share = omzet ? (nilai / omzet) * 100 : 0;

                            return (
                                <div key={nama} className="mt-5 text-sm">
                                    <div className="flex flex-wrap justify-between gap-1 font-semibold">
                                        <span>{nama}</span>
                                        {rupiah.format(nilai)}
                                    </div>
                                    <div className="my-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-blue-600"
                                            style={{ width: share + '%' }}
                                        />
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        {jumlah} transaksi ·{' '}
                                        {share.toLocaleString('id-ID', {
                                            maximumFractionDigits: 1,
                                        })}
                                        % ·{' '}
                                        {selisih === 0
                                            ? 'Tidak berubah'
                                            : (selisih > 0
                                                  ? 'Naik '
                                                  : 'Turun ') +
                                              rupiah.format(Math.abs(selisih))}
                                    </p>
                                </div>
                            );
                        },
                    )}
                    <p className="mt-4 text-xs text-slate-500">
                        Perubahan omzet · {analisis.pembanding}
                    </p>
                    {!cabang.length && (
                        <p className="mt-4 text-sm">Belum ada cabang aktif.</p>
                    )}
                </section>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
                {ownerTools.map((group) => (
                    <section key={group.title} className={panel}>
                        <h2 className="mb-3 text-lg font-bold">
                            {group.title}
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {group.items.map(({ title, href, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100"
                                >
                                    <Icon size={17} />
                                    {title}
                                </Link>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
            <BusinessAnalysis
                data={analisis}
                aset={aset}
                omzet={omzet}
                transaksi={transaksi}
            />
        </div>
    );
}

DashboardPemilik.layout = {
    breadcrumbs: [{ title: 'Dashboard Pemilik', href: '/dashboard' }],
};

type Sales = { omzet: number; transaksi: number };
type Analysis = {
    tanggal: string;
    tren: { bulan: string; omzet: number }[];
    pembanding: string;
    kini: Sales;
    lalu: Sales;
    pelanggan: number;
    berulang: number;
    unit: number;
    terlaris: { nama: string; unit: number }[];
    servis: number;
    selesai: number;
    prioritas: {
        barang: string;
        cabang: string;
        stok: number | string;
        batas: number | string;
        unit: number | string;
    } | null;
    tanpaPenjualan: number;
};

const panel = 'rounded-2xl border border-slate-200 bg-white p-5';
const percent = (value: number, total: number) =>
    total
        ? (value / total).toLocaleString('id-ID', {
              style: 'percent',
              maximumFractionDigits: 1,
          })
        : '—';

function change(value: number, previous: number) {
    if (!previous) {
        return value ? 'Belum ada nilai pembanding' : 'Belum ada aktivitas';
    }

    if (value === previous) {
        return 'Tetap';
    }

    return (
        (value > previous ? 'Naik ' : 'Turun ') +
        percent(Math.abs(value - previous), previous)
    );
}

function BusinessAnalysis({
    data,
    aset,
    omzet,
    transaksi,
}: { data: Analysis; aset: number } & Sales) {
    const { kini, lalu } = data;
    const maximum = Math.max(1, ...data.tren.map((row) => row.omzet));
    const average = (sales: Sales) =>
        sales.transaksi ? sales.omzet / sales.transaksi : 0;
    const difference = kini.omzet - lalu.omzet;
    const factors = [
        ['Omzet', change(kini.omzet, lalu.omzet)],
        ['Jumlah transaksi', change(kini.transaksi, lalu.transaksi)],
        [
            'Belanja per transaksi',
            kini.transaksi && lalu.transaksi
                ? change(average(kini), average(lalu))
                : 'Belum bisa dibandingkan',
        ],
    ];
    const insights = [
        [
            'Rata-rata belanja',
            transaksi ? rupiah.format(omzet / transaksi) : '—',
            transaksi
                ? 'Nilai bersih per transaksi selesai bulan ini, setelah diskon.'
                : 'Belum ada transaksi selesai bulan ini.',
        ],
        [
            'Pelanggan berulang',
            percent(data.berulang, data.pelanggan),
            data.pelanggan
                ? data.berulang +
                  ' dari ' +
                  data.pelanggan +
                  ' pelanggan terdaftar berbelanja lebih dari sekali bulan ini.'
                : 'Belum ada pembelian dengan identitas pelanggan bulan ini.',
        ],
        [
            'Penyelesaian servis',
            percent(data.selesai, data.servis),
            data.servis
                ? data.selesai +
                  ' dari ' +
                  data.servis +
                  ' servis yang masuk bulan ini sudah selesai dikerjakan atau diserahkan.'
                : 'Belum ada servis masuk bulan ini.',
        ],
        [
            'Stok tanpa penjualan',
            rupiah.format(data.tanpaPenjualan),
            aset
                ? percent(data.tanpaPenjualan, aset) +
                  ' dari nilai stok belum terjual di cabang terkait dalam 30 hari terakhir. Termasuk barang baru.'
                : 'Belum ada nilai persediaan tercatat.',
        ],
    ];

    return (
        <>
            <section className={panel}>
                <h2 className="text-lg font-bold">Perubahan penjualan</h2>
                <p className="mt-1 text-sm text-slate-500">{data.pembanding}</p>
                <p className="mt-4 text-base font-semibold text-blue-800">
                    {!kini.transaksi && !lalu.transaksi
                        ? 'Belum ada penjualan pada kedua periode.'
                        : difference === 0
                          ? 'Omzet sama dengan periode sebelumnya.'
                          : 'Omzet ' +
                            (difference > 0 ? 'bertambah ' : 'berkurang ') +
                            rupiah.format(Math.abs(difference)) +
                            ' dibanding periode sebelumnya.'}
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {factors.map(([label, value]) => (
                        <div className="rounded-xl bg-slate-50 p-3" key={label}>
                            <p className="text-sm text-slate-600">{label}</p>
                            <p className="mt-1 font-bold">{value}</p>
                        </div>
                    ))}
                </div>
            </section>
            <div className="grid gap-5 lg:grid-cols-2">
                <section className={panel}>
                    <h2 className="text-lg font-bold">Tren omzet enam bulan</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Bulan terakhir dihitung sampai {data.tanggal}.
                    </p>
                    <div className="mt-5 space-y-4">
                        {data.tren.map((row, index) => (
                            <div
                                key={row.bulan}
                                className="flex items-center gap-3 text-xs tabular-nums sm:text-sm"
                            >
                                <span className="w-14 shrink-0">
                                    {row.bulan}
                                </span>
                                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className={
                                            index === data.tren.length - 1
                                                ? 'h-full rounded-full bg-blue-700'
                                                : 'h-full rounded-full bg-blue-300'
                                        }
                                        style={{
                                            width:
                                                (row.omzet / maximum) * 100 +
                                                '%',
                                        }}
                                    />
                                </div>
                                <span className="max-w-[48%] font-semibold">
                                    {rupiah.format(row.omzet)}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
                <section className={panel}>
                    <h2 className="text-lg font-bold">
                        Produk terlaris bulan ini
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Kontribusi terhadap {data.unit.toLocaleString('id-ID')}{' '}
                        unit terjual.
                    </p>
                    {data.terlaris.map((item, index) => (
                        <div key={index} className="mt-4">
                            <div className="flex flex-wrap justify-between gap-2 text-sm">
                                <strong>{item.nama}</strong>
                                <span>
                                    {item.unit} unit ·{' '}
                                    {percent(item.unit, data.unit)}
                                </span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className="h-full rounded-full bg-teal-600"
                                    style={{
                                        width:
                                            (item.unit / (data.unit || 1)) *
                                                100 +
                                            '%',
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                    {!data.unit && (
                        <p className="mt-5 text-sm">
                            Belum ada barang terjual.
                        </p>
                    )}
                </section>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {insights.map(([title, value, text]) => (
                    <section key={title} className={panel}>
                        <h2 className="text-sm font-semibold">{title}</h2>
                        <p className="my-2 text-xl font-bold text-blue-800">
                            {value}
                        </p>
                        <p className="text-sm leading-relaxed text-slate-600">
                            {text}
                        </p>
                    </section>
                ))}
            </div>
        </>
    );
}
