<?php

namespace App\Http\Controllers;

use App\Models\Chantier;
use App\Models\Document;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/** Les fichiers sont sur le disque privé : ils ne sont accessibles que par l'API. */
class DocumentController extends Controller
{
    private const FICHIER = 'required|file|mimes:pdf,jpg,jpeg,png,doc,docx,xls,xlsx|max:20480';

    public function index(Request $request, $idChantier, string $type)
    {
        abort_unless($request->user()->peutVoirChantier($idChantier), 403);

        return Document::where('chantierIdChantier', $idChantier)->where('type', $type)->orderBy('id_document')->get();
    }

    public function show(Request $request, $id)
    {
        $document = Document::findOrFail($id);
        abort_unless($request->user()->peutVoirChantier($document->chantierIdChantier), 403);

        return Storage::disk('local')->download($document->label, $document->nom);
    }

    public function store(Request $request, $idChantier, string $type)
    {
        $chantier = Chantier::findOrFail($idChantier);
        $request->validate(['label' => self::FICHIER]);

        $document = Document::create([
            'chantierIdChantier' => $idChantier,
            'type' => $type,
            ...$this->enregistrer($request->file('label'), $type),
        ]);
        Notification::pour($chantier, 'Nouveau document : ' . $document->nom);

        return $document;
    }

    public function update(Request $request, $id)
    {
        $document = Document::findOrFail($id);
        $request->validate(['label' => self::FICHIER]);

        $ancien = $document->label;
        $document->update($this->enregistrer($request->file('label'), $document->type));
        Storage::disk('local')->delete($ancien);

        return $document;
    }

    public function destroy($id)
    {
        $document = Document::findOrFail($id);
        Storage::disk('local')->delete($document->label);
        $document->delete();

        return response()->noContent();
    }

    /** Nom d'origine, sans les caractères qui gênent un téléchargement. */
    public static function nom(UploadedFile $fichier): string
    {
        return str_replace(['/', '\\', '%'], '-', $fichier->getClientOriginalName());
    }

    private function enregistrer(UploadedFile $fichier, string $type): array
    {
        return [
            // Caractères interdits dans un nom de téléchargement
            'nom' => self::nom($fichier),
            'label' => $fichier->store("documents/$type", 'local'),
        ];
    }
}
