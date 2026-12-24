<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Chantier extends Model
{
    use HasFactory;
    public $timestamps = false;
    protected $table = "chantier";
    protected $primaryKey="id_Chantier";
    protected $fillable = ['nom_chantier', 'localisation', 'adresse', 'date_debut', 'date_fin', 'statut', 'budget'];
    protected $casts = ['budget' => 'float'];
    // Montré seulement à l'administrateur, avec makeVisible
    protected $hidden = ['budget'];

    public function taches()
    {
        return $this->hasMany(Tache::class, 'chantierIdChantier', 'id_Chantier');
    }

    public function depenses()
    {
        return $this->hasMany(Depense::class, 'chantierIdChantier', 'id_Chantier');
    }

}
