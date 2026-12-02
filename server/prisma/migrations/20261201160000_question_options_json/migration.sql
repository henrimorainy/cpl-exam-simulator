-- Les propositions passent de 4 colonnes fixes (`optionA..optionD`) à une liste
-- JSON, pour admettre les questions à 2 propositions (vrai/faux) comme les QCM
-- à 3 ou 4 propositions.
--
-- Les questions complétées automatiquement (distracteurs ajoutés) sont tracées
-- par `reviewed = false` et `revisionNote`.

-- 1. Nouvelles colonnes
ALTER TABLE "Question" ADD COLUMN "options" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Question" ADD COLUMN "reviewed" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Question" ADD COLUMN "revisionNote" TEXT;

-- 2. Reprise des données existantes : on supprime les propositions vides ou
--    de remplissage (« — »), produites par l'ancien seed pour les QCM à 2 ou 3
--    choix. Le résultat redevient une vraie question à 2 ou 3 propositions.
UPDATE "Question"
SET "options" = (
  SELECT json_group_array(value)
  FROM (
    SELECT value
    FROM json_each(
      json_array("optionA", "optionB", "optionC", "optionD")
    )
    WHERE trim(value) <> '' AND trim(value) <> '—'
  )
);

-- 3. Suppression des anciennes colonnes (SQLite : reconstruction de la table)
CREATE TABLE "Question_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subjectId" INTEGER NOT NULL,
    "topicId" INTEGER,
    "statement" TEXT NOT NULL,
    "options" TEXT NOT NULL DEFAULT '[]',
    "correctOption" TEXT NOT NULL,
    "explanation" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "reviewed" BOOLEAN NOT NULL DEFAULT true,
    "revisionNote" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Question_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Question_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "Question_new" (
    "id", "subjectId", "topicId", "statement", "options", "correctOption",
    "explanation", "difficulty", "reviewed", "revisionNote", "isActive",
    "createdAt", "updatedAt"
)
SELECT
    "id", "subjectId", "topicId", "statement", "options", "correctOption",
    "explanation", "difficulty", "reviewed", "revisionNote", "isActive",
    "createdAt", "updatedAt"
FROM "Question";

DROP TABLE "Question";
ALTER TABLE "Question_new" RENAME TO "Question";

CREATE INDEX "Question_subjectId_isActive_idx" ON "Question"("subjectId", "isActive");
CREATE INDEX "Question_topicId_isActive_idx" ON "Question"("topicId", "isActive");
