<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pembelian;
use App\Models\DetailPembelian;
use App\Models\Barang;
use App\Models\MutasiStok;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PembelianController extends Controller
{
    public function index()
    {
        return response()->json(Pembelian::with(['supplier', 'detail'])->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'tanggal_pembelian' => 'required',
            'items'             => 'required|array|min:1',
        ]);

        DB::beginTransaction();
        try {
            $idPembelian = 'PBL-' . strtoupper(Str::random(6));
            $total = 0;

            $pembelian = Pembelian::create([
                'id_pembelian'      => $idPembelian,
                'id_supplier'       => $request->id_supplier,
                'id_pengguna'       => $request->id_pengguna,
                'tanggal_pembelian' => $request->tanggal_pembelian,
                'total_pembelian'   => 0,
            ]);

            foreach ($request->items as $item) {
                $subtotal = $item['jumlah'] * $item['harga_beli'];
                $total += $subtotal;

                DetailPembelian::create([
                    'id_detail_pembelian' => 'DPB-' . strtoupper(Str::random(6)),
                    'id_pembelian'        => $idPembelian,
                    'id_barang'           => $item['id_barang'],
                    'jumlah'              => $item['jumlah'],
                    'harga_beli'          => $item['harga_beli'],
                    'subtotal'            => $subtotal,
                ]);

                // Update stok barang
                $barang = Barang::find($item['id_barang']);
                if ($barang) {
                    $newStok = $barang->stok_gudang + $item['jumlah'];
                    $barang->update([
                        'stok_gudang' => $newStok,
                        'total_stok'  => $newStok + $barang->stok_toko,
                    ]);

                    MutasiStok::create([
                        'id_mutasi'     => 'MUT-' . strtoupper(Str::random(6)),
                        'id_barang'     => $barang->id_barang,
                        'tanggal_mutasi'=> $request->tanggal_pembelian,
                        'jenis_mutasi'  => 'Masuk',
                        'jumlah'        => $item['jumlah'],
                        'keterangan'    => 'Pembelian ' . $idPembelian,
                    ]);
                }
            }

            $pembelian->update(['total_pembelian' => $total]);
            DB::commit();

            return response()->json(['success' => true, 'data' => $pembelian->load('detail')], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function destroy($id)
    {
        Pembelian::findOrFail($id)->delete();
        return response()->json(['success' => true]);
    }
}
