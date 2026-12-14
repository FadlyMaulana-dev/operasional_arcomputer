<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        if (! $request->user()) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Endpoint transaksi API lama belum memiliki filter per cabang.
        if ($request->user()->role !== 'pemilik' && (!$request->user()->cabangAktif()
            || !$request->routeIs('kategori.*', 'supplier.*', 'pelanggan.*'))) {
            return response()->json(['message' => 'Gunakan halaman operasional sesuai cabang akun.'], 403);
        }

        if (in_array($request->user()->role, $roles)) {
            return $next($request);
        }

        // 'pemilik' memiliki akses ke semuanya (sebagai superadmin)
        if ($request->user()->role === 'pemilik') {
            return $next($request);
        }

        return response()->json(['message' => 'Forbidden. Anda tidak memiliki akses ke fitur ini.'], 403);
    }
}
