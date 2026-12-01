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

## Prochaines étapes

- Authentification (inscription, connexion, rôles `CANDIDATE` / `ADMIN`)
- Moteur d'examen : tirage par quotas, mélange des options, verrouillage, correction
- Interface candidat (écran d'examen, chronomètre, résultats détaillés)
- Back-office d'administration de la banque de questions
