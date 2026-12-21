import { router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';

type Part = {
    id_barang: string;
    nama_barang: string;
    total_stok: number;
    stok_cabang: { nama: string; jumlah: number }[];
};
type Line = {
    id_detail_estimasi: string;
    id_barang: string;
    uraian: string;
    jumlah: number;
};
type Order = {
    id_barang: string;
    id_baris_pengajuan: string;
    nomor_pengajuan: string;
    terkait_servis: number;
    jumlah_diminta: number;
    id_transfer: string | null;
};
type Transfer = { id_barang: string; id_transfer: string; status: string };
type Props = {
    service: string;
    estimated: boolean;
    pending: boolean;
    lines: Line[];
    parts: Part[];
    orders: Order[];
    transfers: Transfer[];
};
export function KebutuhanServis({
    service,
    estimated,
    pending,
    lines,
    parts,
    orders,
    transfers,
}: Props) {
    const [choice, setChoice] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const line = lines.find((l) => l.id_detail_estimasi === choice) ?? lines[0];
    const item = estimated ? line?.id_barang : choice;
    const part = parts.find((p) => p.id_barang === item);
    const candidates = orders.filter((o) => o.id_barang === item);
    const linked = candidates.find((o) => Number(o.terkait_servis) === 1);
    const field =
        'mt-1 block w-full min-w-0 rounded-lg border bg-white p-2 text-sm disabled:bg-slate-100';

    if (pending) {
        return (
            <p className="text-sm text-amber-800">
                Tunggu persetujuan estimasi terbaru untuk mencatat kebutuhan.
            </p>
        );
}

    if (estimated && !line) {
        return (
            <p className="text-sm text-slate-600">
                Tidak ada rincian sparepart yang belum dicatat pada estimasi
                ini.
            </p>
        );
}

    return (
        <div className="space-y-3 rounded-xl border bg-slate-50 p-4 text-xs">
            <label className="block font-semibold">
                {estimated ? 'Sparepart dari estimasi disetujui' : 'Barang'}
                <select
                    className={field}
                    value={estimated ? line?.id_detail_estimasi : choice}
                    onChange={(e) => {
                        setChoice(e.target.value);
                        setError('');
                    }}
                >
                    {estimated ? (
                        lines.map((l) => (
                            <option
                                key={l.id_detail_estimasi}
                                value={l.id_detail_estimasi}
                            >
                                {l.uraian} × {l.jumlah}
                            </option>
                        ))
                    ) : (
                        <>
                            <option value="">Pilih barang</option>
                            {parts.map((p) => (
                                <option key={p.id_barang} value={p.id_barang}>
                                    {p.nama_barang}
                                </option>
                            ))}
                        </>
                    )}
                </select>
            </label>
            {part && (
                <KebutuhanForm
                    key={
                        (line?.id_detail_estimasi ?? item) +
                        ':' +
                        (linked?.id_baris_pengajuan ?? '')
                    }
                    {...{
                        part,
                        line,
                        linked,
                        candidates,
                        field,
                        transfers,
                        busy,
                    }}
                    send={(data, ajukan) => {
                        if (busy) {
                            return;
                        }

                        setBusy(true);
                        setError('');
                        router.post(
                            '/servis/' +
                                encodeURIComponent(service) +
                                '/kebutuhan-sparepart',
                            { ...data, ajukan },
                            {
                                onError: (messages) =>
                                    setError(Object.values(messages).join(' ')),
                                onSuccess: () => {
                                    toast.success(
                                        ajukan
                                            ? 'Kebutuhan dicatat dan pengajuan dikirim.'
                                            : 'Kebutuhan sparepart dicatat.',
                                    );
                                    setChoice('');
                                },
                                onFinish: () => setBusy(false),
                            },
                        );
                    }}
                />
            )}
            {item && !part && (
                <p role="alert">Barang tidak aktif. Periksa katalog.</p>
            )}
            {error && (
                <p className="text-red-700" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
function KebutuhanForm({
    part,
    line,
    linked,
    candidates,
    field,
    transfers,
    busy,
    send,
}: {
    part: Part;
    line?: Line;
    linked?: Order;
    candidates: Order[];
    field: string;
    transfers: Transfer[];
    busy: boolean;
    send: (data: Record<string, string | number>, ajukan: boolean) => void;
}) {
    const [qty, setQty] = useState(Number(line?.jumlah ?? 1));
    const [approved, setApproved] = useState(qty);
    const [order, setOrder] = useState(linked?.id_baris_pengajuan ?? '');
    const [transfer, setTransfer] = useState('');
    const missing = Math.max(0, approved - part.total_stok);
    const invalid =
        busy ||
        qty < 1 ||
        approved < 1 ||
        approved > qty ||
        !Number.isInteger(qty) ||
        !Number.isInteger(approved);
    function submit(ajukan: boolean) {
        if (invalid) {
            return;
        }

        send(
            {
                id_barang: part.id_barang,
                id_detail_estimasi: line?.id_detail_estimasi ?? '',
                jumlah_dibutuhkan: qty,
                jumlah_disetujui: approved,
                id_transfer: transfer,
                id_baris_pengajuan: order,
            },
            ajukan,
        );
    }

    return (
        <>
            <div className="rounded-lg border bg-white p-3">
                <strong>{part.nama_barang}</strong>
                {part.stok_cabang.map((c) => (
                    <div key={c.nama} className="mt-1 flex justify-between">
                        <span>{c.nama}</span>
                        <b>{c.jumlah} unit</b>
                    </div>
                ))}
                <p
                    className={
                        missing ? 'mt-2 text-amber-800' : 'mt-2 text-green-800'
                    }
                >
                    Stok lokal {part.total_stok} unit ·{' '}
                    {missing ? 'Kurang ' + missing + ' unit' : 'Stok cukup'}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <label>
                    Jumlah dibutuhkan
                    <input
                        type="number"
                        min={1}
                        disabled={!!line}
                        value={qty}
                        className={field}
                        onChange={(e) => {
                            setQty(+e.target.value);
                            setApproved(+e.target.value);
                        }}
                    />
                </label>
                <label>
                    Jumlah disetujui
                    <input
                        type="number"
                        min={1}
                        max={qty}
                        disabled={!!line}
                        value={approved}
                        className={field}
                        onChange={(e) => setApproved(+e.target.value)}
                    />
                </label>
            </div>
            <label className="block">
                Pengajuan gudang
                <select
                    className={field}
                    value={order}
                    disabled={!!linked}
                    onChange={(e) => {
                        setOrder(e.target.value);
                        setTransfer('');
                    }}
                >
                    <option value="">Tanpa rujukan pengajuan</option>
                    {candidates.map((o) => (
                        <option
                            key={o.id_baris_pengajuan}
                            value={o.id_baris_pengajuan}
                        >
                            {o.nomor_pengajuan} · {o.jumlah_diminta} unit
                        </option>
                    ))}
                </select>
            </label>
            {order ? (
                <p className="text-blue-800">
                    Kebutuhan akan dihubungkan ke pengajuan ini tanpa mengirim
                    ulang.
                </p>
            ) : (
                <label className="block">
                    Transfer masuk (opsional)
                    <select
                        className={field}
                        value={transfer}
                        onChange={(e) => setTransfer(e.target.value)}
                    >
                        <option value="">Tanpa rujukan transfer</option>
                        {transfers
                            .filter((t) => t.id_barang === part.id_barang)
                            .map((t) => (
                                <option
                                    key={t.id_transfer}
                                    value={t.id_transfer}
                                >
                                    {t.id_transfer} · {t.status}
                                </option>
                            ))}
                    </select>
                </label>
            )}
            {missing > 0 && !order && !transfer ? (
                <button
                    type="button"
                    disabled={invalid}
                    onClick={() => submit(true)}
                    className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                >
                    Catat & Ajukan Kekurangan ({missing} unit)
                </button>
            ) : (
                <button
                    type="button"
                    disabled={invalid}
                    className="rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                    onClick={() => submit(false)}
                >
                    Catat Kebutuhan Sparepart
                </button>
            )}
        </>
    );
}
