<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();
        abort_unless($user, 403);

        abort_unless($user->approval_status === 'approved', 403);

        if ($user->role !== $role) {
            if ($request->isMethod('GET')) {
                $destination = match ($user->role) {
                    'admin' => 'dashboard',
                    'staff' => 'staff-portal.index',
                    default => 'customer-portal.index',
                };

                return to_route($destination);
            }

            abort(403);
        }

        return $next($request);
    }
}
