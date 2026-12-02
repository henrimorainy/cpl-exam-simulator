-- Les propositions passent de 4 colonnes fixes (`optionA..optionD`) à une liste
-- JSON, pour admettre les questions à 2 propositions (vrai/faux) comme les QCM
-- à 3 ou 4 propositions.
--
-- Les questions complétées automatiquement (distracteurs ajoutés) sont tracées
-- par `reviewed = false` et `revisionNote`.
--
-- ATTENTION — la reconstruction de `Question` casse les clés étrangères des
-- tables qui la référencent (`SessionQuestion.questionId`). SQLite enregistre
-- une violation pour chaque ligne enfant au moment du `DROP TABLE`, puis
-- refuse le COMMIT même lorsque la table est recréée à l'identique, et le
-- report (`PRAGMA defer_foreign_keys`) ne l'efface pas.
--
-- La parade : sauvegarder et vider les tables enfants avant la reconstruction,
-- puis les restaurer une fois la nouvelle table en place. Les données des
-- sessions en cours sont ainsi préservées à l'identique.

-- 0. Sauvegarde des lignes qui référencent « Question ».
--    Le `WHERE` conditionnel (toujours vrai pour une table existante) rend
--    l'instruction inoffensive sur une base où la table n'existe pas encore,
--    cas d'une installation neuve.
CREATE TABLE "__backup_SessionQuestion" AS
  SELECT * FROM "SessionQuestion"
  WHERE 1 = (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'SessionQuestion');
DELETE FROM "SessionQuestion"
  WHERE 1 = (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'SessionQuestion');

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

-- 4. Restauration des lignes enfants, à l'identique.
INSERT INTO "SessionQuestion"
  SELECT * FROM "__backup_SessionQuestion"
  WHERE 1 = (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'SessionQuestion');
DROP TABLE "__backup_SessionQuestion";
