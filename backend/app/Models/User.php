<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Illuminate\Database\Eloquent\Model;

class User  extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    // Rest of your User model code...

    /**
     * Get the identifier that will be stored in the subject claim of the JWT.
     *
     * @return mixed
     */
    public function peutVoirChantier($idChantier): bool
    {
        return $this->isAdmin() || $this->chantiers()->whereKey($idChantier)->exists();
    }

    public function getJWTIdentifier()
    {
        return $this->getKey();
    }
    public $timestamps = false;
    protected $table = "users";
    protected $primaryKey="id_user";
    protected $fillable = ['name', 'prenom', 'cin', 'email', 'password', 'activeSession', 'restraction'];

    // Jamais renvoyés par l'API
    protected $hidden = ['password', 'activeSession', 'remember_token'];

    public function isAdmin(): bool
    {
        return $this->typeUser?->label === TypeUser::ADMIN;
    }

    /** Un collaborateur n'accède qu'à ses propres données, un administrateur à toutes. */
    public function peutAcceder($idUser): bool
    {
        return $this->isAdmin() || (int) $idUser === (int) $this->id_user;
    }
    /** Tout le monde sauf les administrateurs. */
    public function scopeCollaborateurs($query)
    {
        return $query->where('restraction', false)->whereDoesntHave('typeUser', fn ($q) => $q->where('label', TypeUser::ADMIN));
    }

    public function pointages()
    {
        return $this->hasMany(Pointage::class, 'userIdUser', 'id_user');
    }
    public function demandesconges()
    {
        return $this->hasMany(Demandeconge::class, 'userIdUser', 'id_user');
    }

    public function typeUser()
    {
        return $this->belongsTo(TypeUser::class, 'typeUserIdType','id_type');
    }

   public function getJWTCustomClaims()
   {
       return [];
   }

   public function chantiers()
   {
       return $this->belongsToMany(Chantier::class, 'affectation', 'userIdUser', 'chantierIdChantier');
   }
}
