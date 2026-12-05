<?php

namespace App\Http\Controllers;

use App\Models\Toko;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Exception;

class StokBarangController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->query('search');
        $kategoriId = $request->query('kategori');
        $lokasiFilter = $request->query('lokasi'); // 'semua' atau id_toko
        $tab = $request->query('tab', 'semua');
        $subfilter = $request->query('filter'); // 'pengiriman', 'selisih', dll

        $gudangPusat = InventoryService::getGudangPusat();

        // 1. Data Stok Barang
        $stokQuery = DB::table('barang as b')
            ->leftJoin('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->select(
                'b.id_barang',
                'b.barcode',
                'b.nama_barang',
                'b.merek',
                'b.tipe',
                'b.satuan',
                'b.is_active',
                'k.id_kategori',
                'k.nama_kategori',
                'b.stok_gudang',
                'b.stok_toko',
                'b.total_stok',
                'b.stok_minimum',
                DB::raw("CASE WHEN b.total_stok <= COALESCE(b.stok_minimum, 5) THEN 'Kritis' ELSE 'Aman' END AS status_stok")
            );

        if ($search) {
            $stokQuery->where(function ($q) use ($search) {
                $q->where('b.id_barang', 'like', "%{$search}%")
                  ->orWhere('b.barcode', 'like', "%{$search}%")
                  ->orWhere('b.nama_barang', 'like', "%{$search}%")
                  ->orWhere('b.merek', 'like', "%{$search}%")
                  ->orWhere('b.tipe', 'like', "%{$search}%");
            });
        }

        if ($kategoriId) {
            $stokQuery->where('b.id_kategori', $kategoriId);
        }

        $stok_barang = $stokQuery->orderBy('b.nama_barang')->get();

        // 2. Daftar Lokasi Penyimpanan Aktif
        $daftarToko = DB::table('toko')->where('is_active', 1)->orderBy('is_pusat', 'desc')->orderBy('nama_toko', 'asc')->get();

        // 3. Stok Per Cabang
        $stokPerTokoRaw = DB::table('stok_per_toko')->get()->groupBy('id_barang');

        $stok_per_toko = $stok_barang->map(function ($item) use ($stokPerTokoRaw, $daftarToko, $gudangPusat) {
            $itemArray = (array) $item;
            $tokoStokMap = [];
            $records = $stokPerTokoRaw[$item->id_barang] ?? collect();
            foreach ($daftarToko as $toko) {
                $rec = $records->firstWhere('id_toko', $toko->id_toko);
                if ($rec) {
                    $tokoStokMap[$toko->id_toko] = (int)$rec->jumlah;
                } else {
                    $tokoStokMap[$toko->id_toko] = $toko->id_toko === $gudangPusat->id_toko ? (int)$item->stok_gudang : (int)$item->stok_toko;
                }
            }
            $itemArray['stok_per_lokasi'] = $tokoStokMap;
            return $itemArray;
        });

        // 4. Peringatan Stok Kritis (stok <= batas minimum)
        $stok_kritis = DB::table('barang as b')
            ->leftJoin('kategori as k', 'k.id_kategori', '=', 'b.id_kategori')
            ->select(
                'b.id_barang',
                'b.nama_barang',
                'b.merek',
                'b.satuan',
                'k.nama_kategori',
                'b.stok_gudang',
                'b.stok_toko',
                'b.total_stok',
                'b.stok_minimum',
                DB::raw("(COALESCE(b.stok_minimum, 5) - b.total_stok) as defisit")
            )
            ->where('b.is_active', 1)
            ->whereRaw('b.total_stok <= COALESCE(b.stok_minimum, 5)')
            ->orderBy('b.total_stok', 'asc')
            ->get();

        // 5. Riwayat Transfer Barang
        $transferQuery = DB::table('transfer_barang as t')
            ->join('barang as b', 'b.id_barang', '=', 't.id_barang')
            ->select('t.*', 'b.nama_barang', 'b.satuan');

        if ($subfilter === 'pengiriman') {
            $transferQuery->where('t.status', 'Dalam Pengiriman');
        } elseif ($subfilter === 'selisih') {
            $transferQuery->where(function ($q) {
                $q->where('t.status', 'Diterima Berselisih')
                  ->orWhere('t.status_selisih', 'menunggu_penyelesaian')
                  ->orWhere('t.selisih', '>', 0);
            });
        }

        $transfer_list = $transferQuery->orderBy('t.created_at', 'desc')->limit(150)->get();

        // 6. Riwayat Stock Opname
        $opname_list = DB::table('stock_opname as so')
            ->join('barang as b', 'b.id_barang', '=', 'so.id_barang')
            ->select('so.*', 'b.nama_barang', 'b.satuan')
            ->orderBy('so.tanggal_opname', 'desc')
            ->limit(100)
            ->get();

        $kategoriList = DB::table('kategori')->orderBy('nama_kategori')->get();

        return Inertia::render('stok/index', [
            'stok_barang' => $stok_per_toko,
            'daftar_toko' => $daftarToko,
            'stok_kritis' => $stok_kritis,
            'transfer_list' => $transfer_list,
            'opname_list' => $opname_list,
            'kategori_list' => $kategoriList,
            'gudangPusat' => $gudangPusat,
            'userRole' => Auth::user()->role ?? 'gudang',
            'filters' => [
                'search' => $search,
                'kategori' => $kategoriId,
                'lokasi' => $lokasiFilter ?? 'semua',
                'tab' => $tab,
                'filter' => $subfilter
            ]
        ]);
    }

    public function updateMinimum(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'stok_minimum' => 'required|integer|min:0',
        ]);

        DB::table('barang')->where('id_barang', $validated['id_barang'])->update([
            'stok_minimum' => $validated['stok_minimum']
        ]);

        return redirect()->back()->with('success', 'Batas minimum stok berhasil diperbarui.');
    }

    /**
     * Permintaan Transfer Barang Antarlokasi
     * - Gunakan satu nomor transfer untuk pengiriman dan penerimaan.
     * - Lokasi asal dan tujuan harus berbeda.
     * - Permintaan awal belum memotong stok (stok dipotong saat pengiriman dikonfirmasi).
     */
    public function transferRequest(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'lokasi_asal' => 'required|string',
            'lokasi_tujuan' => 'required|string|different:lokasi_asal',
            'jumlah_minta' => 'required|integer|min:1',
            'catatan' => 'nullable|string|max:255',
        ]);

        $idTokoAsal = InventoryService::resolveIdToko($validated['lokasi_asal']);
        $idTokoTujuan = InventoryService::resolveIdToko($validated['lokasi_tujuan']);

        if ($idTokoAsal === $idTokoTujuan) {
            return redirect()->back()->with('error', 'Lokasi asal dan lokasi tujuan transfer tidak boleh sama.');
        }

        $prefix = 'TRF-' . date('Ymd');
        $lastTrf = DB::table('transfer_barang')->where('id_transfer', 'like', $prefix . '-%')->orderBy('id_transfer', 'desc')->first();
        $num = $lastTrf ? ((int) substr($lastTrf->id_transfer, -3) + 1) : 1;
        $idTransfer = $prefix . '-' . str_pad($num, 3, '0', STR_PAD_LEFT);

        DB::table('transfer_barang')->insert([
            'id_transfer' => $idTransfer,
            'id_barang' => $validated['id_barang'],
            'lokasi_asal' => $validated['lokasi_asal'],
            'lokasi_tujuan' => $validated['lokasi_tujuan'],
            'jumlah_minta' => $validated['jumlah_minta'],
            'jumlah_kirim' => 0,
            'jumlah_terima' => 0,
            'jumlah_terima_layak' => 0,
            'jumlah_rusak' => 0,
            'jumlah_kurang' => 0,
            'selisih' => 0,
            'status' => 'Diajukan',
            'status_selisih' => 'tidak_ada',
            'catatan' => $validated['catatan'] ?? null,
            'id_pengguna' => Auth::user()->id_pengguna ?? 'USR-001',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', "Permintaan transfer {$idTransfer} berhasil dibuat. Menunggu konfirmasi pengiriman.");
    }

    /**
     * Konfirmasi Pengiriman Transfer:
     * - Jumlah dikirim harus positif dan tidak melebihi stok asal saat konfirmasi.
     * - Konfirmasi pengiriman mengurangi stok asal dan mengubah status menjadi Dalam Pengiriman.
     * - Cegah konfirmasi ulang mengubah stok dua kali.
     */
    public function kirimTransfer(Request $request, $idTransfer)
    {
        try {
            DB::transaction(function () use ($request, $idTransfer) {
                // Lock row transfer untuk mencegah double confirmation
                $transfer = DB::table('transfer_barang')
                    ->where('id_transfer', $idTransfer)
                    ->lockForUpdate()
                    ->first();

                if (!$transfer) {
                    throw new Exception('Data transfer tidak ditemukan.');
                }

                if ($transfer->status !== 'Diajukan') {
                    throw new Exception('Pengiriman hanya dapat dikonfirmasi pada transfer berstatus Diajukan. Transfer ini sudah diproses.');
                }

                $validated = $request->validate([
                    'jumlah_kirim' => "required|integer|min:1|max:{$transfer->jumlah_minta}",
                    'catatan' => 'nullable|string|max:255'
                ]);

                $jumlahKirim = (int) $validated['jumlah_kirim'];
                $idTokoAsal = InventoryService::resolveIdToko($transfer->lokasi_asal);

                // Kurangi stok asal secara atomik dengan audit mutasi
                InventoryService::adjustStock(
                    idBarang: $transfer->id_barang,
                    idToko: $idTokoAsal,
                    qtyDelta: -$jumlahKirim,
                    jenisMutasi: 'Transfer Keluar',
                    rujukanTransaksi: $transfer->id_transfer,
                    keterangan: "Pengiriman transfer {$transfer->id_transfer} ({$jumlahKirim} unit) menuju {$transfer->lokasi_tujuan}",
                    lokasiAsal: $transfer->lokasi_asal,
                    lokasiTujuan: "Transit ({$transfer->lokasi_tujuan})",
                    idPengguna: Auth::user()->id_pengguna ?? 'USR-001'
                );

                // Update transfer status
                DB::table('transfer_barang')->where('id_transfer', $transfer->id_transfer)->update([
                    'jumlah_kirim' => $jumlahKirim,
                    'status' => 'Dalam Pengiriman',
                    'tanggal_kirim' => date('Y-m-d'),
                    'catatan' => $validated['catatan'] ? ($transfer->catatan ? $transfer->catatan . ' | ' . $validated['catatan'] : $validated['catatan']) : $transfer->catatan,
                    'updated_at' => now(),
                ]);
            });

            return redirect()->back()->with('success', "Transfer {$idTransfer} berhasil dikirim. Stok lokasi asal telah dipotong dan status berubah menjadi Dalam Pengiriman.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    /**
     * Konfirmasi Penerimaan Transfer:
     * - Konfirmasi penerimaan menambah stok tujuan sesuai jumlah layak yang diterima.
     * - Catat jumlah dikirim, diterima layak, rusak, belum diterima atau kurang, beserta keterangan.
     * - Jumlah yang dicatat pada penerimaan tidak boleh melampaui jumlah pengiriman.
     * - Transfer berselisih tetap membutuhkan tindak lanjut sebelum dinyatakan selesai.
     * - Jangan mengembalikan barang kurang atau rusak ke stok secara otomatis.
     * - Pengiriman dan penerimaan yang dikonfirmasi ulang tidak boleh mengubah stok lagi.
     */
    public function terimaTransfer(Request $request, $idTransfer)
    {
        try {
            DB::transaction(function () use ($request, $idTransfer) {
                // Lock row transfer untuk mencegah double confirmation
                $transfer = DB::table('transfer_barang')
                    ->where('id_transfer', $idTransfer)
                    ->lockForUpdate()
                    ->first();

                if (!$transfer) {
                    throw new Exception('Data transfer tidak ditemukan.');
                }

                if ($transfer->status !== 'Dalam Pengiriman') {
                    throw new Exception('Hanya transfer dengan status Dalam Pengiriman yang dapat diterima. Transfer ini sudah diselesaikan.');
                }

                $validated = $request->validate([
                    'jumlah_terima_layak' => "required|integer|min:0|max:{$transfer->jumlah_kirim}",
                    'jumlah_rusak' => "nullable|integer|min:0",
                    'jumlah_kurang' => "nullable|integer|min:0",
                    'catatan' => 'nullable|string|max:255'
                ]);

                $layak = (int) $validated['jumlah_terima_layak'];
                $rusak = (int) ($validated['jumlah_rusak'] ?? 0);
                $kurang = (int) ($validated['jumlah_kurang'] ?? 0);

                $totalPertanggungjawaban = $layak + $rusak + $kurang;
                if ($totalPertanggungjawaban > $transfer->jumlah_kirim) {
                    throw new Exception("Total pertanggungjawaban fisik ({$totalPertanggungjawaban}) melebihi jumlah yang dikirim ({$transfer->jumlah_kirim} unit).");
                }

                // Jika ada sisa belum dipertanggungjawabkan, hitung sebagai kurang
                if ($totalPertanggungjawaban < $transfer->jumlah_kirim) {
                    $kurang += ($transfer->jumlah_kirim - $totalPertanggungjawaban);
                }

                $selisih = $transfer->jumlah_kirim - $layak;
                $hasSelisih = ($selisih > 0);

                // Tambah stok tujuan HANYA sebesar jumlah layak yang dikonfirmasi
                if ($layak > 0) {
                    $idTokoTujuan = InventoryService::resolveIdToko($transfer->lokasi_tujuan);
                    InventoryService::adjustStock(
                        idBarang: $transfer->id_barang,
                        idToko: $idTokoTujuan,
                        qtyDelta: $layak,
                        jenisMutasi: 'Transfer Masuk',
                        rujukanTransaksi: $transfer->id_transfer,
                        keterangan: "Penerimaan transfer {$transfer->id_transfer}. Layak: {$layak}" . ($hasSelisih ? " (Terdapat selisih: Rusak {$rusak}, Kurang {$kurang})" : ""),
                        lokasiAsal: $transfer->lokasi_asal,
                        lokasiTujuan: $transfer->lokasi_tujuan,
                        idPengguna: Auth::user()->id_pengguna ?? 'USR-001'
                    );
                }

                // Tentukan status akhir transfer
                // Transfer berselisih tetap membutuhkan tindak lanjut sebelum dinyatakan selesai
                $statusFinal = $hasSelisih ? 'Diterima Berselisih' : 'Selesai';
                $statusSelisih = $hasSelisih ? 'menunggu_penyelesaian' : 'tidak_ada';

                DB::table('transfer_barang')->where('id_transfer', $transfer->id_transfer)->update([
                    'jumlah_terima' => $layak,
                    'jumlah_terima_layak' => $layak,
                    'jumlah_rusak' => $rusak,
                    'jumlah_kurang' => $kurang,
                    'selisih' => $selisih,
                    'status' => $statusFinal,
                    'status_selisih' => $statusSelisih,
                    'tanggal_terima' => date('Y-m-d'),
                    'catatan' => $validated['catatan'] ? ($transfer->catatan ? $transfer->catatan . ' | [Penerimaan: ' . $validated['catatan'] . ']' : '[Penerimaan: ' . $validated['catatan'] . ']') : $transfer->catatan,
                    'updated_at' => now(),
                ]);

                // Jika transfer terkait pengajuan kebutuhan, periksa pemenuhan
                $pengajuan = DB::table('pengajuan_kebutuhan')
                    ->where('id_transfer', $transfer->id_transfer)
                    ->where('status', 'dalam pemenuhan')
                    ->first();

                if ($pengajuan && !$hasSelisih) {
                    // Jika tidak ada PO terkait atau PO sudah diterima, selesaikan pengajuan
                    $poSelesai = true;
                    if ($pengajuan->id_pembelian) {
                        $po = DB::table('pembelian')->where('id_pembelian', $pengajuan->id_pembelian)->first();
                        $poSelesai = $po && in_array($po->status, ['diterima']);
                    }
                    if ($poSelesai) {
                        DB::table('pengajuan_kebutuhan')->where('id_pengajuan', $pengajuan->id_pengajuan)->update([
                            'status' => 'selesai',
                            'updated_at' => now()
                        ]);
                    }
                }
            });

            return redirect()->back()->with('success', "Konfirmasi penerimaan transfer {$idTransfer} berhasil disimpan.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    /**
     * Tindak Lanjut Penyelesaian Selisih Transfer:
     * - Transfer berselisih tetap membutuhkan tindak lanjut sebelum dinyatakan selesai.
     * - Simpan penyelesaian selisih, alasan, waktu, dan pengguna berwenang (Pemilik).
     * - Jangan mengembalikan barang kurang atau rusak ke stok secara otomatis.
     */
    public function selesaikanSelisih(Request $request, $idTransfer)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang menyelesaikan tindak lanjut selisih transfer.');
        }

        $validated = $request->validate([
            'tindakan_penyelesaian' => 'required|string|max:255',
            'alasan' => 'required|string|max:255',
        ]);

        $transfer = DB::table('transfer_barang')->where('id_transfer', $idTransfer)->first();
        if (!$transfer) {
            return redirect()->back()->with('error', 'Data transfer tidak ditemukan.');
        }

        if ($transfer->status_selisih !== 'menunggu_penyelesaian') {
            return redirect()->back()->with('error', 'Transfer ini tidak dalam status menunggu penyelesaian selisih.');
        }

        $catatanPenyelesaian = "Tindak lanjut selisih: {$validated['tindakan_penyelesaian']}. Alasan: {$validated['alasan']}.";

        DB::table('transfer_barang')->where('id_transfer', $idTransfer)->update([
            'status' => 'Selesai',
            'status_selisih' => 'selesai',
            'penyelesaian_selisih' => $catatanPenyelesaian,
            'diselesaikan_oleh' => $user->username ?? 'Pemilik Toko',
            'tanggal_selesai_selisih' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', "Selisih transfer {$idTransfer} telah diselesaikan oleh Pemilik dan dinyatakan Selesai.");
    }

    /**
     * Stock Opname: Pencatatan Fisik
     * - Pilih lokasi serta barang yang akan dihitung.
     * - Simpan stok sistem sebagai acuan, waktu penghitungan, stok fisik, dan selisih.
     * - Stok fisik harus berupa bilangan bulat tidak negatif.
     */
    public function simpanOpname(Request $request)
    {
        $validated = $request->validate([
            'id_barang' => 'required|string|exists:barang,id_barang',
            'lokasi' => 'required|string',
            'stok_fisik' => 'required|integer|min:0',
            'alasan' => 'required|string|max:255',
        ]);

        $barang = DB::table('barang')->where('id_barang', $validated['id_barang'])->first();
        $idToko = InventoryService::resolveIdToko($validated['lokasi']);
        $stokSistem = InventoryService::getStokLokasi($barang->id_barang, $idToko);

        $stokFisik = (int) $validated['stok_fisik'];
        $selisih = $stokFisik - $stokSistem;

        $idOpname = 'OPN-' . date('YmdHis') . '-' . strtoupper(Str::random(3));

        DB::table('stock_opname')->insert([
            'id_opname' => substr($idOpname, 0, 30),
            'id_barang' => $barang->id_barang,
            'lokasi' => $validated['lokasi'],
            'stok_sistem' => $stokSistem,
            'stok_fisik' => $stokFisik,
            'selisih' => $selisih,
            'alasan' => $validated['alasan'],
            'status' => 'Menunggu Konfirmasi',
            'tanggal_opname' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->back()->with('success', "Penghitungan fisik stock opname {$idOpname} berhasil dicatat (Acuan Sistem: {$stokSistem}, Fisik: {$stokFisik}, Selisih: {$selisih}). Menunggu persetujuan koreksi oleh Pemilik.");
    }

    /**
     * Konfirmasi Koreksi Stock Opname:
     * - Koreksi hanya dilakukan pengguna berwenang (Pemilik) dan wajib disertai alasan.
     * - Jika terdapat mutasi setelah acuan penghitungan dibuat, minta pemeriksaan ulang sebelum koreksi dikonfirmasi.
     * - Koreksi membuat mutasi baru dengan stok sebelum dan sesudah; riwayat sebelumnya tetap tersimpan.
     * - Konfirmasi ulang tidak membuat koreksi tambahan.
     */
    public function konfirmasiOpname(Request $request, $idOpname)
    {
        $user = Auth::user();
        if (!$user || $user->role !== 'pemilik') {
            return redirect()->back()->with('error', 'Akses Ditolak: Hanya Pemilik Toko yang berwenang mengonfirmasi koreksi stock opname.');
        }

        $validated = $request->validate([
            'keputusan' => 'required|in:setujui,tolak',
            'catatan' => 'nullable|string|max:255'
        ]);

        try {
            DB::transaction(function () use ($idOpname, $validated, $user) {
                // Lock row opname untuk mencegah double confirmation
                $opname = DB::table('stock_opname')
                    ->where('id_opname', $idOpname)
                    ->lockForUpdate()
                    ->first();

                if (!$opname) {
                    throw new Exception('Data stock opname tidak ditemukan.');
                }

                if ($opname->status !== 'Menunggu Konfirmasi') {
                    throw new Exception('Stock opname ini sudah dikonfirmasi sebelumnya dan tidak dapat diproses ulang.');
                }

                if ($validated['keputusan'] === 'tolak') {
                    DB::table('stock_opname')->where('id_opname', $idOpname)->update([
                        'status' => 'Ditolak',
                        'dikonfirmasi_oleh' => $user->username ?? 'Pemilik Toko',
                        'tanggal_konfirmasi' => now(),
                        'alasan' => $opname->alasan . ' [DITOLAK: ' . ($validated['catatan'] ?? 'Koreksi ditolak') . ']',
                        'updated_at' => now(),
                    ]);
                    return;
                }

                // PEMERIKSAAN KONSISTENSI MUTASI:
                // Jika terdapat mutasi setelah acuan penghitungan dibuat, minta pemeriksaan ulang sebelum koreksi dikonfirmasi
                $idToko = InventoryService::resolveIdToko($opname->lokasi);
                $currentStock = InventoryService::getStokLokasi($opname->id_barang, $idToko, lock: true);

                // Periksa apakah ada mutasi stok tercatat untuk barang & lokasi tersebut setelah waktu opname dibuat
                $tglOpname = Carbon::parse($opname->tanggal_opname);
                $hasInterveningMutasi = DB::table('mutasi_stok')
                    ->where('id_barang', $opname->id_barang)
                    ->where(function ($q) use ($tglOpname) {
                        $q->where('created_at', '>', $tglOpname)
                          ->orWhere('tanggal_mutasi', '>', $tglOpname->format('Y-m-d'));
                    })
                    ->exists();

                if ($hasInterveningMutasi || $currentStock !== (int)$opname->stok_sistem) {
                    // Update status stock opname agar staf melakukan pemeriksaan ulang
                    DB::table('stock_opname')->where('id_opname', $idOpname)->update([
                        'status' => 'Perlu Hitung Ulang',
                        'updated_at' => now(),
                    ]);

                    throw new Exception("Peringatan: Terdapat mutasi/pergerakan stok setelah acuan penghitungan dibuat ({$tglOpname->format('d/m/Y H:i')}). Stok sistem saat ini ({$currentStock}) berbeda dari acuan awal ({$opname->stok_sistem}). Mohon lakukan pemeriksaan dan penghitungan ulang fisik sebelum koreksi disetujui.");
                }

                // Terapkan koreksi stok atomik
                $selisih = (int) $opname->selisih;
                if ($selisih !== 0) {
                    InventoryService::adjustStock(
                        idBarang: $opname->id_barang,
                        idToko: $idToko,
                        qtyDelta: $selisih,
                        jenisMutasi: 'Koreksi Opname',
                        rujukanTransaksi: $opname->id_opname,
                        keterangan: "[Koreksi Opname {$opname->id_opname}] Stok sistem disesuaikan ke fisik ({$opname->stok_fisik}). Alasan: {$opname->alasan}" . ($validated['catatan'] ? " | ACC: {$validated['catatan']}" : ""),
                        lokasiAsal: $selisih < 0 ? $opname->lokasi : 'Penyesuaian Fisik',
                        lokasiTujuan: $selisih > 0 ? $opname->lokasi : 'Selisih Opname',
                        idPengguna: $user->id_pengguna ?? 'USR-001',
                        allowNegative: false
                    );
                }

                DB::table('stock_opname')->where('id_opname', $opname->id_opname)->update([
                    'status' => 'Disesuaikan',
                    'dikonfirmasi_oleh' => $user->username ?? 'Pemilik Toko',
                    'tanggal_konfirmasi' => now(),
                    'updated_at' => now(),
                ]);
            });

            if ($validated['keputusan'] === 'tolak') {
                return redirect()->back()->with('success', "Koreksi stock opname {$idOpname} telah ditolak.");
            }

            return redirect()->back()->with('success', "Konfirmasi koreksi opname {$idOpname} berhasil. Stok sistem telah disesuaikan dan riwayat mutasi baru tersimpan.");
        } catch (Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }
}
