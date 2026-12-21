import { useEffect, useState } from 'react';

type Data = { stok: number; minimum: number; terjual: number; dipakai: number; tertunda: number };
const hari = (selisih: number) => {
    const d = new Date();
    d.setDate(d.getDate() + selisih);

    return d.toLocaleDateString('sv-SE');
};

export function RiwayatKebutuhan({ barang, cabang }: { barang: string; cabang?: string }) {
    const [awal, start] = useState(() => hari(-29));
    const [akhir, end] = useState(() => hari(0));
    const key = JSON.stringify([barang, cabang, awal, akhir]);
    const valid = barang && cabang && awal && akhir && awal <= akhir;
    const [result, setResult] = useState<{ key: string; value: Data | string }>();
    const info = !valid ? 'Pilih barang, cabang dan periode yang valid.' : result?.key === key ? result.value : 'Memuat...';

    useEffect(() => {
        if (!valid || !cabang) {
            return;
        }

        const controller = new AbortController();
        const set = (value: Data | string) => setResult({ key, value });
        fetch('/pengadaan/riwayat?' + new URLSearchParams({ barang, cabang, awal, akhir }), {
            headers: { Accept: 'application/json' }, signal: controller.signal,
        }).then(res => {
            if (!res.ok) {
                throw Error();
            }

            return res.json();
        }).then(data => {
            if (!controller.signal.aborted) {
                set(data);
            }
        })
            .catch(() => {
                if (!controller.signal.aborted) {
                    set('Riwayat tidak dapat dimuat.');
                }
            });

        return () => controller.abort();
    }, [barang, cabang, awal, akhir, key, valid]);

    return <section className="space-y-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs">
        <strong>Riwayat penggunaan cabang</strong>
        <div className="flex flex-wrap gap-2">
            <input aria-label="Dari tanggal" type="date" className="rounded border bg-white p-1" value={awal} onChange={e=>start(e.target.value)} />
            <input aria-label="Sampai tanggal" type="date" className="rounded border bg-white p-1" value={akhir} onChange={e=>end(e.target.value)} />
        </div>
        {typeof info === 'string' ? info : <>
            <p>Terjual {info.terjual} · Dipakai servis {info.dipakai}</p>
            {!info.terjual && !info.dipakai && <p>Belum ada data penggunaan pada periode ini.</p>}
            <p>Stok saat ini <b>{info.stok}</b> · Minimum {info.minimum} · Belum diterima {info.tertunda}</p>
        </>}
    </section>;
}
