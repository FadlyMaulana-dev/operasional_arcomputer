import JsBarcode from 'jsbarcode';
import { Camera, Printer, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';

function Panel({
    title,
    close,
    children,
}: {
    title: string;
    close: () => void;
    children: ReactNode;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const node = dialog.current!;
        node.showModal();

        return () => node.close();
    }, []);

    return createPortal(
        <dialog
            ref={dialog}
            aria-label={title}
            onCancel={close}
            className="m-auto w-[min(94vw,460px)] rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/60"
        >
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold">{title}</h3>
                <button type="button" aria-label="Tutup" onClick={close}>
                    <X size={20} />
                </button>
            </div>
            {children}
        </dialog>,
        document.body,
    );
}

function Scanner({
    close,
    onScan,
}: {
    close: () => void;
    onScan: (code: string) => void;
}) {
    const video = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState('');
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let stopped = false;
        let stream: MediaStream | undefined;
        let controls: { stop: () => void } | undefined;
        const stop = () => {
            stopped = true;
            controls?.stop();
            stream?.getTracks().forEach((track) => track.stop());
        };
        async function start() {
            try {
                const { BrowserMultiFormatOneDReader } =
                    await import('@zxing/browser');

                if (stopped) {
                    return;
                }

                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' } },
                    audio: false,
                });

                if (stopped) {
                    stop();

                    return;
                }

                controls =
                    await new BrowserMultiFormatOneDReader().decodeFromStream(
                        stream,
                        video.current!,
                        (result, _, reader) => {
                            if (stopped || !result) {
                                return;
                            }

                            const code = result.getText().trim();

                            if (!code) {
                                return;
                            }

                            reader.stop();
                            stop();
                            close();
                            onScan(code);
                        },
                    );

                if (stopped) {
                    controls.stop();
                } else {
                    setReady(true);
                }
            } catch (e) {
                if (stopped) {
                    return;
                }

                stop();
                setError(
                    e instanceof DOMException && e.name === 'NotAllowedError'
                        ? 'Izin kamera ditolak. Izinkan kamera di pengaturan situs lalu coba lagi.'
                        : 'Kamera tidak dapat dibuka. Periksa perangkat atau gunakan scanner USB.',
                );
            }
        }
        void start();

        return stop;
    }, [close, onScan]);

    return (
        <Panel title="Pindai barcode" close={close}>
            {!error && (
                <div className="relative overflow-hidden rounded-xl bg-black">
                    <video
                        ref={video}
                        muted
                        playsInline
                        autoPlay
                        className="aspect-video w-full object-contain"
                    />
                    <div className="absolute inset-x-6 top-1/2 h-0.5 bg-red-400" />
                </div>
            )}
            <p role="status" className="mt-3 text-sm">
                {error ||
                    (ready
                        ? 'Posisikan seluruh garis barcode secara tegak di tengah kamera.'
                        : 'Menyiapkan kamera…')}
            </p>
        </Panel>
    );
}

export function ScanButton({ onScan }: { onScan: (code: string) => void }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                onClick={() => {
                    if (!navigator.mediaDevices?.getUserMedia) {
                        toast.error(
                            'Kamera memerlukan HTTPS atau localhost dan browser yang mendukung kamera.',
                        );

                        return;
                    }

                    setOpen(true);
                }}
            >
                <Camera size={16} /> Scan
            </button>
            {open && <Scanner close={() => setOpen(false)} onScan={onScan} />}
        </>
    );
}

function valid(code: string) {
    return /^[\x20-\x7E]{1,50}$/.test(code);
}
export function BarcodePreview({ code }: { code: string }) {
    const svg = useRef<SVGSVGElement>(null);
    useEffect(() => {
        if (svg.current && valid(code)) {
            JsBarcode(svg.current, code, {
                format: 'CODE128',
                width: 2,
                height: 60,
                margin: 20,
                displayValue: false,
            });
            // JsBarcode replaces the SVG style every time it renders.
            Object.assign(svg.current.style, {
                width: '100%',
                height: 'auto',
                maxHeight: '90px',
            });
        }
    }, [code]);

    if (!valid(code)) {
        return (
            <p role="alert" className="text-xs text-red-700">
                Gunakan 1–50 karakter ASCII yang dapat dicetak.
            </p>
        );
    }

    return (
        <div className="text-center">
            <svg
                aria-label={'Barcode ' + code}
                ref={svg}
            />
            <div style={{ fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
                {code}
            </div>
        </div>
    );
}

export function PrintBarcode({
    item,
}: {
    item: {
        id_barang: string;
        barcode?: string;
        nama_barang: string;
        harga_jual: number;
    };
}) {
    const [open, setOpen] = useState(false);
    const [price, setPrice] = useState(false);
    const [count, setCount] = useState('1');
    const [size, setSize] = useState('60');
    const label = useRef<HTMLDivElement>(null);
    const code = item.barcode?.trim() || item.id_barang;
    function print() {
        const win = window.open('', '_blank');

        if (!win) {
            toast.error('Izinkan jendela pop-up untuk mencetak.');

            return;
        }

        win.document.title = 'Label ' + item.id_barang;
        const style = win.document.createElement('style');
        style.textContent =
            '@page{margin:5mm}body{margin:0;text-align:center;font:9pt Arial;color:black}section{display:inline-block;vertical-align:top;box-sizing:border-box;width:' +
            size +
            'mm;padding:2mm;break-inside:avoid;overflow-wrap:anywhere}svg{display:block}';
        win.document.head.append(style);

        for (let i = 0; i < Number(count); i++) {
            const section = win.document.createElement('section');
            section.append(label.current!.cloneNode(true));
            win.document.body.append(section);
        }

        win.onafterprint = () => win.close();
        win.print();
    }

    return (
        <>
            <button
                type="button"
                title="Cetak barcode"
                aria-label={'Cetak barcode ' + item.nama_barang}
                className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                onClick={() => setOpen(true)}
            >
                <Printer size={17} />
            </button>
            {open && (
                <Panel title="Cetak barcode" close={() => setOpen(false)}>
                    <div
                        className="rounded-xl border border-dashed p-3 text-center text-sm"
                        ref={label}
                    >
                        <strong>AR COMPUTER</strong>
                        <div>{item.nama_barang}</div>
                        <BarcodePreview code={code} />
                        {price && (
                            <strong>
                                Rp{' '}
                                {Number(item.harga_jual).toLocaleString(
                                    'id-ID',
                                )}
                            </strong>
                        )}
                    </div>
                    <div className="my-4 grid grid-cols-2 gap-3 text-sm">
                        <label>
                            Jumlah label
                            <input
                                className="mt-1 w-full rounded-lg border p-2"
                                type="number"
                                min="1"
                                max="200"
                                value={count}
                                onChange={(e) => setCount(e.target.value)}
                            />
                        </label>
                        <label>
                            Lebar label
                            <select
                                className="mt-1 w-full rounded-lg border p-2"
                                value={size}
                                onChange={(e) => setSize(e.target.value)}
                            >
                                {[40, 60, 90, 180].map((n) => (
                                    <option key={n} value={n}>
                                        {n} mm
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className="text-sm">
                        <input
                            type="checkbox"
                            checked={price}
                            onChange={(e) => setPrice(e.target.checked)}
                        />{' '}
                        Tampilkan harga jual
                    </label>
                    <p className="my-3 text-xs text-slate-600">
                        Pilih lebar yang cukup untuk kode panjang. Cetak satu
                        label dan uji scan sebelum mencetak banyak.
                    </p>
                    <button
                        type="button"
                        disabled={
                            !valid(code) ||
                            !Number.isInteger(+count) ||
                            +count < 1 ||
                            +count > 200
                        }
                        onClick={print}
                        className="w-full rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white disabled:opacity-40"
                    >
                        Cetak / Simpan PDF
                    </button>
                </Panel>
            )}
        </>
    );
}
