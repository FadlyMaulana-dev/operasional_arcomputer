<?php

namespace App\Http\Controllers;

use App\Models\PenerimaanBarang;
use App\Models\SuratJalan;
use App\Services\SuratJalanWord;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class SuratJalanController extends Controller
{
    public function supplier(Request $request, string $penerimaan)
    {
        abort_unless(SuratJalan::diizinkan(), 403);
        $data = $request->validate([
            'nomor' => 'required|string|max:100',
            'lampiran' => [
                'bail', 'nullable', 'file', 'max:5120', 'extensions:pdf,jpg,jpeg,png',
                function ($attribute, $file, $fail) {
                    $mime = match (strtolower($file->getClientOriginalExtension())) {
                        'pdf' => 'application/pdf',
                        'jpg', 'jpeg' => 'image/jpeg',
                        'png' => 'image/png',
                        default => null,
                    };
                    if ($file->getMimeType() !== $mime || strlen($file->getClientOriginalName()) > 255) {
                        $fail('Isi file harus sesuai dengan ekstensi PDF, JPG, atau PNG dan nama file maksimal 255 byte.');
                    }
                },
            ],
        ], [
            'lampiran.max' => 'Ukuran lampiran maksimal 5 MB.',
            'lampiran.extensions' => 'Pilih file PDF, JPG, atau PNG.',
            'nomor.required' => 'Nomor surat jalan supplier wajib diisi.',
        ]);
        $path = null;
        try {
            DB::transaction(function () use ($penerimaan, $data, &$path) {
                PenerimaanBarang::lockForUpdate()->findOrFail($penerimaan);
                $doc = SuratJalan::withTrashed()->where('id_penerimaan', $penerimaan)->lockForUpdate()->first();
                if ($doc && ($doc->trashed() || $doc->path || $doc->nomor !== $data['nomor'] || empty($data['lampiran']))) {
                    throw ValidationException::withMessages(['nomor' => 'Surat jalan sudah tercatat. Periksa detail atau Sampah.']);
                }
                $doc ??= new SuratJalan(['id_penerimaan' => $penerimaan, 'nomor' => $data['nomor']]);
                if ($file = $data['lampiran'] ?? null) {
                    $path = $file->store('surat-jalan', 'local');
                    abort_unless($path, 500, 'Lampiran gagal disimpan.');
                    $doc->path = $path;
                    $doc->nama_file = $file->getClientOriginalName();
                }
                $doc->saveOrFail();
            });
        } catch (Throwable $e) {
            if ($path) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }

        return back()->with('success', 'Surat jalan supplier tersimpan.');
    }

    public function unduh(int $id, SuratJalanWord $word)
    {
        abort_unless(SuratJalan::diizinkan(), 403);
        $doc = SuratJalan::findOrFail($id);
        if ($doc->pengiriman_id) {
            $kirim = DB::table('pengiriman_transfer')->find($doc->pengiriman_id);
            abort_unless($kirim, 404);

            return response($word->buat($doc->nomor, $kirim), 200, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'Content-Disposition' => 'attachment; filename="'.$doc->nomor.'.docx"',
                'Cache-Control' => 'private, no-store',
            ]);
        }
        $disk = Storage::disk('local');
        abort_unless($doc->path && $disk->exists($doc->path), 404);

        return $disk->download($doc->path, $doc->nama_file, ['Cache-Control' => 'private, no-store']);
    }

    public function sampah(int $id)
    {
        abort_unless(SuratJalan::diizinkan(), 403);
        DB::transaction(fn () => SuratJalan::lockForUpdate()->findOrFail($id)->delete());

        return back()->with('success', 'Surat jalan dipindahkan ke Sampah.');
    }

    public function pulihkan(int $id)
    {
        abort_unless(SuratJalan::diizinkan(), 403);
        DB::transaction(fn () => SuratJalan::onlyTrashed()->lockForUpdate()->findOrFail($id)->restore());

        return back()->with('success', 'Surat jalan dipulihkan.');
    }

    public function permanen(Request $request, int $id)
    {
        abort_unless($request->user()?->role === 'pemilik', 403);
        DB::transaction(function () use ($id) {
            $doc = SuratJalan::onlyTrashed()->lockForUpdate()->findOrFail($id);
            $doc->forceDelete();
            if ($doc->path) {
                abort_unless(Storage::disk('local')->delete($doc->path), 500, 'Lampiran gagal dihapus.');
            }
        });

        return back()->with('success', 'Surat jalan dihapus permanen.');
    }
}
