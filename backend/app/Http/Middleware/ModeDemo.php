<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Démonstration publique : pas de changement de compte ni de fichier déposé par un inconnu. */
class ModeDemo
{
    private const BLOQUES = [['PUT', 'api/user/mot-de-passe'], ['PUT', 'api/user/*'], ['DELETE', 'api/user/*']];

    public function handle(Request $request, Closure $next)
    {
        if (config('app.demo')) {
            foreach (self::BLOQUES as [$methode, $chemin]) {
                abort_if($request->isMethod($methode) && $request->is($chemin), 403, 'Action désactivée dans la démonstration en ligne.');
            }
            abort_if(count($request->allFiles()) > 0, 403, 'L’envoi de fichiers est désactivé dans la démonstration en ligne.');
        }

        return $next($request);
    }
}
