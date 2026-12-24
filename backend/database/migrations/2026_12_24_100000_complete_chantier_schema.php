<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chantier', function (Blueprint $table) {
            $table->string('adresse')->nullable();
            $table->date('date_debut')->nullable();
            $table->date('date_fin')->nullable();
            $table->string('statut', 20)->default('en_cours');
        });
        Schema::table('habilite', function (Blueprint $table) {
            $table->string('nom')->nullable();
            $table->date('expire_le')->nullable();
        });
        Schema::table('plan', fn (Blueprint $table) => $table->string('nom')->nullable());
        Schema::table('demande_conges', fn (Blueprint $table) => $table->string('motif', 500)->nullable());
        Schema::table('notification', function (Blueprint $table) {
            $table->foreignId('chantierIdChantier')->nullable()->constrained('chantier', 'id_Chantier')->cascadeOnDelete();
        });

        // Une seule présence par personne et par jour : on garde la dernière saisie
        $aGarder = DB::table('pointage')->selectRaw('max(pointage) as id')->groupBy('userIdUser', 'date')->pluck('id');
        DB::table('pointage')->whereNotIn('pointage', $aGarder)->delete();
        Schema::table('pointage', fn (Blueprint $table) => $table->unique(['userIdUser', 'date']));

        // Ces fichiers étaient dans le dossier public : ils ne sortent plus que par l'API
        foreach (['plan', 'habilite'] as $nom) {
            foreach (DB::table($nom)->pluck('label') as $fichier) {
                if (Storage::disk('public')->exists($fichier)) {
                    Storage::disk('local')->put($fichier, Storage::disk('public')->get($fichier));
                    Storage::disk('public')->delete($fichier);
                }
            }
        }

        DB::table('type_user')->where('label', 'Colaborateur')->update(['label' => 'Collaborateur']);
    }

    public function down(): void
    {
        DB::table('type_user')->where('label', 'Collaborateur')->update(['label' => 'Colaborateur']);
        Schema::table('pointage', function (Blueprint $table) {
            $table->index('userIdUser'); // la clé étrangère a besoin d'un index
            $table->dropUnique(['userIdUser', 'date']);
        });
        Schema::table('notification', fn (Blueprint $table) => $table->dropConstrainedForeignId('chantierIdChantier'));
        Schema::table('demande_conges', fn (Blueprint $table) => $table->dropColumn('motif'));
        Schema::table('plan', fn (Blueprint $table) => $table->dropColumn('nom'));
        Schema::table('habilite', fn (Blueprint $table) => $table->dropColumn(['nom', 'expire_le']));
        Schema::table('chantier', fn (Blueprint $table) => $table->dropColumn(['adresse', 'date_debut', 'date_fin', 'statut']));
    }
};
