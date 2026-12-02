/**
 * Récupération après l'échec de la migration `20261201160000`.
 *
 * L'erreur P3018 / FOREIGN KEY constraint failed est survenue parce que la
 * migration reconstruisait `Question` alors que `SessionQuestion` la
 * référençait : SQLite refuse le COMMIT, même lorsque la table est recréée à
 * l'identique.
 *
 * La migration a été corrigée (sauvegarde des lignes enfants, reconstruction,
 * restauration). Ce script la réapplique sur une base restée bloquée :
 *
 *   1. vérifie que la base est bien dans l'état d'échec attendu ;
 *   2. sauvegarde `dev.db` en `dev.db.avant-reparation` ;
 *   3. applique la migration corrigée ;
 *   4. enregistre la migration comme appliquée.
 *
 * Il est rejouable : sur une base déjà migrée, il ne fait rien.
 *
 * Aucune dépendance à installer : utilise le module `node:sqlite` livré avec
 * Node.js 22 et suivants.
 *
 *   node scripts/reparer-migration.mjs
 *   node scripts/reparer-migration.mjs --dry-run
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DB = path.join(ROOT, "prisma/dev.db");
const BACKUP = path.join(ROOT, "prisma/dev.db.avant-reparation");
const MIGRATION = "20261201160000_question_options_json";
const SQL_FILE = path.join(ROOT, "prisma/migrations", MIGRATION, "migration.sql");
const DRY_RUN = process.argv.includes("--dry-run");

if (!fs.existsSync(SQL_FILE)) {
  console.error(`❌ Migration introuvable : ${SQL_FILE}`);
  process.exit(1);
}
if (!fs.existsSync(DB)) {
  console.log("ℹ️  Aucune base dev.db : lancez `npx prisma migrate deploy` directement.");
  process.exit(0);
}

/** Découpe le SQL en instructions, en retirant les commentaires. */
function statements(sql) {
  const body = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  return body
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Ouvre la base avec `node:sqlite` (intégré à Node 22+). */
async function openDatabase() {
  try {
    const { DatabaseSync } = await import("node:sqlite");
    return new DatabaseSync(DB);
  } catch (error) {
    console.error("❌ Le module `node:sqlite` est indisponible.");
    console.error(`   Node ${process.version} détecté. Il faut Node.js 22 ou plus récent.`);
    console.error("   Mettez Node à jour, puis relancez ce script.");
    throw error;
  }
}

const db = await openDatabase();

function columns(table) {
  return db.prepare(`PRAGMA table_info("${table}")`).all().map((r) => String(r.name));
}

function scalar(sql, ...args) {
  try {
    const row = db.prepare(sql).get(...args);
    return row ? Object.values(row)[0] : 0;
  } catch {
    return 0;
  }
}

function trackMigration(stepCount) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      id TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      finished_at DATETIME,
      migration_name TEXT NOT NULL,
      logs TEXT,
      rolled_back_at DATETIME,
      started_at DATETIME NOT NULL DEFAULT current_timestamp,
      applied_steps_count INTEGER NOT NULL DEFAULT 0
    )
  `);
  const exists = scalar(
    `SELECT COUNT(*) FROM "_prisma_migrations" WHERE migration_name = ?`,
    MIGRATION
  );
  if (exists === 0) {
    db.prepare(
      `INSERT INTO "_prisma_migrations" (id, checksum, migration_name, applied_steps_count)
       VALUES (?, ?, ?, 0)`
    ).run(MIGRATION, MIGRATION, MIGRATION);
  }
  db.prepare(
    `UPDATE "_prisma_migrations"
     SET finished_at = CURRENT_TIMESTAMP, applied_steps_count = ?, rolled_back_at = NULL
     WHERE migration_name = ?`
  ).run(stepCount, MIGRATION);
}

/** Supprime les tables de travail laissées par une tentative interrompue. */
function removeLeftovers() {
  const leftovers = db
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND (name = 'Question_new' OR name LIKE '__backup_%')`
    )
    .all()
    .map((r) => String(r.name));
  for (const name of leftovers) {
    db.exec(`DROP TABLE "${name}"`);
    console.log(`  résidu d'une tentative précédente supprimé : ${name}`);
  }
}

function main() {
  removeLeftovers();

  const questionColumns = columns("Question");
  const hasJsonOptions = questionColumns.includes("options");
  const hasLegacyColumns = questionColumns.includes("optionA");
  const hasReviewed = questionColumns.includes("reviewed");
  const hasRevisionNote = questionColumns.includes("revisionNote");

  // ── Cas 1 : base déjà migrée ──
  if (hasJsonOptions && !hasLegacyColumns) {
    trackMigration(0);
    console.log("✓ La base est déjà migrée : rien à faire.");
    return 0;
  }

  // ── Cas 2 : base à l'ancien schéma, migration bloquée ──
  if (!hasLegacyColumns) {
    console.error(
      "❌ La table Question n'a ni les colonnes `optionA..optionD` ni la colonne `options`.\n" +
        "   La base ne correspond à aucun état connu : restaurez une sauvegarde."
    );
    return 1;
  }

  if (hasJsonOptions) {
    console.log(
      "État détecté : migration interrompue en cours de route " +
        "(colonnes `options`/`reviewed`/`revisionNote` déjà ajoutées, reconstruction non faite)."
    );
  } else {
    console.log("État détecté : ancien schéma (optionA..optionD), migration à reprendre.");
  }

  const sessions = scalar(`SELECT COUNT(*) FROM "ExamSession"`);
  const sessionQuestions = scalar(`SELECT COUNT(*) FROM "SessionQuestion"`);
  console.log(`  ${sessions} session(s), ${sessionQuestions} question(s) de session à préserver.`);

  if (DRY_RUN) {
    console.log("\n--dry-run : aucune écriture. Relancez sans l'option pour réparer.");
    return 0;
  }

  // ── Sauvegarde ──
  fs.copyFileSync(DB, BACKUP);
  console.log(`  sauvegarde : ${path.relative(ROOT, BACKUP)}`);

  // ── Application de la migration corrigée ──
  // Sur une base interrompue, les ALTER peuvent déjà avoir été exécutés :
  // Prisma ne rejoue pas toute la migration, mais ceux déjà passés
  // échoueraient avec « duplicate column name ».
  const alreadyAdded = new Set(
    ["options", "reviewed", "revisionNote"].filter((c) => questionColumns.includes(c))
  );
  const stmts = statements(fs.readFileSync(SQL_FILE, "utf8")).filter((stmt) => {
    if (!stmt.startsWith("ALTER TABLE")) return true;
    const added = stmt.match(/ADD COLUMN "(\w+)"/i);
    if (added && alreadyAdded.has(added[1])) {
      console.log(`  colonne ${added[1]} déjà présente : instruction ignorée`);
      return false;
    }
    return true;
  });
  console.log(`  application de ${stmts.length} instruction(s)…`);

  db.exec("PRAGMA foreign_keys = ON");
  db.exec("BEGIN");
  try {
    for (const stmt of stmts) db.exec(stmt);
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    console.error(`\n❌ Échec : ${error.message}`);
    console.error(`   La base n'a pas été modifiée ; sauvegarde dans ${path.relative(ROOT, BACKUP)}.`);
    return 1;
  }

  // ── Enregistrement ──
  try {
    trackMigration(stmts.length);
  } catch (error) {
    console.error(`❌ Migration appliquée mais non enregistrée : ${error.message}`);
    console.error("   Relancez ce script : il reprendra l'enregistrement.");
    return 1;
  }

  // ── Vérification ──
  const after = columns("Question");
  const orphans = scalar(
    `SELECT COUNT(*) FROM "SessionQuestion" sq
     LEFT JOIN "Question" q ON q.id = sq.questionId WHERE q.id IS NULL`
  );
  const questions = scalar(`SELECT COUNT(*) FROM "Question"`);

  console.log("\n✓ Migration réparée.");
  console.log(`  colonnes Question : ${after.join(", ")}`);
  console.log(`  ${questions} question(s) conservée(s)`);
  console.log(`  questions de session orphelines : ${orphans}`);

  if (after.includes("optionA")) {
    console.error("❌ La colonne optionA subsiste : la reconstruction a échoué.");
    return 1;
  }
  if (orphans > 0) {
    console.error("❌ Des questions de session ne pointent plus sur aucune question.");
    console.error(`   Restaurez la sauvegarde : ${path.relative(ROOT, BACKUP)}`);
    return 1;
  }

  console.log("\nÉtape suivante : npm run db:seed");
  return 0;
}

let code = 1;
try {
  code = main();
} catch (error) {
  console.error("\n❌", error instanceof Error ? error.message : error);
} finally {
  try {
    db.close();
  } catch {}
}
process.exit(code);
