<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Un jeton JWT reste valable jusqu'à son expiration : un compte désactivé est donc refusé ici. */
class CompteActif
{
    public function handle(Request $request, Closure $next)
    {
        abort_if((bool) $request->user()?->restraction, 401, 'Ce compte est désactivé.');

        return $next($request);
    }
}
