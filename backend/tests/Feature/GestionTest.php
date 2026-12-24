<?php

namespace Tests\Feature;

use App\Models\Affectation;
use App\Models\Chantier;
use App\Models\Demandeconge;
use App\Models\TypeUser;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GestionTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $lea;
    private Chantier $pont;
    private Chantier $tunnel;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2027-03-01');
        Storage::fake('local');
        $this->admin = $this->utilisateur('Alix', TypeUser::ADMIN);
        $this->lea = $this->utilisateur('Lea', TypeUser::COLLABORATEUR);
        $this->pont = Chantier::create(['nom_chantier' => 'Pont']);
        $this->tunnel = Chantier::create(['nom_chantier' => 'Tunnel']);
    }

    private function utilisateur(string $prenom, string $role): User
    {
        $u = new User(['name' => 'Test', 'prenom' => $prenom, 'cin' => $prenom, 'email' => "$prenom@example.com", 'password' => Hash::make('motdepasse')]);
        $u->typeUserIdType = TypeUser::firstOrCreate(['label' => $role])->id_type;
        $u->save();

        return $u;
    }

    public function test_personne_sur_deux_chantiers_a_la_fois_ni_pendant_un_conge(): void
    {
        $this->actingAs($this->admin, 'api');
        $a = fn (string $du, string $au, Chantier $c) => ['user' => $this->lea->id_user, 'chantier' => $c->id_Chantier, 'date_debut' => $du, 'date_fin' => $au];
        $id = $this->postJson('/api/affectations', $a('2027-03-01', '2027-03-12', $this->pont))->assertCreated()->json('data.id_affectation');
        $this->postJson('/api/affectations', $a('2027-03-12', '2027-03-20', $this->tunnel))->assertStatus(422);
        $this->putJson("/api/affectations/$id", $a('2027-03-01', '2027-03-10', $this->pont))->assertOk(); // pas en conflit avec elle-même
        Demandeconge::create(['userIdUser' => $this->lea->id_user, 'date_debut' => '2027-03-15', 'date_fin' => '2027-03-16', 'validation' => true]);
        $this->postJson('/api/affectations', $a('2027-03-11', '2027-03-20', $this->tunnel))->assertStatus(422);
        $this->postJson('/api/affectations', $a('2027-03-17', '2027-03-20', $this->tunnel))->assertCreated();
    }

    public function test_une_demande_de_conge_ne_recoit_qu_une_reponse(): void
    {
        $this->actingAs($this->lea, 'api');
        $this->postJson('/api/demandeconge/create', ['date_debut' => '2027-02-20', 'date_fin' => '2027-02-21'])->assertStatus(422);
        $this->postJson('/api/demandeconge/create', ['date_debut' => '2027-04-05', 'date_fin' => '2027-04-09'])->assertOk();
        $this->postJson('/api/demandeconge/create', ['date_debut' => '2027-04-09', 'date_fin' => '2027-04-12'])->assertStatus(422);
        $id = ['id_demande' => Demandeconge::first()->id_demande];

        $this->actingAs($this->admin, 'api')->putJson('/api/demandeconge/validation', $id)->assertOk();
        $this->putJson('/api/demandeconge/refuser', $id)->assertStatus(422);
        $this->getJson('/api/demandeconge')->assertJsonPath('0.statut', 'valide')->assertJsonPath('0.nom', 'Lea Test');
        $this->actingAs($this->lea, 'api')->putJson('/api/demandeconge/annulation', $id)->assertOk();
        $this->putJson('/api/demandeconge/annulation', $id)->assertStatus(422);
    }

    public function test_le_pointage_du_jour_se_corrige_sans_doublon(): void
    {
        Affectation::create(['userIdUser' => $this->lea->id_user, 'chantierIdChantier' => $this->pont->id_Chantier, 'date_debut' => '2027-02-01', 'date_fin' => '2027-04-01']);
        $this->actingAs($this->admin, 'api');
        $this->getJson('/api/pointage/jour/2027-03-01')->assertOk()->assertJsonCount(1)->assertJsonPath('0.chantier', 'Pont')->assertJsonPath('0.present', null);
        foreach ([true, false] as $present) {
            $this->putJson('/api/pointage/jour/2027-03-01', ['lignes' => [['id_user' => $this->lea->id_user, 'present' => $present]]])->assertOk()->assertJsonPath('0.present', $present);
        }
        $this->assertDatabaseCount('pointage', 1);
        $this->getJson('/api/pointage/mois?mois=2027-03')->assertJsonPath('0', ['nom' => 'Lea Test', 'presents' => 0, 'absents' => 1]);
        $this->putJson('/api/pointage/jour/2027-03-02', ['lignes' => [['id_user' => $this->lea->id_user, 'present' => true]]])->assertStatus(422);
        $this->getJson('/api/pointage/jour/2027-02-30')->assertStatus(422);
    }

    public function test_plan_prive_et_notification_pour_l_equipe_seulement(): void
    {
        Affectation::create(['userIdUser' => $this->lea->id_user, 'chantierIdChantier' => $this->pont->id_Chantier, 'date_debut' => '2027-02-01', 'date_fin' => '2027-04-01']);
        $this->actingAs($this->admin, 'api');
        $envoi = fn (Chantier $c, string $nom) => $this->postJson('/api/plans', ['chantierIdChantier' => $c->id_Chantier, 'label' => UploadedFile::fake()->create($nom, 5, 'application/pdf')]);
        $id = $envoi($this->pont, 'coupe.pdf')->assertCreated()->assertJsonMissingPath('label')->json('id_plan');
        $autre = $envoi($this->tunnel, 'secret.pdf')->json('id_plan');
        $this->postJson('/api/plans', ['chantierIdChantier' => $this->pont->id_Chantier, 'label' => UploadedFile::fake()->create('a.php', 1)])->assertStatus(422);

        $this->actingAs($this->lea, 'api');
        $this->getJson('/api/notification')->assertOk()->assertJsonCount(1)->assertJsonPath('0.message', 'Nouveau plan : coupe.pdf');
        $this->get("/api/plans/$id")->assertOk()->assertDownload('coupe.pdf');
        $this->getJson("/api/plans/$autre")->assertForbidden();

        $this->actingAs($this->admin, 'api')->deleteJson("/api/chantier/{$this->tunnel->id_Chantier}")->assertOk();
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_un_compte_desactive_est_refuse_et_l_admin_ne_se_bloque_pas(): void
    {
        $jeton = $this->postJson('/api/user/login', ['email' => 'Lea@example.com', 'password' => 'motdepasse'])->json('token');
        $this->lea->update(['restraction' => true]);
        $this->withToken($jeton)->getJson('/api/notification')->assertStatus(401);
        $this->postJson('/api/user/login', ['email' => 'Lea@example.com', 'password' => 'motdepasse'])->assertStatus(403);

        $this->actingAs($this->admin, 'api');
        $this->putJson("/api/user/{$this->admin->id_user}", ['restraction' => true])->assertStatus(422);
        $this->deleteJson("/api/user/{$this->admin->id_user}")->assertStatus(422);
        $this->putJson('/api/user/mot-de-passe', ['actuel' => 'faux', 'nouveau' => 'nouveaumdp', 'nouveau_confirmation' => 'nouveaumdp'])->assertStatus(422);
        $this->putJson('/api/user/mot-de-passe', ['actuel' => 'motdepasse', 'nouveau' => 'nouveaumdp', 'nouveau_confirmation' => 'nouveaumdp'])->assertOk();
        $this->assertTrue(Hash::check('nouveaumdp', $this->admin->fresh()->password));
    }

    public function test_la_demonstration_se_remplit_et_bloque_les_envois(): void
    {
        $this->travelBack();
        Chantier::query()->delete();
        $this->seed();
        $this->actingAs($this->admin, 'api');
        $this->getJson('/api/chantiers')->assertOk()->assertJsonCount(5);
        $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('congesEnAttente', 2)->assertJsonCount(3, 'habilitations');
        config(['app.demo' => true]);
        $this->getJson('/api/demo')->assertJsonCount(2, 'comptes');
        $this->postJson('/api/plans', ['label' => UploadedFile::fake()->create('a.pdf', 1)])->assertForbidden();
        $this->deleteJson("/api/user/{$this->lea->id_user}")->assertForbidden();
    }

    public function test_chacun_fait_avancer_ses_taches_seulement(): void
    {
        $this->actingAs($this->admin, 'api');
        $url = "/api/chantier/{$this->pont->id_Chantier}/taches";
        $this->postJson($url, ['titre' => 'Coffrage', 'userIdUser' => $this->lea->id_user])->assertStatus(422); // pas encore affectée
        Affectation::create(['userIdUser' => $this->lea->id_user, 'chantierIdChantier' => $this->pont->id_Chantier, 'date_debut' => '2027-03-01', 'date_fin' => '2027-03-20']);
        $sienne = $this->postJson($url, ['titre' => 'Coffrage', 'userIdUser' => $this->lea->id_user, 'echeance' => '2027-02-26'])->assertCreated()->json('id_tache');
        $autre = $this->postJson($url, ['titre' => 'Peinture'])->assertCreated()->assertJsonPath('statut', 'a_faire')->json('id_tache');
        $this->getJson('/api/dashboard')->assertJsonCount(1, 'tachesEnRetard')->assertJsonPath('tachesEnRetard.0.personne', 'Lea Test');

        $this->actingAs($this->lea, 'api');
        $this->getJson('/api/mes-taches')->assertJsonCount(1);
        $this->putJson("/api/taches/$sienne/statut", ['statut' => 'perdu'])->assertStatus(422);
        $this->putJson("/api/taches/$sienne/statut", ['statut' => 'fait'])->assertOk();
        $this->putJson("/api/taches/$autre/statut", ['statut' => 'fait'])->assertForbidden();
        $this->putJson("/api/taches/$sienne", ['titre' => 'x'])->assertForbidden();
        $this->deleteJson("/api/taches/$sienne")->assertForbidden();
        $this->getJson("/api/chantier/{$this->tunnel->id_Chantier}/taches")->assertForbidden();
        $this->getJson("/api/chantier/{$this->pont->id_Chantier}")->assertJsonPath('taches_count', 2)->assertJsonPath('taches_faites', 1);
    }

    public function test_les_montants_sont_reserves_a_l_administrateur(): void
    {
        $this->actingAs($this->admin, 'api');
        $id = $this->pont->id_Chantier;
        $this->putJson("/api/chantier/update/$id", ['budget' => 1000])->assertOk();
        $this->postJson("/api/chantier/$id/depenses", ['libelle' => 'Acier', 'categorie' => 'materiaux', 'montant' => 250.5, 'date' => '2027-02-27'])->assertCreated();
        $this->postJson("/api/chantier/$id/depenses", ['libelle' => 'Acier', 'categorie' => 'materiaux', 'montant' => -5, 'date' => '2027-02-27'])->assertStatus(422);
        $this->postJson("/api/chantier/$id/depenses", ['libelle' => 'Acier', 'categorie' => 'materiaux', 'montant' => 5, 'date' => '2027-04-01'])->assertStatus(422);
        $this->getJson("/api/chantier/$id")->assertJsonPath('budget', 1000)->assertJsonPath('depense', 250.5);
        $this->getJson('/api/dashboard')->assertJsonPath('budget.depense', 250.5);

        Affectation::create(['userIdUser' => $this->lea->id_user, 'chantierIdChantier' => $id, 'date_debut' => '2027-03-01', 'date_fin' => '2027-03-20']);
        $this->actingAs($this->lea, 'api')->getJson("/api/chantier/$id")->assertOk()->assertJsonMissingPath('budget')->assertJsonMissingPath('depense');
        $this->getJson("/api/chantier/$id/depenses")->assertForbidden();
        foreach (["/api/users/{$this->lea->id_user}/chantiers", "/api/affectations/user/{$this->lea->id_user}"] as $url) {
            $this->assertStringNotContainsString('budget', $this->getJson($url)->assertOk()->content());
        }
    }
}
