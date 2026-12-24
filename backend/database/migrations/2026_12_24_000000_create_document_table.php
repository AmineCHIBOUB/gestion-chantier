<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Autorisations, certifications, comptes rendus et plannings d'un chantier. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document', function (Blueprint $table) {
            $table->id('id_document');
            $table->foreignId('chantierIdChantier')->constrained('chantier', 'id_Chantier')->cascadeOnDelete();
            $table->string('type', 30);
            $table->string('nom');
            $table->string('label');
            $table->timestamps();
            $table->index(['chantierIdChantier', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document');
    }
};
