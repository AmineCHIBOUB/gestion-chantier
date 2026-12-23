<?php

namespace App\Http\Controllers;
use App\Models\Chantier;
use Illuminate\Http\Request;

class ChantierController extends Controller
{
    public function create(Request $request)
    {
        $data = $request->validate([
            'nom_chantier' => 'required|string',
            'localisation' => 'nullable|string',
        ]);

        $chantier = Chantier::create($data);

        return response()->json(['error' => false, 'message' => 'Chantier bien ajouté', 'chantier' => $chantier]);
    }

    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'nom_chantier' => 'sometimes|required|string',
            'localisation' => 'sometimes|required|string',
        ]);

        $chantier = Chantier::findOrFail($id);
        $chantier->update($data);

        return response()->json(['error' => false, 'message' => 'Chantier mis à jour', 'chantier' => $chantier]);
    }

    public function delete($id)
    {
        $chantier = Chantier::findOrFail($id);
        $chantier->delete();

        return response()->json(['error' => false, 'message' => 'Chantier supprimé']);
    }

    public function getChantierById(Request $request, $id)
    {
        $chantier = Chantier::findOrFail($id);

        // Un collaborateur ne consulte que les chantiers où il est affecté
        abort_unless(
            $request->user()->isAdmin() || $request->user()->chantiers()->whereKey($id)->exists(),
            403
        );

        return response()->json($chantier);
    }

    public function getAllChantiers()
    {
        $chantiers = Chantier::all();

        return response()->json($chantiers);
    }
}
