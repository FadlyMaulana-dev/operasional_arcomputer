import { router, useForm } from '@inertiajs/react';
import { Download, Trash2, Undo2 } from 'lucide-react';
import { useState  } from 'react';
import type {ReactNode} from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

export interface Pengiriman {
    id: number;
    dokumen_id: number | null;
    nomor: string | null;
    nomor_transfer: string;
    asal: string;
    tujuan: string;
    tanggal_kirim: string | null;
    kurir: string | null;
    barang: string;
    jumlah: number;
    satuan: string;
    deleted_at: string | null;
}

export interface Dokumen {
    id: number;
    nomor: string;
    deleted_at: string | null;
    nama_file?: string;
}

export interface Sampah extends Dokumen {
    rujukan: string;
    id_pembelian?: string;
}

const primary =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const secondary =
    'inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50';
const panel =
    'max-h-[90dvh] overflow-y-auto rounded-2xl bg-white text-sm text-slate-900 sm:max-w-xl';

function Aksi({
    id,
    nomor,
    transfer,
    lampiran,
}: {
    id: number;
    nomor: string;
    transfer?: boolean;
    lampiran?: boolean;
}) {
    return (
        <div className="mt-3 flex flex-wrap gap-2">
            {(transfer || lampiran) && (
                <a href={`/surat-jalan/${id}/unduh`} className={primary}>
                    <Download className="size-4" />
                    {transfer ? 'Unduh Surat Jalan (.docx)' : 'Unduh Lampiran'}
                </a>
            )}
            <button
                type="button"
                className={secondary}
                onClick={() => {
                    if (
                        window.confirm(
                            `Pindahkan surat jalan ${nomor} ke Sampah?`,
                        )
                    ) {
                        router.delete(`/surat-jalan/${id}`, {
                            preserveScroll: true,
                        });
                    }
                }}
            >
                <Trash2 className="size-4" /> Pindahkan ke Sampah
            </button>
        </div>
    );
}

export function SampahSurat({
    items,
    role,
    children,
}: {
    items: Sampah[];
    role: string;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    if (!['pemilik', 'admin', 'gudang'].includes(role)) {
        return <>{children}</>;
    }

    return (
        <>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
                <button
                    type="button"
                    className={!open ? primary : secondary}
                    aria-pressed={!open}
                    onClick={() => setOpen(false)}
                >
                    Riwayat
                </button>{' '}
                <button
                    type="button"
                    className={open ? primary : secondary}
                    aria-pressed={open}
                    onClick={() => setOpen(true)}
                >
                    <Trash2 className="size-4" /> Sampah surat jalan (
                    {items.length})
                </button>
                {open && (
                    <div className="mt-3 divide-y divide-slate-100 text-sm">
                        {!items.length && (
                            <p className="p-3 text-slate-500">Sampah kosong.</p>
                        )}
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3"
                            >
                                <div>
                                    <strong className="break-all">
                                        {item.nomor}
                                    </strong>
                                    <p>
                                        {item.rujukan} {item.id_pembelian}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Dihapus{' '}
                                        {new Date(
                                            item.deleted_at!,
                                        ).toLocaleString('id-ID')}
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className={secondary}
                                        onClick={() =>
                                            router.post(
                                                `/surat-jalan/${item.id}/pulihkan`,
                                                {},
                                                { preserveScroll: true },
                                            )
                                        }
                                    >
                                        <Undo2 className="size-4" /> Pulihkan
                                    </button>
                                    {role === 'pemilik' && (
                                        <button
                                            type="button"
                                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                            onClick={() => {
                                                if (
                                                    window.confirm(
                                                        `Hapus permanen surat jalan ${item.nomor} beserta lampirannya? Penghapusan ini tidak bisa dibatalkan.`,
                                                    )
                                                ) {
                                                    router.delete(
                                                        `/surat-jalan/${item.id}/permanen`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }
                                            }}
                                        >
                                            Hapus Permanen
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {!open && children}
        </>
    );
}

export function DetailTransfer({
    nomor,
    items,
    close,
}: {
    nomor: string;
    items: Pengiriman[];
    close: () => void;
}) {
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) {
                    close();
                }
            }}
        >
            <DialogContent className={panel}>
                <DialogTitle>Detail Transfer</DialogTitle>
                <DialogDescription>{nomor}</DialogDescription>
                <h3 className="font-bold">Pengiriman</h3>
                {!items.length && (
                    <p>Belum ada pengiriman untuk transfer ini.</p>
                )}
                {items.map((item) => (
                    <section
                        key={item.id}
                        className="space-y-1 rounded-xl border border-slate-200 p-4"
                    >
                        <p className="font-semibold">
                            {item.asal} &rarr; {item.tujuan}
                        </p>
                        <p>
                            {item.tanggal_kirim || 'Tanggal tidak tercatat'}{' '}
                            &middot; Kurir {item.kurir || 'tidak tercatat'}
                        </p>
                        <p>
                            {item.barang} &middot;{' '}
                            <strong>
                                {item.jumlah} {item.satuan}
                            </strong>
                        </p>
                        {item.deleted_at ? (
                            <p className="text-slate-500">
                                Surat jalan berada di Sampah.
                            </p>
                        ) : item.dokumen_id && item.nomor ? (
                            <>
                                <p className="font-mono text-blue-700">
                                    {item.nomor}
                                </p>
                                <Aksi
                                    id={item.dokumen_id}
                                    nomor={item.nomor}
                                    transfer
                                />
                            </>
                        ) : (
                            <p className="text-slate-500">
                                Surat jalan tidak tersedia.
                            </p>
                        )}
                    </section>
                ))}
            </DialogContent>
        </Dialog>
    );
}

interface Penerimaan {
    id_penerimaan: string;
    id_pembelian: string;
    nomor_pesanan?: string;
    nama_supplier?: string;
    nama_barang: string;
    tanggal_terima: string;
    jumlah_diterima: number;
    satuan?: string;
}

export function DetailPenerimaan({
    item,
    doc,
}: {
    item: Penerimaan;
    doc?: Dokumen;
}) {
    const form = useForm({
        nomor: doc?.nomor || '',
        lampiran: null as File | null,
    });
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                className="mt-2 block font-sans text-xs font-semibold text-blue-700 hover:underline"
                onClick={() => setOpen(true)}
            >
                Detail Penerimaan
            </button>
            {doc && !doc.deleted_at && (
                <span className="mt-1 block text-xs break-all text-slate-600">
                    {doc.nomor}
                </span>
            )}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className={panel}>
                    <DialogTitle>Detail Penerimaan</DialogTitle>
                    <DialogDescription>
                        {item.id_penerimaan} &middot; {item.tanggal_terima}
                    </DialogDescription>
                    <div className="rounded-xl bg-slate-50 p-4">
                        <p className="font-semibold">
                            {item.nomor_pesanan || item.id_pembelian} &middot;{' '}
                            {item.nama_supplier}
                        </p>
                        <p>
                            {item.nama_barang} &middot; {item.jumlah_diterima}{' '}
                            {item.satuan}
                        </p>
                    </div>
                    <h3 className="font-bold">Surat Jalan Supplier</h3>
                    {doc?.deleted_at ? (
                        <p>
                            Surat jalan berada di Sampah. Pulihkan untuk
                            mengaksesnya.
                        </p>
                    ) : (
                        <>
                            {doc && (
                                <div>
                                    <strong className="break-all">
                                        {doc.nomor}
                                    </strong>
                                    <p className="break-all text-slate-600">
                                        {doc.nama_file}
                                    </p>
                                    <Aksi
                                        id={doc.id}
                                        nomor={doc.nomor}
                                        lampiran={!!doc.nama_file}
                                    />
                                </div>
                            )}
                            {!doc?.nama_file && (
                                <form
                                    className="space-y-4"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        form.post(
                                            `/surat-jalan/supplier/${encodeURIComponent(item.id_penerimaan)}`,
                                            {
                                                preserveScroll: true,
                                                onSuccess: () =>
                                                    form.reset('lampiran'),
                                            },
                                        );
                                    }}
                                >
                                    {!doc && (
                                        <label className="block">
                                            Nomor surat jalan supplier
                                            <input
                                                required
                                                maxLength={100}
                                                value={form.data.nomor}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'nomor',
                                                        e.target.value,
                                                    )
                                                }
                                                className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
                                            />
                                        </label>
                                    )}
                                    <label className="block">
                                        Lampiran PDF, JPG, atau PNG (maks. 5 MB)
                                        <input
                                            type="file"
                                            required={!!doc}
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) =>
                                                form.setData(
                                                    'lampiran',
                                                    e.target.files?.[0] || null,
                                                )
                                            }
                                            className="mt-1 block w-full rounded-lg border border-slate-300 p-2 file:mr-2 file:font-semibold"
                                        />
                                    </label>
                                    {Object.values(form.errors).map((error) => (
                                        <p
                                            key={error}
                                            role="alert"
                                            className="text-red-700"
                                        >
                                            {error}
                                        </p>
                                    ))}
                                    <button
                                        disabled={form.processing}
                                        className={primary}
                                    >
                                        {doc
                                            ? 'Simpan Lampiran'
                                            : 'Simpan Surat Jalan'}
                                    </button>
                                </form>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
