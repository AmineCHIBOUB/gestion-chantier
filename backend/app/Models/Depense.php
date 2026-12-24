<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Depense extends Model
{
    public const CATEGORIES = ['materiaux', 'location', 'sous_traitance', 'main_doeuvre', 'autre'];

    protected $table = 'depense';
    protected $primaryKey = 'id_depense';
    protected $fillable = ['chantierIdChantier', 'libelle', 'categorie', 'montant', 'date'];
    protected $casts = ['montant' => 'float'];
}
