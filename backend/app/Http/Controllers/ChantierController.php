<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Document;
use App\Models\Plan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ChantierController extends Controller
{
    public const STATUTS = ['a_venir', 'en_cours', 'en_pause', 'termine'];

    public function create(Request $request)
    {
        $chantier = Chantier::create($this->donnees($request));

        return response()->json(['error' => false, 'message' => 'Chantier bien ajouté', 'chantier' => $chantier->fresh()->makeVisible('budget')], 201);
    }

    public function update(Request $request, $id)
    {
        $chantier = Chantier::findOrFail($id);
        $chantier->update($this->donnees($request));

        return response()->json(['error' => false, 'message' => 'Chantier mis à jour', 'chantier' => $chantier->makeVisible('budget')]);
    }

    public function delete($id)
    {
        $chantier = Chantier::findOrFail($id);
        // La base supprime les lignes liées, mais pas les fichiers
        $fichiers = Plan::where('chantierIdChantier', $id)->pluck('label')->merge(Document::where('chantierIdChantier', $id)->pluck('label'));
        $chantier->delete();
        Storage::disk('local')->delete($fichiers->all());

        return response()->json(['error' => false, 'message' => 'Chantier supprimé']);
    }

    public function getChantierById(Request $request, $id)
    {
        $chantier = Chantier::withCount(['taches', 'taches as taches_faites' => fn ($q) => $q->where('statut', 'fait')])->withSum('depenses as depense', 'montant')->findOrFail($id);
        abort_unless($request->user()->peutVoirChantier($id), 403);

        // Les montants ne regardent que l'administrateur
        $request->user()->isAdmin() ? $chantier->makeVisible('budget') : $chantier->makeHidden('depense');

        return response()->json($chantier->toArray() + [
            'equipe' => Affectation::with('user')->where('chantierIdChantier', $id)->orderBy('date_debut')->get()->filter(fn ($a) => $a->user)
                ->map(fn ($a) => ['id_affectation' => $a->id_affectation, 'id_user' => $a->userIdUser, 'nom' => "{$a->user->prenom} {$a->user->name}", 'date_debut' => $a->date_debut, 'date_fin' => $a->date_fin])->values(),
        ]);
    }

    public function getAllChantiers()
    {
        $jour = today()->toDateString();
        $equipes = Affectation::with('user')->whereDate('date_debut', '<=', $jour)->whereDate('date_fin', '>=', $jour)->get()
            ->filter(fn ($a) => $a->user)->groupBy('chantierIdChantier');

        return Chantier::withCount(['taches', 'taches as taches_faites' => fn ($q) => $q->where('statut', 'fait')])
            ->withSum('depenses as depense', 'montant')->orderBy('nom_chantier')->get()
            ->map(fn ($c) => $c->makeVisible('budget')->toArray() + ['presents' => ($equipes[$c->id_Chantier] ?? collect())->map(fn ($a) => "{$a->user->prenom} {$a->user->name}")->unique()->values()]);
    }

    private function donnees(Request $request): array
    {
        return $request->validate([
            'nom_chantier' => 'sometimes|required|string|max:150',
            'adresse' => 'nullable|string|max:255',
            'localisation' => ['nullable', 'json', function ($attribut, $valeur, $erreur) {
                $p = json_decode($valeur, true);
                if (!is_numeric($p['latitude'] ?? null) || !is_numeric($p['longitude'] ?? null) || abs($p['latitude']) > 90 || abs($p['longitude']) > 180) {
                    $erreur('Coordonnées invalides.');
                }
            }],
            'date_debut' => 'nullable|date',
            'date_fin' => 'nullable|date|after_or_equal:date_debut',
            'budget' => 'nullable|numeric|min:0|max:9999999999',
            'statut' => 'sometimes|required|in:' . implode(',', self::STATUTS),
        ]) + ($request->isMethod('post') ? $request->validate(['nom_chantier' => 'required']) : []);
    }
}
