import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, History } from 'lucide-react';
import { historyLink } from '@/components/owner-navigation';

const types = {
    pengajuan: 'Pengajuan kebutuhan',
    pembelian: 'Pesanan pembelian',
    transfer: 'Transfer barang',
    selisih: 'Selisih transfer',
    opname: 'Koreksi stok opname',
};
const decisions = {
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    sebagian: 'Disetujui sebagian',
    revisi: 'Diminta revisi',
    selesai: 'Diselesaikan',
};
type Entry = {
    id: number;
    jenis: keyof typeof types;
    keputusan: keyof typeof decisions;
    referensi: string;
    pelaku: string | null;
    waktu: string | null;
    catatan: string | null;
    arsip: boolean | number;
};
type Props = {
    riwayat: {
        data: Entry[];
        current_page: number;
        next_page_url: string | null;
        prev_page_url: string | null;
    };
    filters: { cari?: string; jenis?: string; keputusan?: string };
};
const field =
    'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';
const date = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
});

export default function RiwayatKeputusan({ riwayat, filters }: Props) {
    return (
        <div className="operational-page">
            <Head title={historyLink.title} />
            <header>
                <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
                >
                    <ArrowLeft size={16} />
                    Dashboard Pemilik
                </Link>
                <h1 className="mt-2 text-2xl font-bold">{historyLink.title}</h1>
                <p className="mt-1 text-sm text-slate-600">
                    Arsip berasal dari catatan lama. Tanggal, pelaku, atau
                    alasan yang tidak tersimpan ditandai di bawah.
                </p>
            </header>
            <form
                key={JSON.stringify(filters)}
                className="grid items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]"
                onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    router.get(historyLink.href, {
                        cari: String(data.get('cari')),
                        jenis: String(data.get('jenis')),
                        keputusan: String(data.get('keputusan')),
                    });
                }}
            >
                <label>
                    Nomor referensi
                    <input
                        name="cari"
                        maxLength={100}
                        placeholder="Cari nomor dokumen"
                        defaultValue={filters.cari ?? ''}
                        className={field}
                    />
                </label>
                <label>
                    Jenis
                    <select
                        name="jenis"
                        defaultValue={filters.jenis ?? ''}
                        className={field}
                    >
                        <option value="">Semua jenis</option>
                        {Object.entries(types).map(([id, text]) => (
                            <option key={id} value={id}>
                                {text}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Keputusan
                    <select
                        name="keputusan"
                        defaultValue={filters.keputusan ?? ''}
                        className={field}
                    >
                        <option value="">Semua keputusan</option>
                        {Object.entries(decisions).map(([id, text]) => (
                            <option key={id} value={id}>
                                {text}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="flex items-center gap-4">
                    <button className="rounded-xl bg-blue-700 px-5 py-2 text-white">
                        Terapkan
                    </button>
                    <Link href={historyLink.href} className="text-blue-700">
                        Atur ulang
                    </Link>
                </div>
            </form>
            <section className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {!riwayat.data.length && (
                    <p className="p-8 text-center text-sm text-slate-500">
                        <History className="mx-auto mb-3" />
                        Tidak ada keputusan yang ditemukan.
                    </p>
                )}
                {riwayat.data.map((row) => (
                    <article key={row.id} className="space-y-2 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-bold">
                                {types[row.jenis]} · {row.referensi}
                            </h2>
                            <span
                                className={
                                    'rounded-lg px-3 py-1 text-xs font-semibold ' +
                                    (row.keputusan === 'ditolak'
                                        ? 'bg-rose-50 text-rose-800'
                                        : row.keputusan === 'revisi' ||
                                            row.keputusan === 'sebagian'
                                          ? 'bg-amber-50 text-amber-800'
                                          : 'bg-emerald-50 text-emerald-800')
                                }
                            >
                                {decisions[row.keputusan]}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">
                            {row.arsip ? 'Arsip · ' : ''}
                            {row.waktu
                                ? date.format(
                                      new Date(row.waktu.replace(' ', 'T')),
                                  )
                                : 'Tanggal tidak tercatat'}{' '}
                            · {row.pelaku || 'Pelaku tidak tercatat'}
                        </p>
                        <p className="text-sm whitespace-pre-line text-slate-700">
                            {row.catatan || 'Tidak ada catatan keputusan.'}
                        </p>
                    </article>
                ))}
            </section>
            {(riwayat.prev_page_url || riwayat.next_page_url) && (
                <nav
                    aria-label="Halaman riwayat"
                    className="flex flex-wrap items-center justify-between gap-3 text-sm font-semibold"
                >
                    {riwayat.prev_page_url && (
                        <Link
                            href={riwayat.prev_page_url}
                            className="inline-flex items-center gap-1 text-blue-700"
                        >
                            <ArrowLeft size={16} />
                            Sebelumnya
                        </Link>
                    )}
                    <span>Halaman {riwayat.current_page}</span>
                    {riwayat.next_page_url && (
                        <Link
                            href={riwayat.next_page_url}
                            className="inline-flex items-center gap-1 text-blue-700"
                        >
                            Berikutnya
                            <ArrowRight size={16} />
                        </Link>
                    )}
                </nav>
            )}
        </div>
    );
}
RiwayatKeputusan.layout = {
    breadcrumbs: [
        { title: 'Dashboard Pemilik', href: '/dashboard' },
        historyLink,
    ],
};
