<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Pointage;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PointageController extends Controller
{
    /** Feuille du jour : toute l'équipe, avec le chantier prévu et le congé éventuel. */
    public function jour(string $jour)
    {
        $jour = $this->date($jour);
        $presences = Pointage::whereDate('date', $jour)->pluck('presense', 'userIdUser');
        $chantiers = Affectation::with('chantier')->whereDate('date_debut', '<=', $jour)->whereDate('date_fin', '>=', $jour)->get()->keyBy('userIdUser');
        $conges = DemandecongeController::enCongeLe($jour);

        return User::collaborateurs()->orderBy('name')->get()->map(fn (User $u) => [
            'id_user' => $u->id_user, 'nom' => "$u->prenom $u->name",
            'chantier' => $chantiers->get($u->id_user)?->chantier?->nom_chantier,
            'en_conge' => $conges->contains($u->id_user),
            'present' => isset($presences[$u->id_user]) ? (bool) $presences[$u->id_user] : null,
        ]);
    }

    public function enregistrer(Request $request, string $jour)
    {
        $jour = $this->date($jour);
        abort_if($jour > now('Europe/Paris')->toDateString(), 422, 'Impossible de pointer un jour à venir.');
        $lignes = $request->validate([
            'lignes' => 'required|array|max:1000',
            'lignes.*.id_user' => 'required|distinct|exists:users,id_user',
            'lignes.*.present' => 'required|boolean',
        ])['lignes'];

        DB::transaction(function () use ($lignes, $jour) {
            foreach ($lignes as $l) {
                $pointage = Pointage::where('userIdUser', $l['id_user'])->whereDate('date', $jour)->first()
                    ?? new Pointage(['userIdUser' => $l['id_user'], 'date' => $jour]);
                $pointage->presense = $l['present'];
                $pointage->save();
            }
        });

        return $this->jour($jour);
    }

    /** Présences d'un mois, par personne. */
    public function mois(Request $request)
    {
        $d = $request->validate(['mois' => 'required|date_format:Y-m']);
        $debut = Carbon::createFromFormat('Y-m-d', $d['mois'] . '-01');

        return Pointage::with('user')->whereDate('date', '>=', $debut)->whereDate('date', '<=', $debut->copy()->endOfMonth())->get()
            ->filter(fn ($p) => $p->user)->groupBy('userIdUser')->map(fn ($g) => [
                'nom' => "{$g[0]->user->prenom} {$g[0]->user->name}",
                'presents' => $g->where('presense', true)->count(), 'absents' => $g->where('presense', false)->count(),
            ])->sortBy('nom')->values();
    }

    private function date(string $jour): string
    {
        abort_unless((bool) preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $jour, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]), 422, 'Date invalide.');

        return $jour;
    }
}
