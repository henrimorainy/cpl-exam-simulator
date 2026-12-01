-- Migration : épreuves mono-matière ET groupées + seuil de réussite à 75 %
--
-- 1. Nouvelles tables ExamPaper / ExamPaperSubject (épreuves à 1..N matières).
-- 2. ExamSession : paperId, thresholdMode ; perte de subjectId ; passThreshold à 75.
-- 3. SessionSubjectResult : résultat par matière (indispensable aux épreuves groupées).
-- 4. Seuil par défaut des matières : 70 -> 75.

PRAGMA foreign_keys=OFF;
-- Empêche SQLite de réécrire les clés étrangères des tables enfants
-- lorsqu'on renomme/remplace une table (comportement de Prisma migrate).
PRAGMA legacy_alter_table=ON;

-- ═════════════════════════════════════════════════════════════════════
-- 1. Nouvelles tables : épreuves et composition des épreuves
-- ═════════════════════════════════════════════════════════════════════

CREATE TABLE "ExamPaper" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "durationMinutes" INTEGER NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "ExamPaper_code_key" ON "ExamPaper"("code");
CREATE INDEX "ExamPaper_isActive_displayOrder_idx" ON "ExamPaper"("isActive", "displayOrder");

CREATE TABLE "ExamPaperSubject" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "paperId" INTEGER NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "passThreshold" INTEGER,
    CONSTRAINT "ExamPaperSubject_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ExamPaper" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamPaperSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ExamPaperSubject_paperId_subjectId_key" ON "ExamPaperSubject"("paperId", "subjectId");
CREATE INDEX "ExamPaperSubject_paperId_displayOrder_idx" ON "ExamPaperSubject"("paperId", "displayOrder");

-- ═════════════════════════════════════════════════════════════════════
-- 2. ExamSession : recréation
--    SQLite ne sait pas retirer une colonne portant une contrainte :
--    on reconstruit la table et on rattache les sessions existantes à
--    une épreuve mono-matière générée automatiquement.
-- ═════════════════════════════════════════════════════════════════════

ALTER TABLE "ExamSession" RENAME TO "old_ExamSession";

-- SQLite conserve les noms d'index après un renommage de table :
-- on supprime les anciens avant de créer les nouveaux.
DROP INDEX IF EXISTS "ExamSession_userId_status_idx";
DROP INDEX IF EXISTS "ExamSession_userId_subjectId_idx";

CREATE TABLE "ExamSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "paperId" INTEGER,
    "thresholdMode" TEXT NOT NULL DEFAULT 'PER_SUBJECT',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" DATETIME NOT NULL,
    "finishedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "finishReason" TEXT,
    "totalQuestions" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "passThreshold" INTEGER NOT NULL DEFAULT 75,
    "score" INTEGER,
    "percentage" REAL,
    "passed" BOOLEAN,
    CONSTRAINT "ExamSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ExamSession_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "ExamPaper" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "ExamSession_userId_status_idx" ON "ExamSession"("userId", "status");
CREATE INDEX "ExamSession_userId_paperId_idx" ON "ExamSession"("userId", "paperId");

-- Une épreuve mono-matière par matière utilisée dans l'historique
INSERT INTO "ExamPaper" ("code","name","description","durationMinutes","displayOrder","isActive","updatedAt")
SELECT
  "s"."code" || '-SEUL',
  "s"."name" || ' (épreuve individuelle)',
  'Épreuve mono-matière générée automatiquement lors de la migration',
  "s"."durationMinutes",
  "s"."displayOrder",
  0,
  CURRENT_TIMESTAMP
FROM "Subject" "s"
WHERE EXISTS (SELECT 1 FROM "old_ExamSession" "es" WHERE "es"."subjectId" = "s"."id");

INSERT INTO "ExamPaperSubject" ("paperId","subjectId","questionCount","displayOrder","passThreshold")
SELECT "p"."id", "s"."id", "s"."questionCount", 1, NULL
FROM "Subject" "s"
JOIN "ExamPaper" "p" ON "p"."code" = "s"."code" || '-SEUL';

INSERT INTO "ExamSession" (
  "id","userId","paperId","startedAt","endsAt","finishedAt","status","finishReason",
  "totalQuestions","durationMinutes","passThreshold","score","percentage","passed"
)
SELECT
  "es"."id","es"."userId","p"."id","es"."startedAt","es"."endsAt","es"."finishedAt",
  "es"."status","es"."finishReason","es"."totalQuestions","es"."durationMinutes",
  "es"."passThreshold","es"."score","es"."percentage","es"."passed"
FROM "old_ExamSession" "es"
JOIN "Subject" "s" ON "s"."id" = "es"."subjectId"
JOIN "ExamPaper" "p" ON "p"."code" = "s"."code" || '-SEUL';

DROP TABLE "old_ExamSession";

-- ═════════════════════════════════════════════════════════════════════
-- 3. Résultats détaillés par matière
-- ═════════════════════════════════════════════════════════════════════

CREATE TABLE "SessionSubjectResult" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sessionId" TEXT NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "percentage" REAL NOT NULL,
    "passThreshold" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    CONSTRAINT "SessionSubjectResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ExamSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SessionSubjectResult_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "SessionSubjectResult_sessionId_subjectId_key" ON "SessionSubjectResult"("sessionId", "subjectId");
CREATE INDEX "SessionSubjectResult_subjectId_passed_idx" ON "SessionSubjectResult"("subjectId", "passed");

-- ═════════════════════════════════════════════════════════════════════
-- 4. Subject : seuil par défaut 70 -> 75 (reconstruction de la table)
-- ═════════════════════════════════════════════════════════════════════

CREATE TABLE "new_Subject" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "passThreshold" INTEGER NOT NULL DEFAULT 75,
    "displayOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true
);
INSERT INTO "new_Subject" ("id","code","name","questionCount","durationMinutes","passThreshold","displayOrder","isActive")
SELECT "id","code","name","questionCount","durationMinutes","passThreshold","displayOrder","isActive" FROM "Subject";

DROP TABLE "Subject";
ALTER TABLE "new_Subject" RENAME TO "Subject";
CREATE UNIQUE INDEX "Subject_code_key" ON "Subject"("code");
CREATE INDEX "Subject_isActive_displayOrder_idx" ON "Subject"("isActive", "displayOrder");

-- Seuil de sécurité : aucune matière existante ne doit rester sous 75 %,
-- sauf volonté explicite ultérieure de l'administrateur.
UPDATE "Subject" SET "passThreshold" = 75 WHERE "passThreshold" = 70;

-- Index manquant pour les questions évaluées par chapitre
CREATE INDEX "Question_topicId_isActive_idx" ON "Question"("topicId", "isActive");

PRAGMA legacy_alter_table=OFF;
PRAGMA foreign_keys=ON;
