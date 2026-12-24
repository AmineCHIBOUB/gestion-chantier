<?php

namespace App\Http\Controllers;

use App\Models\Chantier;
use App\Models\Notification;
use App\Models\Plan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PlanController extends Controller
{
    private const FICHIER = 'required|file|mimes:pdf,jpg,jpeg,png,dwg,dxf|max:20480';

    public function parChantier(Request $request, $id)
    {
        abort_unless($request->user()->peutVoirChantier($id), 403);

        return Plan::where('chantierIdChantier', $id)->orderBy('id_plan')->get();
    }

    public function show(Request $request, $id)
    {
        $plan = Plan::findOrFail($id);
        abort_unless($request->user()->peutVoirChantier($plan->chantierIdChantier), 403);

        return Storage::disk('local')->download($plan->label, $plan->nom ?? 'plan.' . pathinfo($plan->label, PATHINFO_EXTENSION));
    }

    public function store(Request $request)
    {
        $d = $request->validate(['chantierIdChantier' => 'required|exists:chantier,id_Chantier', 'label' => self::FICHIER]);
        $fichier = $request->file('label');
        $plan = Plan::create([
            'chantierIdChantier' => $d['chantierIdChantier'], 'label' => $fichier->store('plans', 'local'),
            'nom' => DocumentController::nom($fichier),
        ]);
        Notification::pour(Chantier::find($d['chantierIdChantier']), "Nouveau plan : $plan->nom");

        return $plan;
    }

    public function destroy($id)
    {
        $plan = Plan::findOrFail($id);
        Storage::disk('local')->delete($plan->label);
        $plan->delete();

        return response()->noContent();
    }
}
