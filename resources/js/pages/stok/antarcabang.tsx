import { Head, router, usePoll } from '@inertiajs/react';
import { RefreshCw, Search } from 'lucide-react';
import { useState } from 'react';

const warna = {
    Tersedia: 'bg-emerald-50 text-emerald-800',
    Menipis: 'bg-amber-50 text-amber-800',
    Habis: 'bg-red-50 text-red-800',
};
type Barang = {
    id_barang: string;
    nama_barang: string;
    barcode: string | null;
    merek: string | null;
    tipe: string | null;
    spesifikasi: string | null;
    satuan: string;
    nama_kategori: string | null;
    stok: { jumlah: number; status: keyof typeof warna }[];
};
type Props = {
    barang: Barang[];
    cabang: { id_toko: string; nama_toko: string }[];
    cabangKerja: string | null;
    diperbarui: string;
};

export default function Antarcabang({
    barang,
    cabang,
    cabangKerja,
    diperbarui,
}: Props) {
    const [cari, setCari] = useState('');
    const [kategori, setKategori] = useState('');
    const [lokasi, setLokasi] = useState('');
    const [status, setStatus] = useState('');
    const [limit, setLimit] = useState(30);
    const [gagal, setGagal] = useState(false);
    const reload = {
        only: ['barang', 'cabang', 'cabangKerja', 'diperbarui'],
        onSuccess: () => setGagal(false),
        onError: () => setGagal(true),
        onNetworkError: () => setGagal(true),
        onHttpException: () => setGagal(true),
    };
    usePoll(30000, reload);
    const kolom = cabang
        .map((c, i) => ({ ...c, i }))
        .filter((c) => !lokasi || String(c.id_toko) === lokasi);
    const kategoriList = [
        ...new Set(barang.map((b) => b.nama_kategori).filter(Boolean)),
    ].sort();
    const kata = cari.trim().toLowerCase().split(/\s+/);
    const hasil = barang.filter((b) => {
        if (kategori && b.nama_kategori !== kategori) {
return false;
}

        if (status && !kolom.some((c) => b.stok[c.i].status === status)) {
return false;
}

        const teks = [
            b.id_barang,
            b.barcode,
            b.nama_barang,
            b.merek,
            b.tipe,
            b.spesifikasi,
        ]
            .join(' ')
            .toLowerCase();

        return kata.every((k) => teks.includes(k));
    });
    const field =
        'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm min-w-0';

    return (
        <main className="min-w-0 space-y-5 bg-slate-50 p-4 text-slate-900 md:p-7">
            <Head title="Cek Stok Antarcabang" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Cek Stok Antarcabang
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Data pukul {diperbarui} WIB · Diperbarui setiap 30 detik
                    </p>
                </div>
                <button
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    onClick={() => router.reload(reload)}
                >
                    <RefreshCw size={16} /> Perbarui
                </button>
            </header>
            {gagal && (
                <p role="alert" className="rounded-lg bg-amber-100 p-3">
                    Pembaruan gagal. Data terakhir masih ditampilkan. Tekan
                    Perbarui untuk mencoba lagi.
                </p>
            )}
            <div
                className="grid gap-2 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]"
                onChange={() => setLimit(30)}
            >
                <label className="relative">
                    <Search
                        size={17}
                        className="absolute top-3 left-3 text-slate-400"
                    />
                    <input
                        type="search"
                        aria-label="Cari barang"
                        placeholder="Kode, nama, merek, spesifikasi…"
                        className={field + ' w-full pl-10'}
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                    />
                </label>
                <select
                    className={field}
                    aria-label="Kategori"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                >
                    <option value="">Semua kategori</option>
                    {kategoriList.map((k) => (
                        <option key={k}>{k}</option>
                    ))}
                </select>
                <select
                    className={field}
                    aria-label="Cabang"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                >
                    <option value="">Semua cabang</option>
                    {cabang.map((c) => (
                        <option key={c.id_toko} value={c.id_toko}>
                            {c.nama_toko}
                        </option>
                    ))}
                </select>
                <select
                    className={field}
                    aria-label="Status stok"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                >
                    <option value="">Semua status</option>
                    {Object.keys(warna).map((s) => (
                        <option key={s}>{s}</option>
                    ))}
                </select>
            </div>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 p-4 text-sm">
                    <strong>{hasil.length} barang</strong>
                    <span className="text-slate-600">
                        {status && !lokasi
                            ? 'Status cocok di minimal satu cabang.'
                            : 'Menipis berarti stok positif hingga batas minimum cabang.'}
                    </span>
                </div>
                {!kolom.length ? (
                    <p className="p-6">
                        Cabang tidak tersedia. Periksa filter cabang.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-center text-sm">
                            <thead className="bg-slate-50 text-slate-600">
                                <tr>
                                    <th className="p-4 text-left">Barang</th>
                                    {kolom.map((c) => (
                                        <th className="p-4" key={c.id_toko}>
                                            {c.nama_toko}
                                            {c.id_toko === cabangKerja && (
                                                <span className="block text-xs text-blue-700">
                                                    Cabang Anda
                                                </span>
                                            )}
                                        </th>
                                    ))}
                                    {kolom.length > 1 && (
                                        <th className="p-4">Total</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {hasil.slice(0, limit).map((b) => (
                                    <tr
                                        key={b.id_barang}
                                        className="hover:bg-blue-50/40"
                                    >
                                        <td className="max-w-sm min-w-48 p-4 text-left">
                                            <div className="font-semibold">
                                                {b.nama_barang} ({b.satuan})
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {[
                                                    b.id_barang,
                                                    b.merek,
                                                    b.tipe,
                                                    b.spesifikasi,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </div>
                                        </td>
                                        {kolom.map((c) => {
                                            const s = b.stok[c.i];

                                            return (
                                                <td
                                                    key={c.id_toko}
                                                    className="p-3"
                                                >
                                                    <strong className="block text-base tabular-nums">
                                                        {s.jumlah}
                                                    </strong>
                                                    <span
                                                        className={
                                                            'rounded-full px-2 py-1 text-xs ' +
                                                            warna[s.status]
                                                        }
                                                    >
                                                        {s.status}
                                                    </span>
                                                </td>
                                            );
                                        })}
                                        {kolom.length > 1 && (
                                            <td className="p-4 text-base font-bold tabular-nums">
                                                {b.stok.reduce(
                                                    (n, s) => n + s.jumlah,
                                                    0,
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {!hasil.length && (
                            <p className="p-8 text-center text-slate-500">
                                Tidak ada barang yang cocok. Coba ubah pencarian
                                atau filter.
                            </p>
                        )}
                        {hasil.length > limit && (
                            <button
                                className="w-full border-t p-3 font-medium text-blue-700"
                                onClick={() => setLimit(limit + 30)}
                            >
                                Tampilkan lebih banyak
                            </button>
                        )}
                    </div>
                )}
            </section>
        </main>
    );
}
