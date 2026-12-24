<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    use HasFactory;
    public $timestamps = false;
    protected $table = "notification";
    protected $primaryKey="id_notification";
    protected $fillable = ['date', 'message', 'chantier', 'chantierIdChantier'];

    /** Prévient l'équipe d'un chantier. */
    public static function pour(Chantier $chantier, string $message): self
    {
        return self::create(['date' => today(), 'message' => $message, 'chantier' => $chantier->nom_chantier, 'chantierIdChantier' => $chantier->id_Chantier]);
    }
}
