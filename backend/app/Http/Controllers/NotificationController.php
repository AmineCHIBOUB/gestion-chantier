<?php

namespace App\Http\Controllers;

use App\Models\Chantier;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /** Un message de l'administrateur à l'équipe d'un chantier. */
    public function create(Request $request)
    {
        $d = $request->validate(['chantier' => 'required|exists:chantier,id_Chantier', 'message' => 'required|string|max:500']);
        Notification::pour(Chantier::find($d['chantier']), $d['message']);

        return response()->json(['error' => false, 'message' => 'Message envoyé'], 201);
    }

    /** L'administrateur voit tout, un collaborateur seulement ses chantiers. */
    public function getAll(Request $request)
    {
        $user = $request->user();

        return Notification::when(!$user->isAdmin(), fn ($q) => $q->whereIn('chantierIdChantier', $user->chantiers()->select('chantier.id_Chantier')))
            ->orderByDesc('id_notification')->limit(30)->get();
    }
}
