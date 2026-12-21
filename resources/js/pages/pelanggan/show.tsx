import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';

type Device = {
    id_perangkat: string;
    jenis_perangkat: string;
    merek: string | null;
    tipe: string | null;
    nomor_seri: string | null;
};
type Props = {
    profile: {
        id_pelanggan: string;
        nama_pelanggan: string;
        no_hp: string | null;
        email: string | null;
        alamat: string | null;
    };
    devices: Device[];
    sales: {
        id_penjualan: string;
        nomor_transaksi: string | null;
        tanggal_penjualan: string;
        nama_toko: string;
        total_bayar: number;
        status_transaksi: string;
        status_pembayaran: string;
        items: { id_barang: string; nama_barang: string; jumlah: number }[];
    }[];
    services: {
        id_servis: string;
        nomor_servis: string | null;
        id_perangkat: string;
        nama_toko: string;
        tanggal_servis: string;
        keluhan: string;
        status_servis: string;
        total_tagihan: number | null;
    }[];
    canOpenService: boolean;
    branchOnly: boolean;
};
const money = (value: number) => 'Rp ' + Number(value).toLocaleString('id-ID');
const date = (value: string) =>
    value?.slice(0, 10).split('-').reverse().join('/') || '—';
const deviceName = (d?: Device) =>
    d
        ? [d.jenis_perangkat, d.merek, d.tipe].filter(Boolean).join(' ')
        : 'Perangkat belum tercatat';
const card =
    'space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm';
export default function DetailPelanggan({
    profile,
    devices,
    sales,
    services,
    canOpenService,
    branchOnly,
}: Props) {
    const [tab, setTab] = useState(0);
    const tabs = [
        'Profil',
        'Perangkat (' + devices.length + ')',
        'Riwayat Pembelian (' + sales.length + ')',
        'Riwayat Servis (' + services.length + ')',
    ];
    const fields = [
        ['Nomor HP', profile.no_hp],
        ['Email', profile.email],
        ['Alamat', profile.alamat],
    ];

    return (
        <div className="min-w-0 space-y-5 bg-slate-50 p-4 text-sm text-slate-800 md:p-7">
            <Head title={'Detail Pelanggan · ' + profile.nama_pelanggan} />
            <Link
                href="/pelanggan"
                className="inline-flex items-center gap-2 text-blue-700"
            >
                <ArrowLeft size={16} />
                Data Pelanggan
            </Link>
            <header>
                <p className="font-mono text-xs text-slate-500">
                    {profile.id_pelanggan}
                </p>
                <h1 className="my-1 text-2xl font-bold">
                    {profile.nama_pelanggan}
                </h1>
                <p className="text-slate-600">
                    Riwayat transaksi{' '}
                    {branchOnly ? 'cabang Anda' : 'semua cabang'}
                </p>
            </header>
            <nav aria-label="Detail pelanggan" className="flex flex-wrap gap-2">
                {tabs.map((label, i) => (
                    <button
                        key={label}
                        aria-pressed={tab === i}
                        className={
                            'rounded-lg px-4 py-2 font-semibold ' +
                            (tab === i
                                ? 'bg-blue-600 text-white'
                                : 'border bg-white hover:bg-blue-50')
                        }
                        onClick={() => setTab(i)}
                    >
                        {label}
                    </button>
                ))}
            </nav>
            {tab === 0 && (
                <dl className={card}>
                    {fields.map(([key, value]) => (
                        <div
                            key={key}
                            className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]"
                        >
                            <dt className="text-slate-500">{key}</dt>
                            <dd className="font-medium break-words">
                                {value || 'Belum diisi'}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
            {tab === 1 &&
                devices.map((d) => (
                    <article key={d.id_perangkat} className={card}>
                        <h2 className="font-bold">{deviceName(d)}</h2>
                        <p>Nomor seri · {d.nomor_seri || 'Belum diisi'}</p>
                    </article>
                ))}
            {tab === 2 &&
                sales.map((s) => (
                    <article className={card} key={s.id_penjualan}>
                        <p className="text-xs text-slate-500">
                            {date(s.tanggal_penjualan)} · {s.nama_toko} ·{' '}
                            {s.nomor_transaksi || s.id_penjualan}
                        </p>
                        <ul>
                            {s.items.map((item, i) => (
                                <li key={i}>
                                    {item.jumlah} ×{' '}
                                    {item.nama_barang || item.id_barang}
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap justify-between gap-2 border-t pt-3">
                            <strong>{money(s.total_bayar)}</strong>
                            <span>
                                {[s.status_transaksi, s.status_pembayaran]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </span>
                        </div>
                    </article>
                ))}
            {tab === 3 &&
                services.map((s) => (
                    <article className={card} key={s.id_servis}>
                        <p className="text-xs text-slate-500">
                            {date(s.tanggal_servis)} · {s.nama_toko} ·{' '}
                            {s.nomor_servis || s.id_servis}
                        </p>
                        <h2 className="font-bold">
                            {deviceName(
                                devices.find(
                                    (d) => d.id_perangkat === s.id_perangkat,
                                ),
                            )}
                        </h2>
                        <p className="break-words whitespace-pre-wrap">
                            <strong>Keluhan · </strong>
                            {s.keluhan || 'Belum dicatat'}
                        </p>
                        <div className="flex flex-wrap justify-between gap-2 border-t pt-3">
                            <span className="font-semibold text-blue-800">
                                {s.status_servis?.replaceAll('_', ' ')}
                            </span>
                            <strong>
                                {s.total_tagihan == null
                                    ? 'Belum ada tagihan'
                                    : money(s.total_tagihan)}
                            </strong>
                            {canOpenService && (
                                <Link
                                    className="text-blue-700 underline"
                                    href={
                                        '/servis/' +
                                        encodeURIComponent(s.id_servis)
                                    }
                                >
                                    Detail servis
                                </Link>
                            )}
                        </div>
                    </article>
                ))}
            {tab > 0 &&
                ![0, devices.length, sales.length, services.length][tab] && (
                    <p className={card}>
                        {
                            [
                                '',
                                'Belum ada perangkat terdaftar.',
                                'Belum ada pembelian atas nama pelanggan ini.',
                                'Belum ada riwayat servis.',
                            ][tab]
                        }
                    </p>
                )}
        </div>
    );
}
