import React, { useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Printer, Download, ArrowLeft, CheckCircle2, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
    servis: any;
    pemeriksaanAkhir: any;
    tindakans: any[];
    spareparts: any[];
    estimasiDisetujui: any;
    tagihan: any;
    pembayaran: any;
    penyerahan: any;
}

export default function ServisNota({
    servis,
    pemeriksaanAkhir,
    tindakans,
    spareparts,
    estimasiDisetujui,
    tagihan,
    pembayaran,
    penyerahan,
}: Props) {
    const notaRef = useRef<HTMLDivElement>(null);

    const fmtRp = (val: number | string | null | undefined) => {
        const num = Number(val || 0);
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
    };

    const totalSparepart = spareparts.reduce((acc, s) => acc + Number(s.harga_jual || 0) * Number(s.jumlah_dipakai || 0), 0);
    const biayaJasa = tagihan ? Number(tagihan.biaya_jasa || 0) : Number(servis.biaya_jasa || 0);
    const biayaSparepart = tagihan ? Number(tagihan.biaya_sparepart || 0) : totalSparepart;
    const totalTagihan = tagihan ? Number(tagihan.total_tagihan || 0) : biayaJasa + biayaSparepart;

    const handleDownloadHtml = () => {
        if (!notaRef.current) return;
        const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>Nota Hasil Servis - ${servis.nomor_servis}</title>
<style>
  body { font-family: Arial, sans-serif; color: #111827; padding: 24px; max-width: 800px; margin: auto; }
  h1, h2, h3 { margin: 0 0 8px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 13px; }
  th { background: #f3f4f6; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
  .box { background: #f9fafb; border: 1px solid #e5e7eb; padding: 12px; border-radius: 6px; margin-bottom: 14px; }
  .right { text-align: right; }
</style>
</head>
<body>
${notaRef.current.innerHTML}
</body>
</html>`;
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Nota-Servis-${servis.nomor_servis}.html`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex-1 bg-slate-50 py-8 px-4 text-slate-900 print:bg-white print:p-0">
            <Head title={`Nota Hasil Servis ${servis.nomor_servis}`} />

            {/* Toolbar (sembunyi saat print) */}
            <div className="max-w-3xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Link href={`/servis/${servis.id_servis}`}>
                    <Button variant="outline" className="bg-white border-slate-300 text-slate-800 hover:bg-slate-100">
                        <ArrowLeft className="h-4 w-4 mr-1.5" /> Kembali ke Detail Servis
                    </Button>
                </Link>
                <div className="flex gap-2">
                    <Button onClick={handleDownloadHtml} variant="outline" className="bg-white border-indigo-300 text-indigo-700 hover:bg-indigo-50">
                        <Download className="h-4 w-4 mr-1.5" /> Unduh Nota
                    </Button>
                    <Button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        <Printer className="h-4 w-4 mr-1.5" /> Cetak Nota Hasil Servis
                    </Button>
                </div>
            </div>

            {/* Konten Nota */}
            <div ref={notaRef} className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-8 space-y-6 print:border-0 print:shadow-none print:p-0">
                <div className="header flex justify-between items-start border-b-2 border-slate-900 pb-4">
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <Wrench className="h-5 w-5 text-indigo-600 print:hidden" /> AR COMPUTER
                        </h1>
                        <p className="text-xs text-slate-600 mt-0.5">{servis.nama_cabang || 'Cabang Utama'}</p>
                        {servis.alamat_cabang && <p className="text-xs text-slate-500">{servis.alamat_cabang}</p>}
                    </div>
                    <div className="text-right">
                        <h2 className="text-lg font-bold uppercase tracking-wide text-slate-900">Nota Hasil Servis</h2>
                        <p className="font-mono text-sm font-semibold text-indigo-700">{servis.nomor_servis}</p>
                        <p className="text-xs text-slate-500">Tanggal Masuk: {servis.tanggal_servis ? new Date(servis.tanggal_servis).toLocaleDateString('id-ID') : '-'}</p>
                    </div>
                </div>

                {/* Info Pelanggan & Unit */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="box bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                        <div className="text-xs font-bold uppercase text-slate-500 mb-1">Data Pelanggan</div>
                        <div className="font-semibold text-slate-900">{servis.nama_pelanggan}</div>
                        <div className="text-slate-600 text-xs">No. HP: {servis.no_hp_pelanggan || '-'}</div>
                        <div className="text-slate-600 text-xs">Alamat: {servis.alamat_pelanggan || '-'}</div>
                    </div>
                    <div className="box bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                        <div className="text-xs font-bold uppercase text-slate-500 mb-1">Perangkat & Status</div>
                        <div className="font-semibold text-slate-900">{servis.jenis_perangkat} {servis.merek_perangkat} {servis.tipe_perangkat}</div>
                        <div className="text-slate-600 text-xs">No. Seri: {servis.nomor_seri || '-'}</div>
                        <div className="text-slate-600 text-xs">Status: <strong>{servis.status_servis}</strong> | Teknisi: {servis.nama_teknisi_penerima || '-'}</div>
                    </div>
                </div>

                <div className="text-sm">
                    <div className="text-xs font-bold uppercase text-slate-500 mb-1">Keluhan Awal</div>
                    <p className="p-2.5 bg-slate-50 rounded border border-slate-200 text-slate-800">{servis.keluhan}</p>
                </div>

                {/* Tindakan Perbaikan */}
                <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">Tindakan Perbaikan</h3>
                    <table className="w-full text-xs border border-slate-200">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="p-2 border border-slate-200 text-left">Jenis</th>
                                <th className="p-2 border border-slate-200 text-left">Uraian Tindakan</th>
                                <th className="p-2 border border-slate-200 text-left">Hasil</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tindakans.length === 0 ? (
                                <tr><td colSpan={3} className="p-2 text-slate-500 text-center">Belum ada catatan tindakan.</td></tr>
                            ) : (
                                tindakans.map((t) => (
                                    <tr key={t.id_tindakan}>
                                        <td className="p-2 border border-slate-200 font-medium">{t.jenis_tindakan}</td>
                                        <td className="p-2 border border-slate-200">{t.uraian_tindakan}</td>
                                        <td className="p-2 border border-slate-200">{t.hasil_tindakan}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Sparepart Terpakai */}
                <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">Pemakaian Sparepart</h3>
                    <table className="w-full text-xs border border-slate-200">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="p-2 border border-slate-200 text-left">Nama Sparepart</th>
                                <th className="p-2 border border-slate-200 text-right">Qty</th>
                                <th className="p-2 border border-slate-200 text-right">Harga Satuan</th>
                                <th className="p-2 border border-slate-200 text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {spareparts.length === 0 ? (
                                <tr><td colSpan={4} className="p-2 text-slate-500 text-center">Tidak ada pemakaian sparepart.</td></tr>
                            ) : (
                                spareparts.map((sp, i) => (
                                    <tr key={i}>
                                        <td className="p-2 border border-slate-200">{sp.nama_barang}</td>
                                        <td className="p-2 border border-slate-200 text-right">{sp.jumlah_dipakai} {sp.satuan}</td>
                                        <td className="p-2 border border-slate-200 text-right">{fmtRp(sp.harga_jual)}</td>
                                        <td className="p-2 border border-slate-200 text-right font-medium">{fmtRp(Number(sp.harga_jual) * Number(sp.jumlah_dipakai))}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Hasil Pemeriksaan Akhir */}
                {pemeriksaanAkhir && (
                    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Pemeriksaan Akhir (QC)
                        </div>
                        <div>Status Kelulusan: <strong className="uppercase">{pemeriksaanAkhir.status_kelulusan}</strong></div>
                        <div>Hasil Pengujian: {pemeriksaanAkhir.hasil_pengujian}</div>
                        {pemeriksaanAkhir.catatan && <div>Catatan: {pemeriksaanAkhir.catatan}</div>}
                    </div>
                )}

                {/* Ringkasan Biaya & Pembayaran */}
                <div className="border-t border-slate-200 pt-4 flex flex-col md:flex-row justify-between gap-4 text-sm">
                    <div className="text-xs text-slate-600 space-y-1">
                        {estimasiDisetujui && (
                            <div>Estimasi Disetujui: Versi v{estimasiDisetujui.nomor_versi} ({fmtRp(estimasiDisetujui.total_estimasi)})</div>
                        )}
                        <div>Status Tagihan: <strong className="uppercase">{tagihan ? tagihan.status_tagihan : 'Belum Diterbitkan'}</strong></div>
                        {pembayaran && (
                            <div className="text-emerald-700 font-medium">
                                Bukti Bayar: {pembayaran.nomor_bukti} ({pembayaran.metode_pembayaran}) — {new Date(pembayaran.waktu_bayar).toLocaleString('id-ID')}
                            </div>
                        )}
                        {penyerahan && (
                            <div className="text-slate-700">
                                Diserahkan ke <strong>{penyerahan.nama_penerima}</strong> pada {new Date(penyerahan.waktu_penyerahan).toLocaleString('id-ID')}
                                {penyerahan.tanggal_akhir_garansi && ` | Garansi s.d. ${new Date(penyerahan.tanggal_akhir_garansi).toLocaleDateString('id-ID')}`}
                            </div>
                        )}
                    </div>
                    <div className="min-w-[260px] space-y-1.5 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-600">Biaya Jasa Servis:</span>
                            <span className="font-medium">{fmtRp(biayaJasa)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-600">Biaya Sparepart:</span>
                            <span className="font-medium">{fmtRp(biayaSparepart)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-300 pt-1.5 text-base font-bold text-slate-900">
                            <span>Total Tagihan:</span>
                            <span>{fmtRp(totalTagihan)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
