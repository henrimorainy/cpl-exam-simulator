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
 *   node scripts/reparer-migration.mjs
 *   node scripts/reparer-migration.mjs --dry-run
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";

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

const db = createClient({ url: `file:${DB}` });

async function columnNames(table) {
  const res = await db.execute(`PRAGMA table_info("${table}")`);
  return res.rows.map((r) => String(r.name));
}

async function main() {
  const questionColumns = await columnNames("Question");
  const hasJsonOptions = questionColumns.includes("options");
  const hasLegacyColumns = questionColumns.includes("optionA");

  // ── Cas 1 : base déjà migrée ──
  if (hasJsonOptions && !hasLegacyColumns) {
    await ensureTracked();
    console.log("✓ La base est déjà migrée : rien à faire.");
    return;
  }

  // ── Cas 2 : base à l'ancien schéma, migration bloquée ──
  if (!hasLegacyColumns) {
    console.error(
      "❌ La table Question n'a ni les colonnes `optionA..optionD` ni la colonne `options`.\n" +
        "   La base ne correspond à aucun état connu : restaurez une sauvegarde."
    );
    process.exit(1);
  }

  console.log("État détecté : ancien schéma (optionA..optionD), migration à reprendre.");

  const sq = await db.execute(`SELECT COUNT(*) AS n FROM "SessionQuestion"`).catch(() => ({ rows: [{ n: 0 }] }));
  const sessions = await db.execute(`SELECT COUNT(*) AS n FROM "ExamSession"`).catch(() => ({ rows: [{ n: 0 }] }));
  console.log(`  ${sessions.rows[0].n} session(s), ${sq.rows[0].n} question(s) de session à préserver.`);

  if (DRY_RUN) {
    console.log("\n--dry-run : aucune écriture. Relancez sans l'option pour réparer.");
    return;
  }

  // ── Sauvegarde ──
  fs.copyFileSync(DB, BACKUP);
  console.log(`  sauvegarde : ${path.relative(ROOT, BACKUP)}`);

  // ── Application de la migration corrigée ──
  const stmts = statements(fs.readFileSync(SQL_FILE, "utf8"));
  console.log(`  application de ${stmts.length} instruction(s)…`);

  // libSQL exécute un lot dans une transaction implicite : soit tout passe,
  // soit rien n'est écrit.
  await db.execute("PRAGMA foreign_keys = ON");
  try {
    await db.batch(stmts);
  } catch (error) {
    console.error(`\n❌ Échec : ${error.message}`);
    console.error(`   La base n'a pas été modifiée ; sauvegarde dans ${path.relative(ROOT, BACKUP)}.`);
    process.exit(1);
  }

  // ── Enregistrement de la migration ──
  await ensureTracked();
  try {
    await db.execute({
      sql: `UPDATE "_prisma_migrations"
            SET finished_at = CURRENT_TIMESTAMP, applied_steps_count = ?, rolled_back_at = NULL
            WHERE migration_name = ?`,
      args: [stmts.length, MIGRATION],
    });
  } catch (error) {
    console.error(`❌ Migration appliquée mais non enregistrée : ${error.message}`);
    console.error("   Relancez ce script : il reprendra l'enregistrement.");
    process.exit(1);
  }

  // ── Vérification ──
  const afterColumns = await columnNames("Question");
  const orphans = await db.execute(
    `SELECT COUNT(*) AS n FROM "SessionQuestion" sq
     LEFT JOIN "Question" q ON q.id = sq.questionId WHERE q.id IS NULL`
  );
  const templates = await db.execute(`SELECT COUNT(*) AS n FROM "Question"`);

  console.log("\n✓ Migration réparée.");
  console.log(`  colonnes Question : ${afterColumns.join(", ")}`);
  console.log(`  ${templates.rows[0].n} question(s) conservée(s)`);
  console.log(`  questions de session orphelines : ${orphans.rows[0].n}`);

  if (afterColumns.includes("optionA")) {
    console.error("❌ La colonne optionA subsiste : la reconstruction a échoué.");
    process.exit(1);
  }
  if (orphans.rows[0].n > 0) {
    console.error("❌ Des questions de session ne pointent plus sur aucune question.");
    console.error(`   Restaurez la sauvegarde : ${path.relative(ROOT, BACKUP)}`);
    process.exit(1);
  }

  console.log("\nÉtape suivante : npm run db:seed");
}

/** Crée la table de suivi Prisma si elle n'existe pas encore. */
async function ensureTracked() {
  await db.execute(`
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
  const existing = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM "_prisma_migrations" WHERE migration_name = ?`,
    args: [MIGRATION],
  });
  if (existing.rows[0].n === 0) {
    await db.execute({
      sql: `INSERT INTO "_prisma_migrations" (id, checksum, migration_name, applied_steps_count)
            VALUES (?, ?, ?, 0)`,
      args: [MIGRATION, MIGRATION, MIGRATION],
    });
  }
}

main()
  .catch((error) => {
    console.error("\n❌", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.close());
