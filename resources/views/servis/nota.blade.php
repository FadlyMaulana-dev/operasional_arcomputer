<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Nota Hasil Servis {{ $servis->nomor_servis ?? $servis->id_servis }}</title>
    <style>
        body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 12px; }
        .title { font-size: 20px; font-weight: 800; }
        .muted { color: #64748b; font-size: 12px; }
        .grid { display: grid; grid-cols: 1fr 1fr; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0; }
        .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
        th { background: #f8fafc; }
        .actions { margin-top: 20px; }
        button { border: 0; border-radius: 8px; background: #0f172a; color: white; padding: 10px 16px; cursor: pointer; }
        @media print { .actions { display: none; } body { margin: 12mm; } }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <div class="title">AR COMPUTER</div>
            <div class="muted">Nota Hasil Servis</div>
        </div>
        <div style="text-align:right">
            <strong>{{ $servis->nomor_servis ?? $servis->id_servis }}</strong>
            <div class="muted">{{ $servis->tanggal_servis }}</div>
        </div>
    </div>

    <div class="grid">
        <div class="box">
            <strong>Pelanggan</strong><br>
            {{ $servis->nama_pelanggan ?? '-' }}<br>
            <span class="muted">{{ $servis->no_hp_pelanggan ?? '-' }}</span>
        </div>
        <div class="box">
            <strong>Perangkat</strong><br>
            {{ $servis->jenis_perangkat ?? '-' }} {{ $servis->merek_perangkat ?? '' }} {{ $servis->tipe_perangkat ?? '' }}<br>
            <span class="muted">No. Seri: {{ $servis->nomor_seri ?? '-' }}</span>
        </div>
    </div>

    <table>
        <tr><th>Keluhan</th><td>{{ $servis->keluhan ?? '-' }}</td></tr>
        <tr><th>Diagnosis</th><td>{{ $servis->diagnosis ?? '-' }}</td></tr>
        <tr><th>Tindakan</th><td>{{ $servis->tindakan ?? '-' }}</td></tr>
        <tr><th>Hasil Pemeriksaan Akhir</th><td>{{ $qc->hasil_pengujian ?? '-' }}</td></tr>
        <tr><th>Status Pemeriksaan</th><td><strong>Lulus</strong></td></tr>
        @if($tagihan)
        <tr><th>Biaya Jasa</th><td>Rp {{ number_format((float) $tagihan->biaya_jasa, 0, ',', '.') }}</td></tr>
        <tr><th>Biaya Sparepart</th><td>Rp {{ number_format((float) $tagihan->biaya_sparepart, 0, ',', '.') }}</td></tr>
        <tr><th>Total</th><td><strong>Rp {{ number_format((float) $tagihan->total_tagihan, 0, ',', '.') }}</strong></td></tr>
        @endif
        @if($penyerahan)
        <tr><th>Penerima</th><td>{{ $penyerahan->nama_penerima }}</td></tr>
        <tr><th>Garansi</th><td>{{ $penyerahan->cakupan_garansi ?? '-' }} s/d {{ $penyerahan->tanggal_akhir_garansi ?? '-' }}</td></tr>
        @endif
    </table>

    <div class="actions">
        <button type="button" onclick="window.print()">Cetak Nota</button>
    </div>
</body>
</html>
