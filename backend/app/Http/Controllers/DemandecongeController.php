<?php

namespace App\Http\Controllers;

use App\Models\Demandeconge;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/** Une demande est en attente, puis validée, refusée ou annulée. Une réponse est définitive. */
class DemandecongeController extends Controller
{
    public function create(Request $request)
    {
        $d = $request->validate([
            'date_debut' => 'required|date|after_or_equal:today',
            'date_fin' => 'required|date|after_or_equal:date_debut',
            'motif' => 'nullable|string|max:500',
        ], ['date_debut.after_or_equal' => 'La date de début est déjà passée.', 'date_fin.after_or_equal' => 'La date de fin est avant la date de début.']);
        $id = $request->user()->id_user;
        abort_if(Demandeconge::where('userIdUser', $id)->where('refuser', false)->where('annulation', false)
            ->whereDate('date_debut', '<=', $d['date_fin'])->whereDate('date_fin', '>=', $d['date_debut'])->exists(),
            422, 'Vous avez déjà une demande sur ces dates.');
        Demandeconge::create($d + ['userIdUser' => $id]);

        return response()->json(['error' => false, 'message' => 'Demande de congé bien ajoutée']);
    }

    public function annulation(Request $request)
    {
        $demande = $this->trouver($request);
        abort_unless($request->user()->peutAcceder($demande->userIdUser), 403);
        abort_if($demande->refuser || $demande->annulation, 422, 'Cette demande est déjà close.');
        abort_if($demande->date_debut <= today()->toDateString() && $demande->validation, 422, 'Ce congé a déjà commencé.');
        $demande->update(['annulation' => true]);

        return response()->json(['error' => false, 'message' => 'Demande bien annulée']);
    }

    public function validation(Request $request)
    {
        $this->enAttente($request)->update(['validation' => true]);

        return response()->json(['error' => false, 'message' => 'Demande bien validée']);
    }

    public function refuser(Request $request)
    {
        $this->enAttente($request)->update(['refuser' => true]);

        return response()->json(['error' => false, 'message' => 'Demande bien refusée']);
    }

    public function getconge()
    {
        return Demandeconge::with('user')->orderByDesc('date_debut')->get()->map(fn ($c) => $this->ligne($c));
    }

    public function getcongbyid(Request $request, $id)
    {
        abort_unless($request->user()->peutAcceder($id), 403);

        return Demandeconge::with('user')->where('userIdUser', $id)->orderByDesc('date_debut')->get()->map(fn ($c) => $this->ligne($c));
    }

    /** Identifiants des personnes en congé validé ce jour-là. */
    public static function enCongeLe(string $jour): Collection
    {
        return Demandeconge::where('validation', true)->where('annulation', false)
            ->whereDate('date_debut', '<=', $jour)->whereDate('date_fin', '>=', $jour)
            ->distinct()->pluck('userIdUser');
    }

    private function trouver(Request $request): Demandeconge
    {
        return Demandeconge::findOrFail($request->validate(['id_demande' => 'required|integer'])['id_demande']);
    }

    private function enAttente(Request $request): Demandeconge
    {
        $demande = $this->trouver($request);
        abort_if($demande->validation || $demande->refuser || $demande->annulation, 422, 'Cette demande a déjà reçu une réponse.');

        return $demande;
    }

    private function ligne(Demandeconge $c): array
    {
        return [
            'id_demande' => $c->id_demande, 'nom' => $c->user ? "{$c->user->prenom} {$c->user->name}" : '',
            'date_debut' => $c->date_debut, 'date_fin' => $c->date_fin, 'motif' => $c->motif,
            'statut' => $c->annulation ? 'annule' : ($c->refuser ? 'refuse' : ($c->validation ? 'valide' : 'en_attente')),
        ];
    }
}
