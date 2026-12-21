import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface Rack {
    id_lokasi: string;
    id_cabang: string;
    nama_cabang: string;
    nama_lokasi: string;
    kode_lokasi: string;
}

interface Product {
    id_barang: string;
    nama_barang: string;
    satuan?: string;
    persediaan_lokasi?: { id_lokasi: string; jumlah_stok: number }[];
}

export interface Distribution {
    rujukan_transaksi: string;
    created_at: string;
    nama_barang: string;
    lokasi_asal: string;
    lokasi_tujuan: string;
    jumlah: number;
    satuan: string;
}

interface Props {
    racks: Rack[];
    products: Product[];
    history: Distribution[];
    requestKey: string;
}

export function DistribusiInternal({
    racks,
    products,
    history,
    requestKey,
}: Props) {
    const branches = [
        ...new Map(racks.map((r) => [r.id_cabang, r.nama_cabang])).entries(),
    ];
    const [branch, setBranch] = useState(branches[0]?.[0] || '');
    const [productId, setProductId] = useState('');
    const [source, setSource] = useState('');
    const [target, setTarget] = useState('');
    const [qty, setQty] = useState(1);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const item = products.find((b) => b.id_barang === productId);
    const stock = (id: string) =>
        Number(
            item?.persediaan_lokasi?.find((row) => row.id_lokasi === id)
                ?.jumlah_stok || 0,
        );
    const locations = racks.filter((r) => r.id_cabang === branch);
    const from =
        locations.find((r) => r.id_lokasi === source) ||
        locations.find((r) => stock(r.id_lokasi) > 0);
    const to = locations.find((r) => r.id_lokasi === target && r !== from);
    const available = from ? stock(from.id_lokasi) : 0;
    const valid =
        item &&
        from &&
        to &&
        Number.isInteger(qty) &&
        qty > 0 &&
        qty <= available;
    const input =
        'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal';
    function reset() {
        setSource('');
        setTarget('');
        setQty(1);
        setMessage('');
    }

    return (
        <div className="space-y-5 text-sm">
            <form
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                onSubmit={(event) => {
                    event.preventDefault();

                    if (!valid || busy) {
                        return;
                    }

                    setBusy(true);
                    const result =
                        qty +
                        ' ' +
                        (item.satuan || 'unit') +
                        ' ' +
                        item.nama_barang +
                        ' dipindahkan dari ' +
                        from.kode_lokasi +
                        ' ke ' +
                        to.kode_lokasi +
                        '.';
                    router.post(
                        '/stok/distribusi',
                        {
                            key: requestKey,
                            id_barang: productId,
                            asal: from.id_lokasi,
                            tujuan: to.id_lokasi,
                            jumlah: qty,
                        },
                        {
                            preserveScroll: true,
                            onError: (errors) =>
                                setMessage(String(Object.values(errors)[0])),
                            onSuccess: () => {
                                reset();
                                setMessage(result);
                            },
                            onFinish: () => setBusy(false),
                        },
                    );
                }}
            >
                <div>
                    <h2 className="text-lg font-bold">Distribusi Internal</h2>
                    <p className="mt-1 text-slate-600">
                        Pindahkan barang antar lokasi dalam satu cabang. Total
                        stok cabang tetap sama.
                    </p>
                </div>
                <fieldset
                    disabled={busy}
                    className="grid gap-4 text-xs font-semibold sm:grid-cols-2"
                    onChange={() => setMessage('')}
                >
                    <label>
                        Cabang
                        <select
                            className={input}
                            value={branch}
                            onChange={(e) => {
                                setBranch(e.target.value);
                                reset();
                            }}
                        >
                            {branches.map(([id, name]) => (
                                <option key={id} value={id}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Barang
                        <select
                            className={input}
                            required
                            value={productId}
                            onChange={(e) => {
                                setProductId(e.target.value);
                                reset();
                            }}
                        >
                            <option value="">Pilih barang</option>
                            {products.map((b) => (
                                <option key={b.id_barang} value={b.id_barang}>
                                    {b.nama_barang} ({b.id_barang})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Lokasi asal
                        <select
                            className={input}
                            disabled={!item}
                            required
                            value={from?.id_lokasi || ''}
                            onChange={(e) => {
                                reset();
                                setSource(e.target.value);
                            }}
                        >
                            <option value="">
                                {item
                                    ? 'Stok cabang kosong'
                                    : 'Pilih barang dahulu'}
                            </option>
                            {locations.map((r) => (
                                <option
                                    key={r.id_lokasi}
                                    value={r.id_lokasi}
                                    disabled={!stock(r.id_lokasi)}
                                >
                                    {r.kode_lokasi} - {r.nama_lokasi} (
                                    {stock(r.id_lokasi)})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Lokasi tujuan
                        <select
                            className={input}
                            disabled={!from}
                            required
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                        >
                            <option value="">Pilih tujuan</option>
                            {locations
                                .filter((r) => r !== from)
                                .map((r) => (
                                    <option
                                        key={r.id_lokasi}
                                        value={r.id_lokasi}
                                    >
                                        {r.kode_lokasi} - {r.nama_lokasi} (
                                        {stock(r.id_lokasi)})
                                    </option>
                                ))}
                        </select>
                    </label>
                    <label>
                        Jumlah {item && '(' + (item.satuan || 'unit') + ')'}
                        <input
                            type="number"
                            min={1}
                            max={available}
                            disabled={!from}
                            required
                            className={input}
                            value={qty || ''}
                            onChange={(e) => setQty(Number(e.target.value))}
                        />
                    </label>
                    <div className="self-end">
                        <button
                            disabled={!valid || busy}
                            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {busy ? 'Menyimpan...' : 'Pindahkan Stok'}
                        </button>
                    </div>
                </fieldset>
                {valid && (
                    <p className="rounded-lg bg-blue-50 p-3 text-blue-900">
                        Saldo setelah distribusi &middot; {from.kode_lokasi}{' '}
                        {available - qty} {item.satuan} &middot;{' '}
                        {to.kode_lokasi} {stock(to.id_lokasi) + qty}{' '}
                        {item.satuan}
                    </p>
                )}
                {message && (
                    <p role="status" className="rounded-lg bg-slate-100 p-3">
                        {message}
                    </p>
                )}
            </form>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap justify-between gap-2">
                    <h2 className="font-bold">Riwayat distribusi terbaru</h2>
                    <Link
                        href="/mutasi-stok?jenis=Distribusi%20Keluar"
                        className="text-blue-700"
                    >
                        Lihat mutasi
                    </Link>
                </div>
                {!history.length && (
                    <p className="pt-4 text-slate-500">
                        Belum ada distribusi internal.
                    </p>
                )}
                {history.map((row) => (
                    <div
                        key={row.rujukan_transaksi}
                        className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3"
                    >
                        <div>
                            <strong>{row.nama_barang}</strong>
                            <p className="text-xs text-slate-500">
                                {row.created_at}
                            </p>
                        </div>
                        <span>
                            {row.lokasi_asal} &rarr; {row.lokasi_tujuan}
                        </span>
                        <strong>
                            {Math.abs(row.jumlah)} {row.satuan}
                        </strong>
                    </div>
                ))}
            </section>
        </div>
    );
}
