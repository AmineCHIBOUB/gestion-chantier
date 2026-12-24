<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Demandeconge;
use App\Models\Notification;
use Illuminate\Http\Request;

class AffectationController extends Controller
{
    public function index()
    {
        return response()->json(['data' => Affectation::with('chantier', 'user')->orderBy('date_debut')->get()]);
    }

    public function show($id)
    {
        return response()->json(['data' => Affectation::with('user', 'chantier')->findOrFail($id)]);
    }

    public function getByUser(Request $request, $id)
    {
        abort_unless($request->user()->peutAcceder($id), 403);

        return response()->json(['data' => Affectation::with('chantier')->where('userIdUser', $id)->orderBy('date_debut')->get()]);
    }

    public function create(Request $request)
    {
        $affectation = Affectation::create($this->donnees($request));
        $affectation->load('user', 'chantier');
        Notification::pour($affectation->chantier, "{$affectation->user->prenom} {$affectation->user->name} rejoint l'équipe.");

        return response()->json(['message' => 'Affectation enregistrée', 'data' => $affectation], 201);
    }

    public function update(Request $request, $id)
    {
        $affectation = Affectation::findOrFail($id);
        $affectation->update($this->donnees($request, $affectation->id_affectation));

        return response()->json(['message' => 'Affectation enregistrée', 'data' => $affectation->load('user', 'chantier')]);
    }

    public function delete($id)
    {
        Affectation::findOrFail($id)->delete();

        return response()->json(['message' => 'Affectation supprimée']);
    }

    /** Une personne ne peut pas être sur deux chantiers à la fois, ni affectée pendant ses congés. */
    private function donnees(Request $request, ?int $sauf = null): array
    {
        $d = $request->validate([
            'date_debut' => 'required|date',
            'date_fin' => 'required|date|after_or_equal:date_debut',
            'user' => 'required|exists:users,id_user',
            'chantier' => 'required|exists:chantier,id_Chantier',
        ], ['date_fin.after_or_equal' => 'La date de fin est avant la date de début.']);

        $chevauche = fn ($q) => $q->where('userIdUser', $d['user'])->whereDate('date_debut', '<=', $d['date_fin'])->whereDate('date_fin', '>=', $d['date_debut']);
        $autre = $chevauche(Affectation::with('chantier'))->when($sauf, fn ($q) => $q->whereKeyNot($sauf))->first();
        abort_if((bool) $autre, 422, "Cette personne est déjà affectée à « {$autre?->chantier->nom_chantier} » sur ces dates.");
        abort_if($chevauche(Demandeconge::where('validation', true)->where('annulation', false))->exists(), 422, 'Cette personne a un congé validé sur ces dates.');

        return ['date_debut' => $d['date_debut'], 'date_fin' => $d['date_fin'], 'userIdUser' => $d['user'], 'chantierIdChantier' => $d['chantier']];
    }
}
