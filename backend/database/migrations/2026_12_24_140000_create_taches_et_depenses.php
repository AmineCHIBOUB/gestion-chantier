<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chantier', fn (Blueprint $table) => $table->decimal('budget', 12, 2)->nullable());

        Schema::create('tache', function (Blueprint $table) {
            $table->id('id_tache');
            $table->foreignId('chantierIdChantier')->constrained('chantier', 'id_Chantier')->cascadeOnDelete();
            // la tâche reste si la personne quitte l'entreprise
            $table->foreignId('userIdUser')->nullable()->constrained('users', 'id_user')->nullOnDelete();
            $table->string('titre', 200);
            $table->string('statut', 20)->default('a_faire');
            $table->boolean('prioritaire')->default(false);
            $table->date('echeance')->nullable();
            $table->timestamps();
        });

        Schema::create('depense', function (Blueprint $table) {
            $table->id('id_depense');
            $table->foreignId('chantierIdChantier')->constrained('chantier', 'id_Chantier')->cascadeOnDelete();
            $table->string('libelle', 200);
            $table->string('categorie', 30);
            $table->decimal('montant', 12, 2);
            $table->date('date');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('depense');
        Schema::dropIfExists('tache');
        Schema::table('chantier', fn (Blueprint $table) => $table->dropColumn('budget'));
    }
};
