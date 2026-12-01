# CPL Simulator

Application de simulation d'examen théorique CPL (Licence de pilote professionnel).

L'objectif : reproduire fidèlement les conditions d'un examen officiel — tirage des questions
selon des quotas par chapitre, chronomètre, mélange des réponses, verrouillage définitif —
puis fournir une correction détaillée et un historique de progression.

## Architecture

```
client/                   React 19 + TypeScript + Vite + Tailwind 4
server/                   API Node.js + Express 5 + Prisma 6
  prisma/schema.prisma    modèle de données
  prisma/migrations/      migrations SQL versionnées
  src/index.ts            point d'entrée de l'API
```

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

# 3. base de données + client Prisma
cd server
npm run prisma:generate
npm run db:migrate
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
(cd server && npm run prisma:generate && npm run db:migrate)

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
| `npm run db:reset` | réinitialise la base |

## Technologies

- React, TypeScript, Vite, Tailwind CSS
- Node.js, Express, Prisma, SQLite (développement)
