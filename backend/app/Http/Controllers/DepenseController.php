<?php

namespace App\Http\Controllers;

use App\Models\Chantier;
use App\Models\Depense;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DepenseController extends Controller
{
    public function index($id)
    {
        Chantier::findOrFail($id);

        return Depense::where('chantierIdChantier', $id)->orderByDesc('date')->orderByDesc('id_depense')->get();
    }

    public function store(Request $request, $id)
    {
        Chantier::findOrFail($id);

        return Depense::create($request->validate([
            'libelle' => 'required|string|max:200',
            'categorie' => ['required', Rule::in(Depense::CATEGORIES)],
            'montant' => 'required|numeric|min:0.01|max:99999999',
            'date' => 'required|date|before_or_equal:today',
        ]) + ['chantierIdChantier' => $id]);
    }

    public function destroy($id)
    {
        Depense::findOrFail($id)->delete();

        return response()->noContent();
    }
}
