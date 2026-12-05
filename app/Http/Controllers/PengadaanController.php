<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Exception;

class PengadaanController extends Controller
{
    /**
     * Tampilan utama Pengadaan & Pembelian
     * Menggunakan Gudang Pusat dinamis (bukan hardcoded Bantul).
     */
    public function index(Request $request)
    {
        $activeTab = $request->query('tab', 'pengajuan');
        $search = $request->query('search');
        $user = Auth::user();
        $userRole = $user->role ?? 'gudang';

        $gudangPusat = InventoryService::getGudangPusat();

        // 1. Data Pengajuan Kebutuhan Barang
        $pengajuanQuery = DB::table('pengajuan_kebutuhan as pk')
            ->join('barang as b', 'b.id_barang', '=', 'pk.id_barang')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'pk.id_pengguna')
            ->select(
                'pk.*',
                'b.nama_barang',
                'b.merek',
                'b.satuan',
                'b.harga_beli',
                'b.stok_minimum',
                'b.total_stok',
                'u.username as nama_pemohon'
            );

        if ($search) {
            $pengajuanQuery->where(function ($q) use ($search) {
                $q->where('pk.id_pengajuan', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('pk.lokasi_pemohon', 'like', "%{$search}%");
            });
        }
        $rawPengajuan = $pengajuanQuery->orderBy('pk.created_at', 'desc')->get();

        // Tambahkan stok real-time gudang pusat ke setiap pengajuan
        $daftarPengajuan = $rawPengajuan->map(function ($p) use ($gudangPusat) {
            $stokPusat = DB::table('stok_per_toko')
                ->where('id_barang', $p->id_barang)
                ->where('id_toko', $gudangPusat->id_toko)
                ->value('jumlah');

            $p->stok_pusat_tersedia = (int) ($stokPusat ?? 0);
            $p->nama_gudang_pusat = $gudangPusat->nama_toko;
            return $p;
        });

        // 2. Data PO (Pembelian) & Usulan Persetujuan
        $poQuery = DB::table('pembelian as p')
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->leftJoin('pengguna as u', 'u.id_pengguna', '=', 'p.id_pengguna')
            ->select(
                'p.id_pembelian',
                'p.tanggal_pembelian',
                'p.id_supplier',
                's.nama_supplier',
                's.no_hp as no_hp_supplier',
                'p.id_pengguna',
                'u.username as diajukan_oleh',
                'p.total_pembelian',
                'p.status',
                'p.catatan'
            );

        if ($search) {
            $poQuery->where(function ($q) use ($search) {
                $q->where('p.id_pembelian', 'like', "%{$search}%")
                  ->orWhere('s.nama_supplier', 'like', "%{$search}%");
            });
        }

        $daftarPo = $poQuery->orderBy('p.tanggal_pembelian', 'desc')->orderBy('p.id_pembelian', 'desc')->get();
        $poIds = $daftarPo->pluck('id_pembelian');

        // Ambil detail item pembelian & progres penerimaan barang
        $poDetails = DB::table('detail_pembelian as dp')
            ->join('barang as b', 'b.id_barang', '=', 'dp.id_barang')
            ->whereIn('dp.id_pembelian', $poIds)
            ->select('dp.*', 'b.nama_barang', 'b.satuan')
            ->get();

        $penerimaanAgg = DB::table('penerimaan_barang')
            ->whereIn('id_pembelian', $poIds)
            ->select(
                'id_pembelian',
                'id_barang',
                DB::raw('SUM(COALESCE(jumlah_layak, jumlah_diterima)) as total_diterima_layak'),
                DB::raw('SUM(COALESCE(jumlah_ditolak, 0)) as total_ditolak')
            )
            ->groupBy('id_pembelian', 'id_barang')
            ->get();

        $poWithItems = $daftarPo->map(function ($po) use ($poDetails, $penerimaanAgg) {
            $items = $poDetails->where('id_pembelian', $po->id_pembelian)->values();
            $itemsEnhanced = $items->map(function ($item) use ($po, $penerimaanAgg) {
                $rec = $penerimaanAgg->first(function ($r) use ($po, $item) {
                    return $r->id_pembelian === $po->id_pembelian && $r->id_barang === $item->id_barang;
                });
                $item->total_diterima_layak = $rec ? (int)$rec->total_diterima_layak : 0;
                $item->total_ditolak = $rec ? (int)$rec->total_ditolak : 0;
                $item->sisa_belum_diterima = max(0, $item->jumlah - $item->total_diterima_layak);
                return $item;
            });
            $po->items = $itemsEnhanced;
            $po->semua_diterima = $itemsEnhanced->isNotEmpty() && $itemsEnhanced->every(fn($i) => $i->sisa_belum_diterima === 0);
            return $po;
        });

        // 3. Riwayat Penerimaan Barang Fisik
        $riwayatPenerimaan = DB::table('penerimaan_barang as pb')
            ->join('barang as b', 'b.id_barang', '=', 'pb.id_barang')
            ->leftJoin('pembelian as p', 'p.id_pembelian', '=', 'pb.id_pembelian')
            ->leftJoin('supplier as s', 's.id_supplier', '=', 'p.id_supplier')
            ->select(
                'pb.*',
                'b.nama_barang',
                'b.satuan',
                's.nama_supplier'
            )
            ->orderBy('pb.created_at', 'desc')
            ->limit(100)
            ->get();

        // Data pendukung
        $suppliers = DB::table('supplier')->where('is_active', 1)->select('id_supplier', 'nama_supplier')->orderBy('nama_supplier')->get();
        $barangs = DB::table('barang')->where('is_active', 1)->select('id_barang', 'nama_barang', 'satuan', 'harga_beli', 'stok_minimum')->orderBy('nama_barang')->get();
        $lokasiList = DB::table('toko')->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko', 'asc')->get();

        return Inertia::render('pembelian/index', [
            'daftarPengajuan' => $daftarPengajuan,
            'daftarPo' => $poWithItems,
            'riwayatPenerimaan' => $riwayatPenerimaan,
            'suppliers' => $suppliers,
            'barangs' => $barangs,
            'lokasiList' => $lokasiList,
            'gudangPusat' => $gudangPusat,
            'userRole' => $userRole,
            'filters' => [
                'tab' => $activeTab,
                'search' => $search
            ]
        ]);
    }

    /**
     * 1. Pengajuan Kebutuhan Barang
     * Status yang membedakan: draf, diajukan, diperiksa, dalam pemenuhan, selesai.
     * Pengajuan tidak mengubah stok.
     */
    public function simpanPengajuan(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'jumlah' => 'required|integer|min:1',
            'lokasi_pemohon' => 'required|string|max:50',
            'alasan' => 'required|string|max:255',
            'status' => 'nullable|in:draf,diajukan',
        ]);

        $prefix = 'REQ-' . date('Ymd');
        $lastReq = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', 'like', $prefix . '-%')->orderBy('id_pengajuan', 'desc')->first();
        $num = $lastReq ? ((int) substr($lastReq->id_pengajuan, -3) + 1) : 1;
        $idPengajuan = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $initialStatus = $validated['status'] ?? 'diajukan';

        DB::table('pengajuan_kebutuhan')->insert([
            'id_pengajuan' => $idPengajuan,
            'id_barang' => $validated['id_barang'],
            'jumlah' => $validated['jumlah'],
            'jumlah_transfer' => 0,
            'jumlah_pembelian' => 0,
            'lokasi_pemohon' => $validated['lokasi_pemohon'],
            'alasan' => $validated['alasan'],
            'id_pengguna' => Auth::user()->id_pengguna ?? 'USR-001',
            'tanggal_pengajuan' => date('Y-m-d'),
            'status' => $initialStatus,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $msg = $initialStatus === 'draf'
            ? "Pengajuan kebutuhan {$idPengajuan} disimpan sebagai draf."
            : "Pengajuan kebutuhan {$idPengajuan} berhasil diajukan untuk pemeriksaan gudang pusat.";

        return redirect()->back()->with('success', $msg);
    }

    /**
     * Pemeriksaan Gudang Pusat pada Pengajuan Kebutuhan:
     * Menampilkan:
     * - Lokasi pemohon, barang, jumlah kebutuhan, dan alasan.
     * - Stok tersedia di lokasi yang ditetapkan sebagai gudang pusat (dinamis).
     * - Jumlah yang akan dipenuhi melalui transfer.
     * - Kekurangan yang diusulkan untuk pembelian.
     * Contoh: kebutuhan 10 unit, gudang memiliki 6 unit.
     * Pengguna dapat mengalokasikan 6 unit untuk transfer dan mengusulkan pembelian 4 unit.
     * Pengajuan dan pemeriksaan BELUM mengubah stok!
     */
    public function periksaPengajuan(Request $request, $idPengajuan)
    {
        $pengajuan = DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->first();
        if (!$pengajuan) {
            return redirect()->back()->with('error', 'Data pengajuan kebutuhan tidak ditemukan.');
        }

        if (in_array($pengajuan->status, ['dalam pemenuhan', 'selesai'])) {
            return redirect()->back()->with('error', 'Pengajuan ini sudah dalam proses pemenuhan atau telah selesai.');
        }

        $validated = $request->validate([
            'tindakan' => 'required|in:alokasi,tolak',
            'jumlah_transfer' => 'nullable|integer|min:0',
            'jumlah_pembelian' => 'nullable|integer|min:0',
            'id_supplier' => 'nullable|required_if:tindakan,alokasi|string|exists:supplier,id_supplier',
            'harga_satuan' => 'nullable|required_if:tindakan,alokasi|numeric|min:0',
            'catatan' => 'nullable|string|max:255',
        ]);

        if ($validated['tindakan'] === 'tolak') {
            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $idPengajuan)->update([
                'status' => 'selesai',
                'hasil_pemeriksaan' => 'Pengajuan ditolak saat pemeriksaan. Alasan: ' . ($validated['catatan'] ?? 'Kebutuhan ditolak.'),
                'tindakan_arah' => 'tolak',
                'updated_at' => now(),
            ]);

            return redirect()->back()->with('success', "Pengajuan kebutuhan {$idPengajuan} telah ditolak.");
        }

        // Tindakan Alokasi Pemenuhan
        $gudangPusat = InventoryService::getGudangPusat();
        $stokPusat = (int) (DB::table('stok_per_toko')
            ->where('id_barang', $pengajuan->id_barang)
            ->where('id_toko', $gudangPusat->id_toko)
            ->value('jumlah') ?? 0);

        $transferQty = (int) ($validated['jumlah_transfer'] ?? 0);
        $pembelianQty = (int) ($validated['jumlah_pembelian'] ?? 0);

        if ($transferQty + $pembelianQty < $pengajuan->jumlah) {
            return redirect()->back()->with('error', "Total alokasi transfer ({$transferQty}) dan pembelian ({$pembelianQty}) belum memenuhi total kebutuhan ({$pengajuan->jumlah} unit).");
        }

        if ($transferQty > $stokPusat) {
            return redirect()->back()->with('error', "Jumlah transfer yang dialokasikan ({$transferQty}) melebihi stok tersedia di {$gudangPusat->nama_toko} ({$stokPusat} unit).");
        }

        DB::transaction(function () use ($pengajuan, $gudangPusat, $transferQty, $pembelianQty, $validated) {
            $idTransfer = null;
            $idPo = null;
            $keteranganHasil = [];

            // 1. Alokasi Transfer dari Gudang Pusat (jika ada unit dialokasikan)
            // Catatan: Pengajuan dan pemeriksaan BELUM mengubah stok fisik!
            if ($transferQty > 0) {
                $prefixTrf = 'TRF-' . date('Ymd');
                $lastTrf = DB::table('transfer_barang')->where('id_transfer', 'like', $prefixTrf . '-%')->orderBy('id_transfer', 'desc')->first();
                $numTrf = $lastTrf ? ((int) substr($lastTrf->id_transfer, -3) + 1) : 1;
                $idTransfer = $prefixTrf . '-' . str_pad($numTrf, 3, '0', STR_PAD_LEFT);

                DB::table('transfer_barang')->insert([
                    'id_transfer' => $idTransfer,
                    'id_barang' => $pengajuan->id_barang,
                    'lokasi_asal' => $gudangPusat->nama_toko,
                    'lokasi_tujuan' => $pengajuan->lokasi_pemohon,
                    'jumlah_minta' => $transferQty,
                    'jumlah_kirim' => 0,
                    'jumlah_terima' => 0,
                    'selisih' => 0,
                    'status' => 'Diajukan',
                    'catatan' => "Dialokasikan dari pengajuan kebutuhan {$pengajuan->id_pengajuan}: " . ($validated['catatan'] ?? $pengajuan->alasan),
                    'id_pengguna' => Auth::user()->id_pengguna ?? 'USR-001',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $keteranganHasil[] = "Transfer {$transferQty} unit dari {$gudangPusat->nama_toko} ({$idTransfer})";
            }

            // 2. Alokasi Kekurangan Pembelian ke Supplier (jika ada)
            // Dibuat sebagai usulan PO menunggu persetujuan Pemilik (Admin)
            if ($pembelianQty > 0) {
                $prefixPo = 'PO-' . date('Ymd');
                $lastPo = DB::table('pembelian')->where('id_pembelian', 'like', $prefixPo . '-%')->orderBy('id_pembelian', 'desc')->first();
                $numPo = $lastPo ? ((int) substr($lastPo->id_pembelian, -3) + 1) : 1;
                $idPo = $prefixPo . '-' . str_pad($numPo, 3, '0', STR_PAD_LEFT);

                $harga = (float) $validated['harga_satuan'];
                $total = $harga * $pembelianQty;

                DB::table('pembelian')->insert([
                    'id_pembelian' => $idPo,
                    'id_supplier' => $validated['id_supplier'],
                    'id_pengguna' => Auth::user()->id_pengguna ?? 'USR-001',
                    'tanggal_pembelian' => date('Y-m-d'),
                    'total_pembelian' => $total,
                    'status' => 'menunggu_persetujuan',
                    'catatan' => "[Pengajuan {$pengajuan->id_pengajuan} untuk {$pengajuan->lokasi_pemohon}] " . ($validated['catatan'] ?? $pengajuan->alasan),
                ]);

                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => substr($idPo . '-D01', 0, 25),
                    'id_pembelian' => $idPo,
                    'id_barang' => $pengajuan->id_barang,
                    'jumlah' => $pembelianQty,
                    'harga_beli' => $harga,
                    'subtotal' => $total,
                ]);

                $keteranganHasil[] = "Usulan Pembelian {$pembelianQty} unit ke supplier ({$idPo}) menunggu persetujuan Pemilik";
            }

            // Update status pengajuan ke 'dalam pemenuhan'
            DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->update([
                'status' => 'dalam pemenuhan',
                'jumlah_transfer' => $transferQty,
                'jumlah_pembelian' => $pembelianQty,
                'id_transfer' => $idTransfer,
                'id_pembelian' => $idPo,
                'tindakan_arah' => ($transferQty > 0 && $pembelianQty > 0) ? 'kombinasi' : ($transferQty > 0 ? 'transfer' : 'pembelian'),
                'hasil_pemeriksaan' => implode(' & ', $keteranganHasil),
                'updated_at' => now(),
            ]);
        });

        return redirect()->back()->with('success', "Pemeriksaan pengajuan {$idPengajuan} berhasil diproses. Status beralih ke 'dalam pemenuhan'.");
    }

    /**
     * 2. Persetujuan Pembelian oleh Pemilik (Admin)
     * Hanya pengguna berwenang (role: 'pemilik') yang dapat menyetujui / menolak usulan pembelian.
     */
    public function approve(Request $request, $idPembelian)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang memberikan keputusan persetujuan pembelian.');
        }

        $validated = $request->validate([
            'status' => 'required|in:disetujui,ditolak',
            'catatan' => 'nullable|string|max:255'
        ]);

        $po = DB::table('pembelian')->where('id_pembelian', $idPembelian)->first();
        if (!$po) {
            return redirect()->back()->with('error', 'Data pembelian tidak ditemukan.');
        }

        if (in_array($po->status, ['diterima', 'diterima_sebagian'])) {
            return redirect()->back()->with('error', 'Pembelian yang sudah dalam proses penerimaan tidak dapat diubah status persetujuannya.');
        }

        DB::table('pembelian')->where('id_pembelian', $idPembelian)->update([
            'status' => $validated['status'],
            'catatan' => $validated['catatan'] ? ($po->catatan ? $po->catatan . ' | [ACC Pemilik: ' . $validated['catatan'] . ']' : '[ACC Pemilik: ' . $validated['catatan'] . ']') : $po->catatan
        ]);

        $label = $validated['status'] === 'disetujui' ? 'disetujui' : 'ditolak';
        return redirect()->back()->with('success', "Usulan Pembelian {$idPembelian} telah {$label} oleh Pemilik.");
    }

    /**
     * 3. Pembuatan PO Langsung
     */
    public function buatPo(Request $request)
    {
        $validated = $request->validate([
            'id_supplier' => 'required|string|exists:supplier,id_supplier',
            'tanggal_pembelian' => 'required|date',
            'catatan' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.id_barang' => 'required|string|exists:barang,id_barang',
            'items.*.jumlah' => 'required|integer|min:1',
            'items.*.harga_beli' => 'required|numeric|min:0',
        ]);

        $user = Auth::user();
        $prefix = 'PO-' . date('Ymd');
        $lastPo = DB::table('pembelian')->where('id_pembelian', 'like', $prefix . '-%')->orderBy('id_pembelian', 'desc')->first();
        $num = $lastPo ? ((int) substr($lastPo->id_pembelian, -3) + 1) : 1;
        $idPo = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        $totalPembelian = 0;
        foreach ($validated['items'] as $item) {
            $totalPembelian += ($item['jumlah'] * $item['harga_beli']);
        }

        // Jika dibuat langsung oleh pemilik -> disetujui, jika dibuat oleh staf -> menunggu_persetujuan pemilik
        $initialStatus = ($user && $user->role === 'pemilik') ? 'disetujui' : 'menunggu_persetujuan';

        DB::transaction(function () use ($idPo, $validated, $user, $totalPembelian, $initialStatus) {
            DB::table('pembelian')->insert([
                'id_pembelian' => $idPo,
                'id_supplier' => $validated['id_supplier'],
                'id_pengguna' => $user->id_pengguna ?? 'USR-001',
                'tanggal_pembelian' => $validated['tanggal_pembelian'],
                'total_pembelian' => $totalPembelian,
                'status' => $initialStatus,
                'catatan' => $validated['catatan'] ?? null,
            ]);

            $index = 1;
            foreach ($validated['items'] as $item) {
                $detailId = substr($idPo . '-D' . str_pad($index++, 2, '0', STR_PAD_LEFT), 0, 25);
                DB::table('detail_pembelian')->insert([
                    'id_detail_pembelian' => $detailId,
                    'id_pembelian' => $idPo,
                    'id_barang' => $item['id_barang'],
                    'jumlah' => $item['jumlah'],
                    'harga_beli' => $item['harga_beli'],
                    'subtotal' => $item['jumlah'] * $item['harga_beli']
                ]);
            }
        });

        $msg = $initialStatus === 'disetujui'
            ? "Pesanan Pembelian {$idPo} berhasil diterbitkan (Status: Disetujui Pemilik)."
            : "Usulan Pembelian {$idPo} berhasil diajukan dan menunggu keputusan persetujuan Pemilik.";

        return redirect()->back()->with('success', $msg);
    }

    /**
     * 4. Penerimaan Barang Supplier
     * Pisahkan informasi:
     * - Jumlah dipesan.
     * - Jumlah yang sudah diterima sebelumnya.
     * - Jumlah datang pada penerimaan saat ini.
     * - Jumlah diterima dalam kondisi layak.
     * - Jumlah ditolak atau rusak.
     * - Sisa pesanan yang belum dipenuhi.
     * Stok tersedia hanya bertambah sebesar jumlah layak yang dikonfirmasi.
     * Barang ditolak tidak menambah stok tersedia dan dicatat untuk tindak lanjut.
     * Cegah penerimaan melebihi sisa pesanan dan cegah konfirmasi yang sama menambah stok dua kali.
     */
    public function simpanPenerimaan(Request $request)
    {
        $validated = $request->validate([
            'id_pembelian' => 'required|string|exists:pembelian,id_pembelian',
            'id_barang' => 'required|string|exists:barang,id_barang',
            'jumlah_datang' => 'required|integer|min:1',
            'jumlah_layak' => 'required|integer|min:0',
            'jumlah_ditolak' => 'nullable|integer|min:0',
            'kondisi_barang' => 'required|string|max:50',
            'lokasi_penerimaan' => 'required|string|max:50',
            'catatan' => 'nullable|string|max:255',
        ]);

        $jumlahDatang = (int) $validated['jumlah_datang'];
        $jumlahLayak = (int) $validated['jumlah_layak'];
        $jumlahDitolak = (int) ($validated['jumlah_ditolak'] ?? 0);

        if ($jumlahLayak + $jumlahDitolak !== $jumlahDatang) {
            return redirect()->back()->with('error', "Total barang layak ({$jumlahLayak}) dan ditolak ({$jumlahDitolak}) harus sama dengan jumlah barang yang datang ({$jumlahDatang}).");
        }

        try {
            DB::transaction(function () use ($validated, $jumlahDatang, $jumlahLayak, $jumlahDitolak) {
                // Lock row pembelian untuk mencegah race condition & double confirmation
                $po = DB::table('pembelian')
                    ->where('id_pembelian', $validated['id_pembelian'])
                    ->lockForUpdate()
                    ->first();

                if (!$po) {
                    throw new Exception('Data PO tidak ditemukan.');
                }

                if (!in_array($po->status, ['disetujui', 'diterima_sebagian'])) {
                    throw new Exception('Hanya PO dengan status Disetujui Pemilik yang dapat diproses penerimaan barangnya.');
                }

                $detailPo = DB::table('detail_pembelian')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('id_barang', $validated['id_barang'])
                    ->first();

                if (!$detailPo) {
                    throw new Exception('Barang tidak terdapat dalam rincian PO ini.');
                }

                // Hitung jumlah yang sudah diterima layak sebelumnya
                $sudahDiterimaLayak = (int) DB::table('penerimaan_barang')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('id_barang', $validated['id_barang'])
                    ->sum(DB::raw('COALESCE(jumlah_layak, jumlah_diterima)'));

                $sisaPesanan = $detailPo->jumlah - $sudahDiterimaLayak;

                if ($jumlahLayak > $sisaPesanan) {
                    throw new Exception("Jumlah layak ({$jumlahLayak}) melebihi sisa pesanan yang belum dipenuhi ({$sisaPesanan} unit).");
                }

                $prefix = 'RCV-' . date('Ymd');
                $lastRcv = DB::table('penerimaan_barang')->where('id_penerimaan', 'like', $prefix . '-%')->orderBy('id_penerimaan', 'desc')->first();
                $num = $lastRcv ? ((int) substr($lastRcv->id_penerimaan, -3) + 1) : 1;
                $idPenerimaan = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

                // 1. Simpan catatan penerimaan fisik
                DB::table('penerimaan_barang')->insert([
                    'id_penerimaan' => $idPenerimaan,
                    'id_pembelian' => $po->id_pembelian,
                    'id_barang' => $detailPo->id_barang,
                    'jumlah_dipesan' => $detailPo->jumlah,
                    'jumlah_diterima' => $jumlahDatang,
                    'jumlah_layak' => $jumlahLayak,
                    'jumlah_ditolak' => $jumlahDitolak,
                    'kondisi_barang' => $validated['kondisi_barang'],
                    'lokasi_penerimaan' => $validated['lokasi_penerimaan'],
                    'catatan' => $validated['catatan'] ?? null,
                    'diterima_oleh' => Auth::user()->username ?? 'Staf Gudang',
                    'tanggal_terima' => date('Y-m-d'),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                // 2. Tambah stok HANYA sebesar jumlah layak yang dikonfirmasi
                if ($jumlahLayak > 0) {
                    $idTokoPenerimaan = InventoryService::resolveIdToko($validated['lokasi_penerimaan']);
                    $supplierName = DB::table('supplier')->where('id_supplier', $po->id_supplier)->value('nama_supplier') ?? 'Supplier';

                    InventoryService::adjustStock(
                        idBarang: $detailPo->id_barang,
                        idToko: $idTokoPenerimaan,
                        qtyDelta: $jumlahLayak,
                        jenisMutasi: 'Penerimaan Supplier',
                        rujukanTransaksi: $po->id_pembelian,
                        keterangan: "Penerimaan PO {$po->id_pembelian} ({$idPenerimaan}). Layak: {$jumlahLayak}, Ditolak: {$jumlahDitolak}. Kondisi: {$validated['kondisi_barang']}",
                        lokasiAsal: $supplierName,
                        lokasiTujuan: $validated['lokasi_penerimaan'],
                        idPengguna: Auth::user()->id_pengguna ?? 'USR-001'
                    );

                    // Update harga beli master barang jika ada
                    DB::table('barang')->where('id_barang', $detailPo->id_barang)->update([
                        'harga_beli' => $detailPo->harga_beli
                    ]);
                }

                // 3. Evaluasi status PO: Apakah semua item dalam PO telah terpenuhi layak
                $allDetails = DB::table('detail_pembelian')->where('id_pembelian', $po->id_pembelian)->get();
                $semuaLengkap = true;

                foreach ($allDetails as $d) {
                    $diterimaItem = (int) DB::table('penerimaan_barang')
                        ->where('id_pembelian', $po->id_pembelian)
                        ->where('id_barang', $d->id_barang)
                        ->sum(DB::raw('COALESCE(jumlah_layak, jumlah_diterima)'));

                    if ($diterimaItem < $d->jumlah) {
                        $semuaLengkap = false;
                        break;
                    }
                }

                $newPoStatus = $semuaLengkap ? 'diterima' : 'diterima_sebagian';
                DB::table('pembelian')->where('id_pembelian', $po->id_pembelian)->update([
                    'status' => $newPoStatus
                ]);

                // 4. Periksa apakah PO ini terkait pengajuan kebutuhan yang kini dapat diselesaikan
                $pengajuanTerkait = DB::table('pengajuan_kebutuhan')
                    ->where('id_pembelian', $po->id_pembelian)
                    ->where('status', 'dalam pemenuhan')
                    ->first();

                if ($pengajuanTerkait && $newPoStatus === 'diterima') {
                    // Cek jika ada transfer terkait, apakah transfer juga sudah selesai
                    $transferSelesai = true;
                    if ($pengajuanTerkait->id_transfer) {
                        $trf = DB::table('transfer_barang')->where('id_transfer', $pengajuanTerkait->id_transfer)->first();
                        $transferSelesai = $trf && in_array($trf->status, ['Diterima Lengkap', 'Selesai']);
                    }

                    if ($transferSelesai) {
                        DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuanTerkait->id_pengajuan)->update([
                            'status' => 'selesai',
                            'updated_at' => now(),
                        ]);
                    }
                }
            });

            return redirect()->back()->with('success', "Penerimaan barang PO {$validated['id_pembelian']} berhasil dicatat. Stok bertambah {$jumlahLayak} unit kondisi layak. Barang ditolak: {$jumlahDitolak} unit.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
