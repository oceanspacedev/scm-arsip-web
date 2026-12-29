<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureApprovedUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Silakan masuk terlebih dahulu.'], 401);
        }

        if (!$user->isApproved() || !$user->permissionRole()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json(['success' => false, 'code' => 'account_inactive', 'message' => 'Akses akun tidak aktif.'], 403);
        }

        return $next($request);
    }
}
