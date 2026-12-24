<?php

use Illuminate\Support\Facades\Route;

// En production, l'interface compilée est dans public/ : toute adresse inconnue lui revient.
Route::fallback(function () {
    $interface = public_path('index.html');

    return is_file($interface)
        ? response()->file($interface, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-cache'])
        : response()->json(['application' => 'API Gestion de chantier', 'status' => 'ok']);
});
