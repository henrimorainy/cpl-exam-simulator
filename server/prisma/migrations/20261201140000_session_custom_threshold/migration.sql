-- Une session peut être lancée en mode dérogatoire (entraînement) :
--  • customThreshold = true  → le seuil de la session s'applique à toutes
--    les matières, au lieu des seuils officiels.
--  • ignoreTopicQuotas = true → tirage aléatoire, sans respect des quotas
--    par chapitre.

ALTER TABLE "ExamSession" ADD COLUMN "customThreshold" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ExamSession" ADD COLUMN "ignoreTopicQuotas" BOOLEAN NOT NULL DEFAULT false;
