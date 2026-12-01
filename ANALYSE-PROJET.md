# Analyse du projet `cpl-exam-simulator`

> Document d'analyse rédigé à partir de l'état réel du dépôt (commit `89c9145` — « Schéma de base de données »).
>
> **Mise à jour du 1er décembre 2026** — les points 🔴 et 🟠 des sections 7 et 8 ont été corrigés :
> seuil par défaut à 75 %, compilation serveur réparée, épreuves groupées modélisées.
> Voir la section 9 « Corrections apportées ».

---

## 1. En une phrase

Vous construisez **une plateforme web de simulation d'examen théorique CPL(A)** — la licence de pilote
professionnel — qui reproduit fidèlement les conditions réelles de l'épreuve : tirage aléatoire des questions
selon des quotas par matière, chronomètre, verrouillage définitif des réponses, correction et résultats
historiques par candidat.

Autrement dit : **un « simulateur d'examen » type module d'e-learning aéronautique**, pas un simple quiz.

---

## 2. Le CPL, et pourquoi cette application a du sens

| | |
|---|---|
| **CPL** | *Commercial Pilot Licence* — licence de pilote professionnel (avion). C'est l'étape après le PPL, avant l'ATPL/compagnie. |
| **Examen théorique** | Série d'épreuves QCM, une par matière (Droit aérien, Météorologie, Navigation, Facteurs humains, Communications, Performances et préparation du vol, Connaissance générale de l'aéronef, Principes du vol…). |
| **Règle clé** | Le seuil de réussite est **75 % dans chaque matière**, sans compensation entre matières. Une seule matière ratée = épreuve à repasser. |
| **Cadre** | ICAO Annexe 1, décliné par chaque autorité nationale (EASA en Europe, **ACM à Madagascar**, DGAC en France). Le programme est identique, seuls les quotas, durées et modalités pratiques changent. |

D'où l'intérêt du produit : l'échec vient presque toujours de la **gestion du temps** et de la **couverture
du programme**, pas de la connaissance pure. Un simulateur qui reproduit le format réel (mêmes quotas,
même chrono, mêmes contraintes) est donc un outil de préparation crédible — et monétisable.

---

## 3. Ce que contient réellement le dépôt aujourd'hui

```
cpl-exam-simulator/
├── client/            React 19 + TypeScript + Vite 8 + Tailwind 4
├── server/            Node + Express 5 + Prisma 6 + SQLite
│   ├── prisma/schema.prisma        ← le vrai travail déjà fait
│   ├── prisma/migrations/…         ← migration initiale appliquée
│   └── src/index.ts                ← serveur express : 14 lignes (health check)
├── README.md
└── package.json       script « dev » racine (concurrently client + serveur)
```

### État d'avancement

| Brique | État |
|---|---|
| Modèle de données | ✅ **Complet et abouti** (7 tables, index, contraintes) |
| Migration SQL | ✅ Générée et versionnée |
| API serveur | 🟡 Uniquement `GET /api/health` (14 lignes) |
| Authentification | ❌ Modèle prévu (`passwordHash`), **aucun code** |
| Interface React | ❌ Encore le **template de démo Vite** (compteur + logos) |
| Banque de questions | ❌ Pas de dossier `data/`, pas de script d'import ni de *seed* |
| Moteur d'examen | ❌ À écrire |
| Tests | ❌ Aucun |

**Conclusion honnête : le projet est à ~15 %.** Vous avez fait le plus difficile — penser le modèle de données
et les règles de gestion — mais tout le reste (API, UI, contenu) est encore devant vous.

---

## 4. Ce que le schéma Prisma raconte (c'est le cœur du produit)

Le schéma n'est pas un schéma de quiz générique : **chaque table encode une règle d'examen réelle.**

### `User` — deux rôles
`CANDIDATE` | `ADMIN`, avec `isActive` (désactivation) et `lastLoginAt` (suivi).
→ Il y a donc **deux applications en une** : l'espace candidat et un back-office d'administration.

### `Subject` — la matière, paramétrée et non codée en dur
`code` (NAV, IDB, FH…), `questionCount`, `durationMinutes`, `passThreshold` (défaut 70), `displayOrder`, `isActive`.
→ Le format de l'examen est **piloté par la base**, pas par le code. On peut ajuster un quota ou une durée
sans redéployer, et gérer plusieurs autorités/versions du programme.

### `Topic` + `SubjectTopicQuota` — la structuration du programme
Chaque matière est découpée en chapitres (`PERFO`, `PSV`, `PCCA`…), chacun avec **un quota de questions**.
→ À la génération de l'examen, on ne pioche pas au hasard dans la matière : on respecte la **répartition
officielle du programme**. C'est ce qui rend la simulation crédible (et le diagnostic pédagogique exploitable).

### `Question` — la banque
Identifiant lisible (`NAV-001`), énoncé, 4 options, bonne réponse, **explication**, difficulté, `isActive`
(suppression logique : on n'efface jamais une question déjà utilisée dans une copie).
→ L'`explanation` montre que l'intention dépasse l'examen blanc : c'est aussi un **outil d'apprentissage**.

### `ExamSession` — la copie, figée au démarrage
`startedAt` / `endsAt` / `finishedAt`, `status` (IN_PROGRESS | FINISHED | ABANDONED), `finishReason`
(USER | TIMEOUT | ABANDON), et surtout **`totalQuestions`, `durationMinutes`, `passThreshold` recopiés**.
→ Décision d'architecte importante : le barème est **figé au moment du départ**. Si demain vous passez un quota
de 25 à 30 questions, les anciennes copies restent valides et comparables. C'est exactement ce qu'on attend
d'un système de certification.

### `SessionQuestion` — la référence en matière d'anti-triche
| Champ | Rôle |
|---|---|
| `position` 1…N | Ordre imposé de l'épreuve |
| `optionOrder` (« CADB ») | **Les réponses sont mélangées par candidat** : impossible de partager « la réponse B » |
| `state` NOT_VISITED → OPENED → LOCKED | **Verrouillage définitif** d'une question une fois validée |
| `selectedDisplay` | La lettre **affichée**, pas la lettre d'origine |
| `openedAt` / `lockedAt` | Chronométrage fin, par question |
| `isCorrect` | Correction ligne à ligne |

→ Vous avez réimplémenté, en base, le comportement d'une **vraie salle d'examen** : on ne revient pas en
arrière, on ne connaît pas l'ordre des réponses du voisin. C'est la partie la plus mature du projet.
Bonus : `openedAt`/`lockedAt` ouvrent la porte à des **statistiques de comportement** (temps moyen par question,
questions survolées, précipitation en fin d'épreuve).

### Les contraintes techniques déjà posées
`@@unique([sessionId, position])`, `@@unique([sessionId, questionId])` — une question ne peut pas apparaître
deux fois dans une même copie, deux questions ne peuvent pas occuper la même place. Les `onDelete` sont
réfléchis (`Cascade` sur la copie, `Restrict` sur la banque). Bref : **le socle est propre**.

---

## 5. Le parcours utilisateur qui se dessine

**Candidat**
1. Inscription / connexion
2. Choix de la matière (ou de l'épreuve)
3. Écran d'examen : question plein écran, chrono, une seule validation possible
4. Fin (validation, temps écoulé ou abandon) → **correction + explications**
5. Historique : scores, % par matière, progression, matières encore à valider

**Administrateur**
1. CRUD matières / chapitres / quotas
2. CRUD banque de questions + import massif (JSON/CSV — le `README` annonce un dossier `data/`)
3. Comptes candidats (activation, réinitialisation)
4. Suivi : sessions en cours, taux de réussite par matière, questions trop souvent ratées

---

## 6. Stack technique : cohérente, et déjà prête pour la suite

| Couche | Choix | Commentaire |
|---|---|---|
| Front | React 19 + TS + Vite | Moderne, rapide |
| Styles | Tailwind 4 (`@tailwindcss/vite`) | Déjà branché dans `vite.config.ts` |
| Routage | `react-router-dom` 7 | Installé, **pas encore utilisé** |
| Data fetching | `@tanstack/react-query` 5 | Installé, **pas encore utilisé** |
| État global | `zustand` 5 | Installé — pertinent pour l'état du chrono/session |
| HTTP | `axios` | Avec le proxy `/api → :4000` déjà configuré |
| Back | Express 5 + TypeScript (tsx) | OK |
| ORM / DB | Prisma 6 + **SQLite** | Idéal en développement ; à faire évoluer (Postgres) pour la production |
| Validation | `zod` 4 | Installé, à utiliser sur chaque route |

La stack est **surdimensionnée pour un MVP, mais bien choisie** : rien n'est à refaire, tout est à remplir.

---

## 7. Points de vigilance (constats concrets)

### ✅ Bloquant corrigé : compilation du serveur
`server/tsconfig.json` utilise `"moduleResolution": "node"`, **supprimé dans TypeScript 7** (le serveur épingle
`typescript@^7.0.2`). Résultat : `npx tsc --noEmit` échoue avec `TS5108`. Le client, lui, compile et se build
correctement.

→ Correctif : passer à `"module": "NodeNext"` + `"moduleResolution": "NodeNext"` (ou `"nodenext"`/`"bundler"`).

### ✅ Seuil de réussite à 70 % alors que la norme est 75 % — *corrigé*
`passThreshold` est désormais à **75 % par défaut**, tout en restant modifiable
(matière par matière et session par session).

### 🟠 Aucune configuration d'environnement
Pas de `.env`, pas de `.env.example`, pas de `DATABASE_URL` documentée, pas de `prisma generate` tracé,
pas de script `db:migrate` / `db:seed`. Un nouveau développeur ne peut pas démarrer le projet.

### 🟠 Aucun outillage d'authentification
`passwordHash` existe, mais **ni bibliothèque de hachage (bcrypt/argon2), ni JWT/session, ni middleware
d'autorisation** dans les dépendances. C'est la prochaine brique.

### 🟡 Question ouverte de modélisation : matière ou « épreuve » ?
Votre schéma modélise **une session = une matière**, chacune avec son propre seuil. C'est le modèle
« une épreuve par matière » (pratique EASA/ATPL).
Or certains pays (dont la France pour le PPL) regroupent plusieurs matières en **épreuves groupées**
(ex. Réglementation + Facteurs humains + Météo + Communications), avec un seuil sur l'ensemble.
👉 **À trancher maintenant** : si votre cible est l'ACM/EASA « une matière = une épreuve », le schéma est bon.
Si vous visez un format groupé, il manque une entité `Paper`/`Exam` au-dessus de `Subject` — et l'ajouter
après coup coûtera une migration lourde.

### 🟡 Pas de suivi de la « fenêtre de validité »
Les règles réelles imposent de réussir toutes les matières dans une fenêtre (18 mois, nombre de tentatives
limité). Aucune table ne stocke ces crédits/dates d'obtention par matière. À prévoir pour un vrai produit.

---

## 8. En résumé

> Vous ne construisez pas « un site de QCM ». Vous construisez **le simulateur d'examen officiel du CPL :
> le seul endroit où un candidat peut rater son examen avant de le passer pour de vrai.**

Ce qui est déjà excellent : le modèle de données (quotas par chapitre, figement du barème, mélange des
options, verrouillage des réponses, horodatage fin). C'est le travail que 90 % des projets de ce type ratent.
Ce qui reste : tout le reste de l'exécution — API, authentification, interface, moteur d'examen, contenu.

### Feuille de route proposée

| Étape | Contenu | Priorité |
|---|---|---|
| 0 | ~~Corriger `tsconfig` serveur, `.env.example`, scripts `db:*`, seuil à 75~~ | ✅ fait |
| 1 | Auth : inscription, connexion, JWT, middleware `requireAuth` / `requireAdmin` | 🔴 |
| 2 | Seed : 8–10 matières avec chapitres, quotas et durées réels | 🔴 |
| 3 | Import de la banque de questions (JSON/CSV → `Question`) | 🟠 |
| 4 | **Moteur d'examen** : `POST /exam-sessions` (tirage par quotas + mélange), `PATCH` réponse/verrouillage, `POST` terminer, correction | 🟠 |
| 5 | UI candidat : dashboard matières → écran d'examen (chrono, navigation, verrouillage) → résultats avec explications | 🟠 |
| 6 | Historique et statistiques de progression | 🟡 |
| 7 | Back-office admin (questions, matières, candidats) | 🟡 |
| 8 | Passage SQLite → PostgreSQL, déploiement | 🟡 |

---

*Analyse générée automatiquement — novembre 2026.*


---

## 9. Corrections apportées (1er décembre 2026)

### 9.1 Seuil de réussite : 75 % par défaut, mais modifiable

| Niveau | Champ | Valeur |
|---|---|---|
| Matière | `Subject.passThreshold` | **défaut 75** |
| Épreuve (composition) | `ExamPaperSubject.passThreshold` | optionnel — surcharge par matière |
| Session | `ExamSession.passThreshold` | **défaut 75**, modifiable au cas par cas |

Le seuil reste donc **entièrement paramétrable** : une session d'entraînement peut être lancée à 50 %,
une simulation officielle à 75 %. La migration remet à 75 les matières qui étaient à 70.

### 9.2 Épreuves mono-matière **et** groupées

Deux tables ajoutées, sans code conditionnel : c'est le **nombre de matières** qui distingue les formats.

```
ExamPaper ──< ExamPaperSubject >── Subject
    │
    └──< ExamSession ──< SessionQuestion
                    └──< SessionSubjectResult
```

- **Épreuve simple** : `ExamPaper` avec une seule ligne `ExamPaperSubject`.
  C'est exactement le format « une matière = une épreuve » (EASA / ATPL).
- **Épreuve groupée** : `ExamPaper` avec N lignes. Exemple validé en test : *Épreuve commune*
  = Navigation 20 q + Météorologie 20 q + Réglementation 24 q, durée 135 min.

`ExamSession.thresholdMode` décide ensuite **comment** le seuil s'applique :

| Mode | Règle | Usage |
|---|---|---|
| `PER_SUBJECT` (défaut) | 75 % **dans chaque matière** | norme CPL |
| `GLOBAL` | 75 % sur la **moyenne pondérée** | épreuves groupées à seuil unique |

`SessionSubjectResult` conserve le détail par matière : on sait donc quelle matière est validée
et laquelle reste à repasser — sans repasser les matières déjà réussies.

*Test exécuté sur les deux formats* : 85 % / 70 % / 79,17 % donne **ÉCHEC en `PER_SUBJECT`**
(une matière sous le seuil) et **RÉUSSITE en `GLOBAL`** (78,13 % de moyenne). Le comportement attendu
de chaque mode est donc bien respecté.

### 9.3 Compilation réparée

| Fichier | Avant | Après |
|---|---|---|
| `server/tsconfig.json` | `"module": "CommonJS"`, `"moduleResolution": "node"` | `"module": "NodeNext"`, `"moduleResolution": "NodeNext"` (+ `forceConsistentCasingInFileNames`) |

`npx tsc --noEmit` passe, `npx tsc` produit `dist/index.js`, et le serveur compilé répond bien
sur `GET /api/health`. Le client (typecheck + build Vite) reste vert.

### 9.4 Confort de démarrage

- `server/.env.example` versionné (+ `.env` local, ignoré par Git)
- Scripts ajoutés : `typecheck`, `prisma:generate`, `db:migrate`, `db:push`, `db:deploy`, `db:status`, `db:studio`, `db:reset`
- `README.md` réécrit avec une **procédure Windows (PowerShell)** et la doc de la modélisation
- Index ajoutés : `Subject(isActive, displayOrder)`, `Question(topicId, isActive)`, `ExamSession(userId, paperId)`,
  `SessionSubjectResult(subjectId, passed)`

### 9.5 Validation effectuée

Le CLI Prisma ne peut pas télécharger ses binaires dans cet environnement, la validation a donc été
faite autrement, sur le **moteur officiel Prisma** (parseur WASM `prisma-fmt`) :

- `validate` + `get_dmmf` → schéma syntaxiquement et sémantiquement valide (10 modèles)
- migrations appliquées sur une base SQLite peuplée → données historiques préservées,
  `PRAGMA foreign_key_check` vide
- comparaison **colonne par colonne** entre le schéma Prisma et le SQL des migrations → alignement parfait
- tests fonctionnels des deux formats d'épreuve et des deux modes de seuil

⚠️ **À faire de votre côté, une seule fois** (le CLI Prisma a besoin d'Internet) :
`cd server && npx prisma migrate deploy` — puis `npx prisma generate`.
