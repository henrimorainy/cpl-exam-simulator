# CPL Simulator

Application de simulation d'examen théorique CPL (Licence de pilote professionnel).

L'objectif : reproduire fidèlement les conditions d'un examen officiel — tirage des questions
selon des quotas par chapitre, chronomètre, mélange des réponses, verrouillage définitif —
puis fournir une correction détaillée et un historique de progression.

## Architecture

```
client/                       React 19 + TypeScript + Vite + Tailwind 4
server/                       API Node.js + Express 5 + Prisma 6
  prisma/schema.prisma        modèle de données
  prisma/migrations/          migrations SQL versionnées
  src/index.ts                point d'entrée de l'API
  src/lib/prisma.ts           client Prisma partagé
  src/seed/                   import de la banque de questions
    subjects.ts               catalogue des 10 matières
    parser.ts                 analyseur des recueils .txt
    seed.ts                   script d'import
  data/questions-txt/         recueils de QCM (sources brutes)
```

## Banque de questions

Les recueils bruts sont dans `server/data/questions-txt/`. Le script de seed les
analyse et remplit la base : **10 matières, 73 chapitres, 5 917 questions**.

| Matière | Questions | Chapitres |
|---|---:|---:|
| DRA — Droit aérien et réglementation | 460 | 13 |
| CGA — Connaissances générales de l'aéronef | 541 | 14 |
| PSV — Performances, masse et centrage | 708 | 3 |
| NAV — Navigation générale | 90 | 5 |
| MTO — Météorologie | 748 | 6 |
| OPS — Procédures opérationnelles | 569 | 4 |
| PVA — Principes du vol | 1 925 | 8 |
| IDB — Instruments de bord et systèmes | 518 | 6 |
| RDO — Radionavigation | 207 | 9 |
| FA — Facteurs humains | 151 | 5 |

48 questions des sources sont écartées automatiquement : questions rédigées sans
options, ou dont la réponse d'origine est « indéterminable ». 197 questions
porteuses d'une réserve (⚠ dans les sources) sont importées et signalées.

Le seed est **idempotent** : le relancer met à jour l'existant sans créer de doublons.

```bash
npm run db:seed --prefix server        # import complet
npm run db:seed:dry --prefix server    # analyse seule, aucune écriture
npm run db:seed --prefix server -- --reset   # vide puis réimporte
```

Les questions sont identifiées par `<CODE>-<numéro>` (ex. `NAV-001`) et chaque
matière reçoit un quota de questions par chapitre, calculé proportionnellement
au contenu de chaque chapitre.

### Épreuves générées

- **10 épreuves mono-matière** (`DRA-SEUL`, `NAV-SEUL`…) — format « une matière = une épreuve »
- **1 épreuve groupée de démonstration** (`COMMUNE`) — DRA + FA + MTO + RDO, 86 questions, 170 min

## Modélisation des épreuves

Le modèle gère **les deux formats**, sans code spécifique :

| Format | Reproduction |
|---|---|
| « Une matière = une épreuve » (EASA / ATPL) | une `ExamPaper` ne contenant qu'une seule matière |
| Épreuve groupée (ex : épreuve commune PPL) | une `ExamPaper` contenant plusieurs matières, un seuil global |

- `ExamPaper` : l'épreuve (nom, durée totale, actif/inactif)
- `ExamPaperSubject` : la composition — matières, nombre de questions, ordre, seuil individuel optionnel
- `ExamSession` : la copie d'un candidat, avec son seuil `passThreshold` (**75 % par défaut**, modifiable
  au cas par cas) et son `thresholdMode` :
  - `PER_SUBJECT` : le seuil s'applique à **chaque** matière (norme CPL)
  - `GLOBAL` : le seuil s'applique à la **moyenne pondérée** de l'épreuve
- `SessionSubjectResult` : résultat par matière — indispensable pour les épreuves groupées,
  puisqu'on ne repasse que la matière échouée.

Le seuil de réussite par défaut est de **75 %** (`Subject.passThreshold`), conformément à la norme
ICAO/EASA, mais il reste paramétrable matière par matière et session par session.

## Installation

Prérequis : **Node.js 20+** et npm.

### Windows (PowerShell)

```powershell
# 1. dépendances (à la racine, puis dans server et client)
npm install
cd server; npm install
cd ..\client; npm install
cd ..

# 2. variables d'environnement
copy server\.env.example server\.env

# 3. base de données, client Prisma et banque de questions
cd server
npm run prisma:generate
npm run db:migrate
npm run db:seed
cd ..

# 4. lancer l'application (client + serveur)
npm run dev
```

### macOS / Linux

```bash
npm install
(cd server && npm install)
(cd client && npm install)

cp server/.env.example server/.env
(cd server && npm run prisma:generate && npm run db:migrate && npm run db:seed)

npm run dev
```

- API : http://localhost:4000/api/health
- Client : http://localhost:5173 (le proxy `/api` pointe vers le port 4000)

## Scripts utiles (dossier `server`)

| Commande | Effet |
|---|---|
| `npm run dev` | API en mode watch |
| `npm run typecheck` | vérification TypeScript |
| `npm run build` | compilation vers `dist/` |
| `npm run prisma:generate` | génère le client Prisma |
| `npm run db:migrate` | applique les migrations (dev) |
| `npm run db:deploy` | applique les migrations (production) |
| `npm run db:status` | état des migrations |
| `npm run db:studio` | explorateur de base de données |
| `npm run db:seed` | importe la banque de questions (idempotent) |
| `npm run db:seed:dry` | analyse les fichiers sources sans écrire |
| `npm run db:setup` | `generate` + `migrate deploy` + `seed` en une fois |
| `npm run db:reset` | réinitialise la base |

## Technologies

- React, TypeScript, Vite, Tailwind CSS
- Node.js, Express, Prisma, SQLite (développement)

## API

Base : `http://localhost:4000/api`

### Authentification

| Méthode | Route | Corps / En-tête |
|---|---|---|
| `POST` | `/auth/register` | `{ email, password, firstName, lastName }` |
| `POST` | `/auth/login` | `{ email, password }` |
| `GET` | `/auth/me` | `Authorization: Bearer <jeton>` |

Les mots de passe sont hachés avec **scrypt** (module `crypto` de Node, aucune
dépendance native). Les jetons sont des **JWT HS256** signés avec `JWT_SECRET`,
valables 7 jours.

### Épreuves et sessions

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/papers` | catalogue des épreuves (simple / groupée) |
| `GET` | `/papers/:id` | composition détaillée |
| `POST` | `/sessions` | démarrer une session |
| `GET` | `/sessions` | historique du candidat |
| `GET` | `/sessions/:id` | copie en cours (sans les réponses) |
| `PATCH` | `/sessions/:id/questions/:position` | répondre / verrouiller / ouvrir |
| `POST` | `/sessions/:id/finish` | terminer et corriger |
| `POST` | `/sessions/:id/abandon` | abandonner (aucun résultat) |
| `GET` | `/sessions/:id/results` | correction détaillée avec explications |

Démarrage d'une session :

```json
{ "paperId": 11, "passThreshold": 50, "ignoreTopicQuotas": false }
```

- `passThreshold` (facultatif) : **seuil dérogatoire** pour un entraînement. Il
  remplace les seuils officiels pour toutes les matières de la session
  (`customThreshold = true`). Sans ce champ, le seuil officiel de 75 % s'applique.
- `ignoreTopicQuotas` (facultatif) : tirage aléatoire sans respect des quotas
  par chapitre.

Répondre à une question :

```json
{ "selectedDisplay": "B", "lock": true }
```

`lock: true` **verrouille définitivement** la réponse : toute tentative de
modification renvoie `409`. Sans `lock`, la réponse reste modifiable jusqu'à la
fin de la session.

### Garanties appliquées côté serveur

| Règle | Mise en œuvre |
|---|---|
| Chronomètre | `endsAt` calculé à la création ; toute écriture après l'échéance clôt la session en `TIMEOUT` |
| Une session à la fois | démarrer une nouvelle session abandonne automatiquement la précédente |
| Mélange des options | `optionOrder` tiré au démarrage, figé pour la session |
| Réponses non divulguées | la copie en cours ne renvoie ni `correctOption` ni `explanation` |
| Verrouillage | `state = LOCKED` définitif, contrôlé à chaque `PATCH` |
| Propriété | une session n'est accessible qu'à son candidat (`403` sinon) |
| Correction | `SessionSubjectResult` par matière + score global, calculés en base |

### Modes de seuil

- `PER_SUBJECT` (défaut) : **75 % dans chaque matière** — norme CPL. Une seule
  matière sous le seuil fait échouer l'épreuve.
- `GLOBAL` : seuil appliqué à la moyenne pondérée.

## Interface candidat

Le client React (`client/`) consomme l'API via le proxy Vite (`/api`).

| Page | Route | Contenu |
|---|---|---|
| Connexion / inscription | `/connexion`, `/inscription` | formulaire, erreurs de champ, session restaurée au rechargement |
| Tableau de bord | `/` | épreuves passées / réussies, meilleur score, progression par matière, reprise d'une session en cours |
| Catalogue | `/epreuves` | 10 épreuves par matière + l'épreuve groupée, durée, volume, démarrage |
| Examen | `/examen/:id` | une question à la fois, chronomètre synchronisé sur `endsAt`, navigation libre, enregistrement sans valider, **validation définitive**, navigateur de questions, clôture manuelle |
| Résultats | `/resultats/:id` | score et verdict, détail par matière (seuil appliqué), correction dépliable avec bonne réponse, choix du candidat et explication |
| Historique | `/historique` | toutes les sessions, filtres Terminées / En cours, moyenne et taux de réussite |

Le seuil affiché provient de la session (`passThreshold`) : une session lancée
avec un seuil dérogatoire est corrigée avec ce seuil, une session officielle
avec le seuil officiel (75 % par défaut).

### Charte graphique

Palette appliquée dans `client/src/index.css` (`@theme` Tailwind) : turquoise
`#5EC8CB`, jaune `#FBC15E`, orange `#F7923A`, corail `#E8604C`, marine
`#14507A`, bleu ciel `#3BA8DE`, fond `#F5F6F7`. Coins arrondis 20 px, ombres
douces, gros chiffres fins (classe `.numeral`), typographie Open Sans / Lato.

## Prochaines étapes

- Back-office d'administration de la banque de questions
- Tableau de maîtrise par chapitre (les quotas par chapitre sont déjà en base)
