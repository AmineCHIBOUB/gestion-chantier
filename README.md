# Gestion de chantier

Application web de gestion de chantiers pour les entreprises du BTP : suivi des chantiers, affectation des équipes, pointage, demandes de congé, habilitations et plans.

## Voir le site

**[gestion-chantier-demo.onrender.com](https://gestion-chantier-demo.onrender.com)**

Sur la page de connexion, choisir administrateur ou collaborateur. Les données sont fictives. Après une période sans visite, le premier chargement prend environ une minute.

## Fonctionnalités

![Tableau de bord](docs/tableau-de-bord.png)

**Administrateur**
- **Tableau de bord** : effectif du jour, planning de tous les chantiers, retards, budgets, présence, congés à valider
- **Chantiers** : en grille, en liste ou sur une carte, avec plans, autorisations, certifications et comptes rendus
- **Tâches** : tableau à trois colonnes par chantier, cartes à déplacer, responsable, échéance et priorité
- **Budget** : dépenses par catégorie et alerte en cas de dépassement
- **Recherche** : `Ctrl K` pour aller à un chantier, une personne ou une page
- **Affectations** : une personne ne peut pas être sur deux chantiers à la fois, ni affectée pendant un congé validé
- **Pointage** : présence de toute l'équipe en un écran, totaux du mois
- **Congés** : réponse aux demandes, définitive une fois donnée
- **Habilitations** : date de fin de validité et alerte 60 jours avant (CACES, travail en hauteur…)
- **Équipe** : comptes, rôles, désactivation immédiate d'un accès

**Collaborateur**
- Son chantier du jour et ses tâches, qu'il marque comme terminées
- Ses chantiers, leurs plans et leurs documents, l'itinéraire, les messages du chantier
- Ses demandes de congé et ses habilitations

Thème clair ou sombre, et interface adaptée au téléphone.

![Tâches d'un chantier](docs/taches.png)

**Sécurité**
- Authentification par jeton JWT, connexions limitées à cinq essais par minute
- Droits vérifiés par l'API : un collaborateur n'accède qu'à ses données et à ses chantiers
- Budgets et dépenses jamais envoyés à un collaborateur
- Fichiers stockés hors du dossier public

## Stack technique

| Partie | Technologies |
|---|---|
| API | PHP 8.2+, Laravel 11, JWT (`tymon/jwt-auth`) |
| Interface | React 18, React Router, Vite, Leaflet, composants et styles écrits pour l'application |
| Base de données | MySQL, MariaDB ou SQLite |
| Tests | PHPUnit, Vitest |

## Installation

Prérequis : PHP 8.2+, Composer, Node.js 20+.

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
touch database/database.sqlite   # ou configurer MySQL dans .env
php artisan migrate --seed
php artisan serve
```

```bash
cd frontend
npm install
npm run dev
```

L'application est sur `http://localhost:3000`, l'API sur `http://localhost:8000/api`.

## Comptes de démonstration

`--seed` crée une entreprise fictive : chantiers, équipe, plannings.

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | admin@example.com | admin1234 |
| Collaborateur | lea@example.com | equipe1234 |

Ces comptes sont publics : pour une vraie utilisation, changer tous les mots de passe.

## Tests

```bash
cd backend && php artisan test
cd frontend && npm test
```

## Démonstration en ligne

`Dockerfile` construit une image qui contient l'API et l'interface, et `render.yaml` la décrit pour [Render](https://render.com). Avec `APP_DEMO=true`, les données sont recréées à chaque démarrage puis toutes les six heures, et l'envoi de fichiers comme la modification des comptes sont bloqués.

## Auteur

Amine CHIBOUB · [LinkedIn](https://www.linkedin.com/in/mohamed-amine-chiboub/) · [GitHub](https://github.com/AmineCHIBOUB)
