<?php

namespace Tests\Feature;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Demandeconge;
use App\Models\Habilite;
use App\Models\TypeUser;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DroitsTest extends TestCase
{
    use RefreshDatabase;

    private int $numero = 0;

    private function utilisateur(string $role): User
    {
        $n = ++$this->numero;
        $user = new User([
            'name' => "Nom$n", 'prenom' => "Prenom$n", 'cin' => "CIN$n",
            'email' => "user$n@example.com", 'password' => Hash::make('motdepasse'),
        ]);
        $user->typeUserIdType = TypeUser::firstOrCreate(['label' => $role])->id_type;
        $user->save();

        return $user;
    }

    private function admin(): User
    {
        return $this->utilisateur(TypeUser::ADMIN);
    }

    private function collaborateur(): User
    {
        return $this->utilisateur(TypeUser::COLLABORATEUR);
    }

    public function test_connexion_reussie_sans_exposer_le_mot_de_passe(): void
    {
        $user = $this->admin();

        $this->postJson('/api/user/login', ['email' => $user->email, 'password' => 'motdepasse'])
            ->assertOk()
            ->assertJsonPath('error', false)
            ->assertJsonPath('user.type_user.label', TypeUser::ADMIN)
            ->assertJsonStructure(['token'])
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.activeSession');
    }

    public function test_meme_erreur_pour_email_ou_mot_de_passe_faux(): void
    {
        $user = $this->admin();

        foreach ([[$user->email, 'faux'], ['inconnu@example.com', 'motdepasse']] as [$email, $password]) {
            $this->postJson('/api/user/login', compact('email', 'password'))
                ->assertStatus(401)->assertJsonPath('message', 'Identifiants incorrects');
        }
    }

    public function test_connexion_limitee_a_cinq_essais(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/user/login', ['email' => 'x@example.com', 'password' => 'faux'])->assertStatus(401);
        }
        $this->postJson('/api/user/login', ['email' => 'x@example.com', 'password' => 'faux'])->assertStatus(429);
    }

    public function test_sans_jeton_acces_refuse(): void
    {
        $this->getJson('/api/user')->assertStatus(401);
        $this->get('/api/user')->assertStatus(401); // même sans l'en-tête Accept
        $this->getJson('/api/demandeconge/1')->assertStatus(401);
    }

    public function test_un_collaborateur_ne_peut_pas_administrer(): void
    {
        $cible = $this->collaborateur();
        $this->actingAs($this->collaborateur(), 'api');

        $this->getJson('/api/user')->assertStatus(403);
        $this->postJson('/api/user/create', [])->assertStatus(403);
        $this->putJson("/api/user/$cible->id_user", ['name' => 'X'])->assertStatus(403);
        $this->deleteJson("/api/user/$cible->id_user")->assertStatus(403);
        $this->putJson('/api/demandeconge/validation', [])->assertStatus(403);
        $this->putJson('/api/demandeconge/refuser', [])->assertStatus(403);
        $this->postJson('/api/chantier/create', [])->assertStatus(403);
        $this->postJson('/api/affectations', [])->assertStatus(403);
        $this->assertDatabaseHas('users', ['id_user' => $cible->id_user]);
    }

    public function test_un_admin_cree_un_utilisateur_avec_son_role(): void
    {
        $type = TypeUser::firstOrCreate(['label' => TypeUser::COLLABORATEUR]);

        $this->actingAs($this->admin(), 'api')->postJson('/api/user/create', [
            'name' => 'Durand', 'prenom' => 'Léa', 'cin' => 'ZZ1', 'email' => 'lea@example.com',
            'password' => 'motdepasse', 'typeUser' => $type->id_type,
        ])->assertCreated()->assertJsonPath('error', false);

        $this->assertDatabaseHas('users', ['email' => 'lea@example.com', 'typeUserIdType' => $type->id_type]);
    }

    public function test_un_conge_est_toujours_cree_pour_soi(): void
    {
        [$moi, $autre] = [$this->collaborateur(), $this->collaborateur()];

        $this->actingAs($moi, 'api')->postJson('/api/demandeconge/create', [
            'userIdUser' => $autre->id_user, 'date_debut' => '2027-01-04', 'date_fin' => '2027-01-08', 'validation' => true,
        ])->assertOk();

        $this->assertDatabaseHas('demande_conges', ['userIdUser' => $moi->id_user, 'validation' => false]);
        $this->assertDatabaseMissing('demande_conges', ['userIdUser' => $autre->id_user]);
    }

    public function test_les_donnees_des_autres_sont_inaccessibles(): void
    {
        $autre = $this->collaborateur();
        $conge = Demandeconge::create(['userIdUser' => $autre->id_user, 'date_debut' => '2027-01-04', 'date_fin' => '2027-01-08']);
        $doc = Habilite::create(['userIdUser' => $autre->id_user, 'label' => 'HabiliteFiles/x.pdf']);
        $chantier = Chantier::create(['nom_chantier' => 'Pont']);
        $this->actingAs($this->collaborateur(), 'api');

        $this->getJson("/api/user/$autre->id_user")->assertStatus(403);
        $this->getJson("/api/demandeconge/$autre->id_user")->assertStatus(403);
        $this->putJson('/api/demandeconge/annulation', ['id_demande' => $conge->id_demande, 'annulation' => true])->assertStatus(403);
        $this->getJson("/api/affectations/user/$autre->id_user")->assertStatus(403);
        $this->getJson("/api/habilite/$autre->id_user")->assertStatus(403);
        $this->getJson("/api/habilite/HabiliteUploads/$doc->id_habilite")->assertStatus(403);
        $this->deleteJson("/api/habilite/$doc->id_habilite")->assertStatus(403);
        $this->getJson("/api/chantier/$chantier->id_Chantier")->assertStatus(403);
        $this->getJson("/api/chantier/$chantier->id_Chantier/plans")->assertStatus(403);
    }

    public function test_un_collaborateur_voit_ses_chantiers(): void
    {
        $moi = $this->collaborateur();
        $chantier = Chantier::create(['nom_chantier' => 'Pont']);
        Affectation::create([
            'date_debut' => '2027-01-01', 'date_fin' => '2027-02-01',
            'userIdUser' => $moi->id_user, 'chantierIdChantier' => $chantier->id_Chantier,
        ]);
        $this->actingAs($moi, 'api');

        $this->getJson("/api/users/$moi->id_user/chantiers")->assertOk()->assertJsonPath('chantiers.0.nom_chantier', 'Pont');
        $this->getJson("/api/chantier/$chantier->id_Chantier")->assertOk();
        $this->getJson("/api/chantier/$chantier->id_Chantier/plans")->assertOk()->assertExactJson([]);
    }

    public function test_habilitation_ajout_remplacement_et_suppression(): void
    {
        Storage::fake('local');
        $moi = $this->collaborateur();
        $this->actingAs($moi, 'api');

        $id = $this->postJson('/api/habilite', ['label' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')])
            ->assertSuccessful()->assertJsonPath('userIdUser', $moi->id_user)->json('id_habilite');
        $ancien = Habilite::find($id)->label;
        Storage::disk('local')->assertExists($ancien);

        $this->putJson("/api/habilite/$id", ['label' => UploadedFile::fake()->create('b.pdf', 10, 'application/pdf')])->assertOk();
        Storage::disk('local')->assertMissing($ancien);

        $this->get("/api/habilite/HabiliteUploads/$id")->assertOk()->assertDownload();
        $this->deleteJson("/api/habilite/$id")->assertOk();
        $this->assertDatabaseCount('habilite', 0);
    }

    public function test_documents_geres_par_l_admin_et_lus_par_l_equipe(): void
    {
        Storage::fake('local');
        [$admin, $membre, $autre] = [$this->admin(), $this->collaborateur(), $this->collaborateur()];
        $chantier = Chantier::create(['nom_chantier' => 'Pont']);
        Affectation::create([
            'date_debut' => '2027-01-01', 'date_fin' => '2027-02-01',
            'userIdUser' => $membre->id_user, 'chantierIdChantier' => $chantier->id_Chantier,
        ]);
        $url = "/api/chantier/$chantier->id_Chantier/documents";
        $fichier = fn (string $nom) => ['label' => UploadedFile::fake()->create($nom, 10, 'application/pdf')];

        $this->actingAs($admin, 'api');
        $id = $this->postJson("$url/planning", $fichier('mars.pdf'))
            ->assertCreated()->assertJsonPath('nom', 'mars.pdf')->assertJsonMissingPath('label')->json('id_document');
        $this->putJson("/api/documents/$id", $fichier('avril.pdf'))->assertOk()->assertJsonPath('nom', 'avril.pdf');
        $this->assertCount(1, Storage::disk('local')->allFiles());
        $this->postJson("$url/inconnu", $fichier('a.pdf'))->assertNotFound();
        $this->postJson("$url/planning", ['label' => UploadedFile::fake()->create('a.php', 1, 'text/x-php')])->assertUnprocessable();

        $this->actingAs($membre, 'api');
        $this->getJson("$url/planning")->assertOk()->assertJsonCount(1);
        $this->getJson("$url/certification")->assertOk()->assertJsonCount(0);
        $this->get("/api/documents/$id")->assertOk()->assertDownload('avril.pdf');
        $this->postJson("$url/planning", $fichier('b.pdf'))->assertForbidden();
        $this->deleteJson("/api/documents/$id")->assertForbidden();

        $this->actingAs($autre, 'api');
        $this->getJson("$url/planning")->assertForbidden();
        $this->getJson("/api/documents/$id")->assertForbidden();

        $this->actingAs($admin, 'api')->deleteJson("/api/documents/$id")->assertNoContent();
        $this->assertCount(0, Storage::disk('local')->allFiles());
    }

    public function test_tableau_de_bord_calcule_sur_les_vraies_donnees(): void
    {
        $this->travelTo('2027-03-15');
        [$admin, $affecte, $enConge] = [$this->admin(), $this->collaborateur(), $this->collaborateur()];
        $chantier = Chantier::create(['nom_chantier' => 'Pont']);
        Chantier::create(['nom_chantier' => 'Tunnel']);
        foreach ([$affecte, $enConge] as $user) {
            Affectation::create([
                'date_debut' => '2027-02-10', 'date_fin' => '2027-03-15',
                'userIdUser' => $user->id_user, 'chantierIdChantier' => $chantier->id_Chantier,
            ]);
        }
        Demandeconge::create(['userIdUser' => $enConge->id_user, 'date_debut' => '2027-03-15', 'date_fin' => '2027-03-16', 'validation' => true]);

        $this->actingAs($affecte, 'api')->getJson('/api/dashboard')->assertForbidden();
        $this->actingAs($admin, 'api')->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('collaborateurs', ['affectes' => 1, 'enConge' => 1, 'nonAffectes' => 0])
            ->assertJsonPath('chantiers', ['actifs' => 1, 'inactifs' => 1])
            ->assertJsonCount(7, 'mois')
            ->assertJsonPath('mois.4', ['mois' => '2027-01', 'affectes' => 0, 'nonAffectes' => 2])
            ->assertJsonPath('mois.5', ['mois' => '2027-02', 'affectes' => 2, 'nonAffectes' => 0]);
    }
}
