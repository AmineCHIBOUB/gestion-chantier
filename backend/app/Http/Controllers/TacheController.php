<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Tache;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TacheController extends Controller
{
    public function parChantier(Request $request, $id)
    {
        abort_unless($request->user()->peutVoirChantier($id), 403);

        return $this->fiches(Tache::where('chantierIdChantier', $id));
    }

    /** Les tâches confiées à la personne connectée, sauf celles terminées. */
    public function miennes(Request $request)
    {
        return $this->fiches(Tache::where('userIdUser', $request->user()->id_user)->where('statut', '!=', 'fait'));
    }

    public function store(Request $request, $id)
    {
        Chantier::findOrFail($id);
        $tache = Tache::create($this->donnees($request, $id, true) + ['chantierIdChantier' => $id]);

        return response()->json($tache->fresh(['user', 'chantier'])->fiche(), 201);
    }

    public function update(Request $request, $id)
    {
        $tache = Tache::findOrFail($id);
        $tache->update($this->donnees($request, $tache->chantierIdChantier, false));

        return $tache->fresh(['user', 'chantier'])->fiche();
    }

    /** Un collaborateur fait avancer ses propres tâches, un administrateur toutes. */
    public function statut(Request $request, $id)
    {
        $tache = Tache::findOrFail($id);
        abort_unless($request->user()->isAdmin() || $tache->userIdUser === $request->user()->id_user, 403, 'Cette tâche est confiée à quelqu’un d’autre.');
        $tache->update($request->validate(['statut' => ['required', Rule::in(Tache::STATUTS)]]));

        return $tache->fresh(['user', 'chantier'])->fiche();
    }

    public function destroy($id)
    {
        Tache::findOrFail($id)->delete();

        return response()->noContent();
    }

    private function fiches($requete)
    {
        return $requete->with('user', 'chantier')->orderByDesc('prioritaire')->orderByRaw('echeance is null')->orderBy('echeance')->get()->map->fiche();
    }

    private function donnees(Request $request, $idChantier, bool $creation): array
    {
        return $request->validate([
            'titre' => [$creation ? 'required' : 'sometimes', 'string', 'max:200'],
            'statut' => ['sometimes', Rule::in(Tache::STATUTS)],
            'prioritaire' => 'sometimes|boolean',
            'echeance' => 'nullable|date',
            'userIdUser' => ['nullable', 'integer', function ($attribut, $valeur, $erreur) use ($idChantier) {
                if (!Affectation::where('chantierIdChantier', $idChantier)->where('userIdUser', $valeur)->exists()) {
                    $erreur('Cette personne n’est pas affectée au chantier.');
                }
            }],
        ]);
    }
}
