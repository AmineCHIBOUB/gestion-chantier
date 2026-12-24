<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Demandeconge;
use App\Models\Depense;
use App\Models\Habilite;
use App\Models\Pointage;
use App\Models\Tache;
use App\Models\User;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function index()
    {
        $aujourdhui = Carbon::today()->toDateString();
        $total = User::collaborateurs()->count();

        $enConge = DemandecongeController::enCongeLe($aujourdhui);
        // Une personne en congé n'est pas comptée aussi comme affectée
        $affectes = $this->affectesEntre($aujourdhui, $aujourdhui)->diff($enConge)->count();

        $chantiers = Chantier::count();
        $actifs = $this->affectations($aujourdhui, $aujourdhui)->distinct()->count('chantierIdChantier');

        $mois = collect(range(6, 0))->map(function (int $recul) use ($total) {
            $debut = Carbon::today()->startOfMonth()->subMonths($recul);
            $nombre = $this->affectesEntre($debut->toDateString(), $debut->copy()->endOfMonth()->toDateString())->count();

            return ['mois' => $debut->format('Y-m'), 'affectes' => $nombre, 'nonAffectes' => $total - $nombre];
        });

        return response()->json([
            'collaborateurs' => [
                'affectes' => $affectes,
                'enConge' => $enConge->count(),
                'nonAffectes' => $total - $affectes - $enConge->count(),
            ],
            'chantiers' => ['actifs' => $actifs, 'inactifs' => $chantiers - $actifs],
            'mois' => $mois,
            'congesEnAttente' => Demandeconge::where(['validation' => false, 'refuser' => false, 'annulation' => false])->count(),
            'budget' => ['prevu' => (float) Chantier::sum('budget'), 'depense' => (float) Depense::whereIn('chantierIdChantier', Chantier::whereNotNull('budget')->select('id_Chantier'))->sum('montant')],
            'tachesEnRetard' => Tache::enRetard()->with('user', 'chantier')->orderBy('echeance')->get()->map->fiche(),
            // Les dix derniers jours pointés
            'presence' => Pointage::selectRaw('date, sum(case when presense then 1 else 0 end) as presents, count(*) as total')
                ->groupBy('date')->orderByDesc('date')->limit(10)->get()->reverse()->values()
                ->map(fn ($p) => ['date' => substr($p->date, 0, 10), 'presents' => (int) $p->presents, 'absents' => $p->total - $p->presents]),
            'habilitations' => Habilite::with('user:id_user,name,prenom')->whereDate('expire_le', '<=', Carbon::today()->addDays(60))
                ->orderBy('expire_le')->get(['id_habilite', 'userIdUser', 'nom', 'expire_le']),
        ]);
    }

    /** Affectations qui touchent la période. */
    private function affectations(string $debut, string $fin)
    {
        return Affectation::whereDate('date_debut', '<=', $fin)->whereDate('date_fin', '>=', $debut);
    }

    private function affectesEntre(string $debut, string $fin)
    {
        return $this->affectations($debut, $fin)->distinct()->pluck('userIdUser');
    }
}
