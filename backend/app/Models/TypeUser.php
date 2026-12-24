<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TypeUser extends Model
{
    use HasFactory;

    public const ADMIN = 'Administrateur';
    public const COLLABORATEUR = 'Collaborateur';

    protected $table = "type_user";
    protected $primaryKey="id_type";
    public $timestamps = false;
    protected $fillable = ['label'];
    
    public function users()
    {
        return $this->hasMany(User::class, 'typeUserIdType');
    }
}
