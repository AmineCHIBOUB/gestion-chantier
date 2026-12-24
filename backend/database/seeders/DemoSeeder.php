<?php

namespace Database\Seeders;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Demandeconge;
use App\Models\Depense;
use App\Models\Document;
use App\Models\Habilite;
use App\Models\Notification;
use App\Models\Plan;
use App\Models\Pointage;
use App\Models\Tache;
use App\Models\TypeUser;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

/** Entreprise, chantiers et équipe entièrement fictifs. Les dates suivent le jour de l'installation. */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (Chantier::exists()) {
            return;
        }
        mt_srand(3);
        $equipe = $this->equipe();
        $chantiers = $this->chantiers();
        $lundi = now()->startOfWeek();

        // [personne, chantier, début et fin en semaines]
        foreach ([[0, 0, -7, 5], [1, 0, -7, 2], [2, 1, -5, 7], [3, 1, -3, 7], [4, 2, -9, -1], [4, 0, 1, 6], [5, 2, -4, 3], [6, 4, 3, 12], [7, 3, -14, -3]] as [$p, $c, $debut, $fin]) {
            Affectation::create(['userIdUser' => $equipe[$p]->id_user, 'chantierIdChantier' => $chantiers[$c]->id_Chantier,
                'date_debut' => $lundi->copy()->addWeeks($debut), 'date_fin' => $lundi->copy()->addWeeks($fin)->addDays(4)]);
        }

        foreach ([[6, -1, 5, 'validation', 'Vacances'], [1, 4, 5, null, 'Vacances en famille'], [7, 2, 2, null, 'Déménagement'], [3, 9, 5, 'refuser', 'Période de coulage']] as [$p, $semaine, $jours, $reponse, $motif]) {
            $debut = $lundi->copy()->addWeeks($semaine);
            Demandeconge::create(['userIdUser' => $equipe[$p]->id_user, 'date_debut' => $debut, 'date_fin' => $debut->copy()->addDays($jours - 1), 'motif' => $motif] + ($reponse ? [$reponse => true] : []));
        }

        for ($jour = now()->subWeeks(5)->startOfWeek(); $jour < today(); $jour = $jour->copy()->addDay()) {
            if (!$jour->isWeekend()) {
                foreach ($equipe as $u) {
                    Pointage::create(['userIdUser' => $u->id_user, 'date' => $jour, 'presense' => mt_rand(1, 100) > 6]);
                }
            }
        }

        foreach ([[0, 'CACES R482, engins de chantier', 400], [0, 'Travail en hauteur', 25], [2, 'Habilitation électrique B2V', 140], [3, 'Sauveteur secouriste du travail', -12], [4, 'CACES R487, grue à tour', 48], [5, 'AIPR opérateur', 700]] as [$p, $nom, $jours]) {
            Habilite::create(['userIdUser' => $equipe[$p]->id_user, 'nom' => $nom, 'expire_le' => now()->addDays($jours), 'label' => $this->fichier('habilitations', $nom)]);
        }
        foreach ([[0, 'Plan de masse.pdf'], [0, 'Coupe façade sud.pdf'], [1, 'Plan du tablier.pdf'], [2, 'Rez-de-chaussée.pdf']] as [$c, $nom]) {
            Plan::create(['chantierIdChantier' => $chantiers[$c]->id_Chantier, 'nom' => $nom, 'label' => $this->fichier('plans', $nom)]);
        }
        foreach ([[0, 'autorisation', 'Permis de construire.pdf'], [0, 'planning', 'Planning gros œuvre.pdf'], [0, 'compte-rendu', 'Réunion de chantier 12.pdf'], [1, 'autorisation', 'Arrêté de circulation.pdf'], [2, 'certification', 'Contrôle béton.pdf']] as [$c, $type, $nom]) {
            Document::create(['chantierIdChantier' => $chantiers[$c]->id_Chantier, 'type' => $type, 'nom' => $nom, 'label' => $this->fichier("documents/$type", $nom)]);
        }
        $this->suivi($chantiers, $equipe);
        Notification::pour($chantiers[1], 'Livraison des poutres jeudi à 7 h : accès par la rive droite.');
        Notification::pour($chantiers[0], 'Contrôle de la grue vendredi matin, levage arrêté jusqu’à midi.');
    }

    /** Tâches [chantier, personne, titre, statut, échéance en jours, prioritaire] et dépenses [chantier, libellé, catégorie, montant, jours écoulés]. */
    private function suivi(array $chantiers, array $equipe): void
    {
        foreach ([
            [0, 0, 'Terrassement de la zone nord', 'fait', -30], [0, 1, 'Coulage des fondations', 'fait', -14], [0, 0, 'Coffrage du plancher R+1', 'en_cours', 4, true], [0, 1, 'Contrôle des garde-corps', 'en_cours', -2, true],
            [0, 0, 'Réception des menuiseries', 'a_faire', 12], [0, null, 'Réseau d’eau provisoire', 'a_faire', 9], [0, 1, 'Ferraillage des voiles R+1', 'a_faire', 16],
            [1, 2, 'Implantation des appuis', 'fait', -20], [1, 3, 'Pieux rive gauche', 'fait', -9], [1, 2, 'Pose des poutres principales', 'en_cours', 7, true], [1, 3, 'Balisage du cheminement piéton', 'a_faire', -4], [1, null, 'Essais de charge', 'a_faire', 40],
            [2, 5, 'Dépose de l’ancienne toiture', 'fait', -40], [2, 5, 'Charpente bois', 'fait', -18], [2, 5, 'Cloisons du rez-de-chaussée', 'fait', -6], [2, 5, 'Électricité et courants faibles', 'en_cours', 10], [2, null, 'Peinture des salles', 'a_faire', 18],
            [3, 7, 'Levée des réserves', 'fait', -25], [3, 7, 'Dossier des ouvrages exécutés', 'fait', -22], [4, null, 'Étude de sol', 'a_faire', 15], [4, null, 'Dépôt de la déclaration de travaux', 'a_faire', 8, true],
        ] as $t) {
            Tache::create(['chantierIdChantier' => $chantiers[$t[0]]->id_Chantier, 'userIdUser' => $t[1] === null ? null : $equipe[$t[1]]->id_user, 'titre' => $t[2], 'statut' => $t[3], 'echeance' => today()->addDays($t[4]), 'prioritaire' => $t[5] ?? false]);
        }
        foreach ([
            [0, 'Béton C25/30, 180 m³', 'materiaux', 27400, 20], [0, 'Grue à tour, novembre', 'location', 14800, 26], [0, 'Acier HA', 'materiaux', 38650, 33], [0, 'Terrassement', 'sous_traitance', 61200, 45], [0, 'Équipe gros œuvre', 'main_doeuvre', 84300, 6],
            [1, 'Poutres métalliques', 'materiaux', 96500, 4], [1, 'Barge et ponton', 'location', 22900, 11], [1, 'Pieux forés', 'sous_traitance', 58700, 16], [1, 'Équipe ouvrage', 'main_doeuvre', 41200, 6],
            [2, 'Charpente et couverture', 'materiaux', 72300, 28], [2, 'Électricité', 'sous_traitance', 46800, 9], [2, 'Échafaudage', 'location', 9400, 38], [2, 'Équipe second œuvre', 'main_doeuvre', 63900, 6],
            [3, 'Dallage industriel', 'sous_traitance', 118000, 70], [3, 'Bardage', 'materiaux', 87200, 52], [3, 'Équipe', 'main_doeuvre', 71500, 30], [4, 'Relevé topographique', 'autre', 3200, 12],
        ] as [$c, $libelle, $categorie, $montant, $jours]) {
            Depense::create(['chantierIdChantier' => $chantiers[$c]->id_Chantier, 'libelle' => $libelle, 'categorie' => $categorie, 'montant' => $montant, 'date' => today()->subDays($jours)]);
        }
    }

    private function equipe(): array
    {
        $type = TypeUser::firstWhere('label', TypeUser::COLLABORATEUR)->id_type;

        return array_map(function (array $p) use ($type) {
            [$prenom, $nom, $email] = $p;
            $user = User::firstOrNew(['email' => "$email@example.com"]);
            $user->fill(['prenom' => $prenom, 'name' => $nom, 'cin' => 'DEMO-' . strtoupper($email), 'password' => Hash::make('equipe1234'), 'restraction' => false]);
            $user->typeUserIdType = $type;
            $user->save();

            return $user;
        }, [['Léa', 'Fontaine', 'lea'], ['Malik', 'Amrani', 'malik'], ['Jules', 'Bertin', 'jules'], ['Fatou', 'Ndiaye', 'fatou'], ['Hugo', 'Lacaze', 'hugo'], ['Inès', 'Morel', 'ines'], ['Karl', 'Weber', 'karl'], ['Sofia', 'Ribeiro', 'sofia']]);
    }

    private function chantiers(): array
    {
        $lundi = now()->startOfWeek();

        return array_map(fn (array $c) => Chantier::create([
            'nom_chantier' => $c[0], 'adresse' => $c[1], 'localisation' => json_encode(['latitude' => $c[2], 'longitude' => $c[3]]),
            'date_debut' => $lundi->copy()->addWeeks($c[4]), 'date_fin' => $lundi->copy()->addWeeks($c[5])->addDays(4), 'statut' => $c[6], 'budget' => $c[7],
        ]), [
            ['Résidence des Quais', 'Quai de Bacalan, Bordeaux', 44.8622, -0.5533, -8, 14, 'en_cours', 480000],
            ['Passerelle du Parc', 'Parc aux Angéliques, Bordeaux', 44.8460, -0.5610, -5, 9, 'en_cours', 310000],
            ['École Pasteur, extension', 'Mérignac', 44.8420, -0.6450, -10, 4, 'en_cours', 205000],
            ['Entrepôt Garonne', 'Bassens', 44.9020, -0.5160, -16, -3, 'termine', 290000],
            ['Halle des sports', 'Pessac', 44.8060, -0.6310, 3, 20, 'a_venir', 620000],
        ]);
    }

    /** Petit PDF valide d'une page, écrit à la main pour ne pas dépendre d'une bibliothèque. */
    private function fichier(string $dossier, string $titre): string
    {
        $texte = mb_convert_encoding(pathinfo($titre, PATHINFO_FILENAME) . ' (document fictif)', 'Windows-1252', 'UTF-8');
        $contenu = 'BT /F1 18 Tf 60 760 Td (' . addcslashes($texte, '()\\') . ') Tj ET';
        $objets = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
            '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>',
            '<</Length ' . strlen($contenu) . ">>stream\n$contenu\nendstream", '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'];
        $pdf = "%PDF-1.4\n";
        $positions = [];
        foreach ($objets as $i => $objet) {
            $positions[] = strlen($pdf);
            $pdf .= ($i + 1) . " 0 obj$objet\nendobj\n";
        }
        $table = strlen($pdf);
        $pdf .= "xref\n0 6\n0000000000 65535 f \n" . implode('', array_map(fn ($p) => sprintf("%010d 00000 n \n", $p), $positions)) . "trailer<</Size 6/Root 1 0 R>>\nstartxref\n$table\n%%EOF";
        $chemin = "$dossier/demo-" . md5($titre) . '.pdf';
        Storage::disk('local')->put($chemin, $pdf);

        return $chemin;
    }
}
