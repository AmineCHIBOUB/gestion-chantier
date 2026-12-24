<?php

use App\Http\Controllers\UserController;
use App\Http\Controllers\TypeUserController;
use App\Http\Controllers\PointageController;
use App\Http\Controllers\PlanController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\HabiliteController;
use App\Http\Controllers\DemandecongeController;
use App\Http\Controllers\AutorisationController;
use App\Http\Controllers\AffectationController;
use App\Http\Controllers\ChantierController;
use Illuminate\Support\Facades\Route;

// Route publique : connexion, limitée à 5 essais par minute
Route::post('user/login', [UserController::class, 'login'])->middleware('throttle:5,1');

// Tout utilisateur connecté. Les contrôleurs vérifient qu'il s'agit de ses propres données.
Route::middleware('auth:api')->group(function () {
    Route::post('user/logout', [UserController::class, 'logout']);
    Route::post('user/verifyToken', [UserController::class, 'verifyToken']);
    Route::get('/user/{id}', [UserController::class, 'show']);
    Route::get('/users/{id}/chantiers', [UserController::class, 'chantiersUtilisateur']);

    Route::get('/chantier/{id}', [ChantierController::class, 'getChantierById']);
    Route::get('/affectations/user/{id}', [AffectationController::class, 'getByUser']);
    Route::get('/chantier/{id}/plans', [PlanController::class, 'parChantier']);
    Route::get('/plans/{id}', [PlanController::class, 'show']);
    Route::get('/autorisation', [AutorisationController::class, 'index']);
    Route::get('/autorisation/{id}', [AutorisationController::class, 'show']);
    Route::get('/notification', [NotificationController::class, 'getAll']);

    Route::post('/demandeconge/create', [DemandecongeController::class, 'create']);
    Route::put('/demandeconge/annulation', [DemandecongeController::class, 'annulation']);
    Route::get('/demandeconge/{id}', [DemandecongeController::class, 'getcongbyid']);

    Route::prefix('habilite')->group(function () {
        Route::get('/HabiliteUploads/{id}', [HabiliteController::class, 'show']);
        Route::get('/{userIdUser}', [HabiliteController::class, 'index']);
        Route::post('/', [HabiliteController::class, 'store']);
        Route::put('/{id}', [HabiliteController::class, 'update']);
        Route::delete('/{id}', [HabiliteController::class, 'destroy']);
    });
});

// Administrateurs uniquement
Route::middleware(['auth:api', 'admin'])->group(function () {
    Route::get('/user', [UserController::class, 'index']);
    Route::post('/user/create', [UserController::class, 'create']);
    Route::put('/user/{id}', [UserController::class, 'update']);
    Route::delete('/user/{id}', [UserController::class, 'delete']);

    Route::get('/type-user', [TypeUserController::class, 'index']);
    Route::post('/type-user/create', [TypeUserController::class, 'create']);
    Route::put('/type-user/update/{id}', [TypeUserController::class, 'update']);
    Route::delete('/type-user/delete/{id}', [TypeUserController::class, 'delete']);
    Route::get('/type-user/{id}', [TypeUserController::class, 'getById']);

    Route::post('/pointage', [PointageController::class, 'create']);
    Route::get('/pointage', [PointageController::class, 'getAll']);

    Route::get('/plans', [PlanController::class, 'index']);
    Route::post('/plans', [PlanController::class, 'store']);
    Route::put('/plans/{id}', [PlanController::class, 'update']);
    Route::delete('/plans/{id}', [PlanController::class, 'destroy']);

    Route::post('/notification', [NotificationController::class, 'create']);

    Route::get('/demandeconge', [DemandecongeController::class, 'getconge']);
    Route::put('/demandeconge/refuser', [DemandecongeController::class, 'refuser']);
    Route::put('/demandeconge/validation', [DemandecongeController::class, 'validation']);

    Route::get('/chantiers', [ChantierController::class, 'getAllChantiers']);
    Route::post('/chantier/create', [ChantierController::class, 'create']);
    Route::put('/chantier/update/{id}', [ChantierController::class, 'update']);
    Route::delete('/chantier/{id}', [ChantierController::class, 'delete']);

    Route::post('/autorisation', [AutorisationController::class, 'store']);
    Route::put('/autorisation/{id}', [AutorisationController::class, 'update']);
    Route::delete('/autorisation/{id}', [AutorisationController::class, 'destroy']);

    Route::get('/affectations', [AffectationController::class, 'index']);
    Route::post('/affectations', [AffectationController::class, 'create']);
    Route::get('/affectations/{id}', [AffectationController::class, 'show']);
    Route::put('/affectations/{id}', [AffectationController::class, 'update']);
    Route::delete('/affectations/{id}', [AffectationController::class, 'delete']);
});
