<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    public const TYPES = ['autorisation', 'certification', 'compte-rendu', 'planning'];

    protected $table = 'document';
    protected $primaryKey = 'id_document';
    protected $fillable = ['chantierIdChantier', 'type', 'nom', 'label'];
    // Chemin interne du fichier, inutile côté interface
    protected $hidden = ['label'];
}
