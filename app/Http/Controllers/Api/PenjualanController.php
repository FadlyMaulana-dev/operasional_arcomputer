<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Penjualan;
use App\Models\DetailPenjualan;
use App\Models\Barang;
use App\Models\MutasiStok;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PenjualanController extends Controller
{
    public function index()
    {
        return response()->json(Penjualan::with(['pelanggan', 'detail.barang'])->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'tanggal_penjualan' => 'required',
            'items'             => 'required|array|min:1',
        ]);

        DB::beginTransaction();
        try {
            $idPenjualan = 'TRX-' . strtoupper(Str::random(6));
            $total = 0;

            $penjualan = Penjualan::create([
                'id_penjualan'      => $idPenjualan,
                'id_pelanggan'      => $request->id_pelanggan,
                'id_pengguna'       => $request->id_pengguna,
                'tanggal_penjualan' => $request->tanggal_penjualan,
                'metode_pembayaran' => $request->metode_pembayaran ?? 'Tunai',
                'total_bayar'       => 0,
            ]);

            foreach ($request->items as $item) {
                $subtotal = $item['jumlah'] * $item['harga'];
                $total += $subtotal;

                DetailPenjualan::create([
                    'id_detail_penjualan' => 'DPJ-' . strtoupper(Str::random(6)),
                    'id_penjualan'        => $idPenjualan,
                    'id_barang'           => $item['id_barang'],
                    'jumlah'              => $item['jumlah'],
                    'harga'               => $item['harga'],
                    'subtotal'            => $subtotal,
                ]);

                // Kurangi stok
                $barang = Barang::find($item['id_barang']);
                if ($barang) {
                    $newStok = max(0, $barang->stok_toko - $item['jumlah']);
                    $barang->update([
                        'stok_toko'  => $newStok,
                        'total_stok' => $barang->stok_gudang + $newStok,
                    ]);

                    MutasiStok::create([
                        'id_mutasi'     => 'MUT-' . strtoupper(Str::random(6)),
                        'id_barang'     => $barang->id_barang,
                        'tanggal_mutasi'=> $request->tanggal_penjualan,
                        'jenis_mutasi'  => 'Keluar',
                        'jumlah'        => $item['jumlah'],
                        'keterangan'    => 'Penjualan ' . $idPenjualan,
                    ]);
                }
            }

            $penjualan->update(['total_bayar' => $total]);
            DB::commit();

            return response()->json(['success' => true, 'data' => $penjualan->load('detail')], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function destroy($id)
    {
        Penjualan::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
