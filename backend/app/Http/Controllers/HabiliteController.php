<?php

namespace App\Http\Controllers;

use App\Models\Habilite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/** Habilitations d'une personne (CACES, travail en hauteur...) avec leur date de fin de validité. */
class HabiliteController extends Controller
{
    private const FICHIER = 'file|mimes:pdf,jpg,jpeg,png|max:10240';

    public function toutes()
    {
        return Habilite::with('user:id_user,name,prenom')->orderByRaw('expire_le is null')->orderBy('expire_le')->get();
    }

    public function index(Request $request, $userIdUser)
    {
        abort_unless($request->user()->peutAcceder($userIdUser), 403);

        return Habilite::where('userIdUser', $userIdUser)->orderBy('id_habilite')->get();
    }

    public function show(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);
        $nom = preg_replace('/[^\p{L}\p{N} -]/u', '', $habilite->nom ?? 'habilitation');

        return Storage::disk('local')->download($habilite->label, $nom . '.' . pathinfo($habilite->label, PATHINFO_EXTENSION));
    }

    public function store(Request $request)
    {
        $d = $request->validate([
            'userIdUser' => 'nullable|exists:users,id_user', 'label' => 'required|' . self::FICHIER,
            'nom' => 'nullable|string|max:150', 'expire_le' => 'nullable|date',
        ]);
        $idUser = $d['userIdUser'] ?? $request->user()->id_user;
        abort_unless($request->user()->peutAcceder($idUser), 403);

        return Habilite::create([
            'userIdUser' => $idUser, 'nom' => $d['nom'] ?? pathinfo(DocumentController::nom($request->file('label')), PATHINFO_FILENAME),
            'expire_le' => $d['expire_le'] ?? null, 'label' => $request->file('label')->store('habilitations', 'local'),
        ]);
    }

    public function update(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);
        $d = $request->validate(['label' => self::FICHIER, 'nom' => 'sometimes|required|string|max:150', 'expire_le' => 'nullable|date']);
        $ancien = null;
        if ($request->hasFile('label')) {
            $ancien = $habilite->label;
            $d['label'] = $request->file('label')->store('habilitations', 'local');
        }
        $habilite->update($d);
        if ($ancien) {
            Storage::disk('local')->delete($ancien);
        }

        return $habilite;
    }

    public function destroy(Request $request, $id)
    {
        $habilite = $this->trouver($request, $id);
        Storage::disk('local')->delete($habilite->label);
        $habilite->delete();

        return response()->json(['message' => 'Habilitation supprimée']);
    }

    private function trouver(Request $request, $id): Habilite
    {
        $habilite = Habilite::findOrFail($id);
        abort_unless($request->user()->peutAcceder($habilite->userIdUser), 403);

        return $habilite;
    }
}
