<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->alias(['admin' => \App\Http\Middleware\AdminMiddleware::class, 'actif' => \App\Http\Middleware\CompteActif::class]);
        $middleware->redirectGuestsTo(fn () => null); // une API répond 401, elle ne redirige pas
        $middleware->api(append: [\App\Http\Middleware\ModeDemo::class]);
        // Chez un hébergeur, l'adresse du visiteur est transmise par son proxy
        $middleware->trustProxies(at: env("TRUSTED_PROXIES"));
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->shouldRenderJsonWhen(fn ($request) => $request->is('api/*'));
    })->create();
