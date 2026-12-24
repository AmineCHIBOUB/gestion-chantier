<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tache extends Model
{
    public const STATUTS = ['a_faire', 'en_cours', 'fait'];

    protected $table = 'tache';
    protected $primaryKey = 'id_tache';
    protected $fillable = ['chantierIdChantier', 'userIdUser', 'titre', 'statut', 'prioritaire', 'echeance'];
    protected $casts = ['prioritaire' => 'boolean'];

    public function user()
    {
        return $this->belongsTo(User::class, 'userIdUser', 'id_user');
    }

    public function chantier()
    {
        return $this->belongsTo(Chantier::class, 'chantierIdChantier', 'id_Chantier');
    }

    public function scopeEnRetard($query)
    {
        return $query->where('statut', '!=', 'fait')->whereDate('echeance', '<', today());
    }

    /** Ce que l'interface affiche. */
    public function fiche(): array
    {
        return $this->only('id_tache', 'chantierIdChantier', 'userIdUser', 'titre', 'statut', 'prioritaire', 'echeance') + [
            'personne' => $this->user ? "{$this->user->prenom} {$this->user->name}" : null,
            'chantier' => $this->chantier?->nom_chantier,
        ];
    }
}
