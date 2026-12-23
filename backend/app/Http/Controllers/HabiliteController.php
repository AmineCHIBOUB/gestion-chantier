<?php

namespace App\Http\Controllers;

use App\Models\Habilite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class HabiliteController extends Controller
{
    private const FICHIER = 'required|file|mimes:pdf,jpg,jpeg,png|max:10240';

    public function index(Request $request, $userIdUser)
    {
        abort_unless($request->user()->peutAcceder($userIdUser), 403);

        return Habilite::where('userIdUser', $userIdUser)->get();
    }

    public function show(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);

        return Storage::disk('public')->download($habilite->label);
    }

    public function store(Request $request)
    {
        $request->validate([
            'userIdUser' => 'nullable|exists:users,id_user',
            'label' => self::FICHIER,
        ]);

        // Par défaut, le document est ajouté pour l'utilisateur connecté
        $idUser = $request->input('userIdUser', $request->user()->id_user);
        abort_unless($request->user()->peutAcceder($idUser), 403);

        return Habilite::create([
            'userIdUser' => $idUser,
            'label' => $request->file('label')->store('HabiliteFiles', 'public'),
        ]);
    }

    public function update(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);
        $request->validate(['label' => self::FICHIER]);

        $ancien = $habilite->label;
        $habilite->update(['label' => $request->file('label')->store('HabiliteFiles', 'public')]);
        Storage::disk('public')->delete($ancien);

        return $habilite;
    }

    public function destroy(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);
        Storage::disk('public')->delete($habilite->label);
        $habilite->delete();

        return response()->json(['message' => 'Habilite deleted successfully']);
    }

    private function trouver(Request $request, $id): Habilite
    {
        $habilite = Habilite::findOrFail($id);
        abort_unless($request->user()->peutAcceder($habilite->userIdUser), 403);

        return $habilite;
    }
}
