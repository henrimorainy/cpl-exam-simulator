/**
 * Seed de la base : matières, chapitres, quotas, questions et épreuves.
 *
 *   npm run db:seed                 → import complet (idempotent)
 *   npm run db:seed -- --dry-run    → analyse seulement, aucune écriture
 *   npm run db:seed -- --reset      → vide la banque de questions avant import
 *
 * Le script est idempotent : relancé, il met à jour l'existant au lieu de
 * créer des doublons. Les questions sont identifiées par `<CODE>-<numéro>`
 * (ex. `NAV-001`), conformément au schéma Prisma.
 *
 * Les questions défectueuses (sans options, réponse indéterminable) sont
 * écartées et listées à la fin du rapport.
 */

import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

// Charge server/.env quel que soit le répertoire d'exécution
import { config as loadEnv } from "dotenv";
loadEnv({ path: path.resolve(__dirname, "../../.env"), quiet: true });
loadEnv({ quiet: true });
import { parseQuestionsFile, type ParsedQuestion } from "./parser";
import { SUBJECTS } from "./subjects";

const DATA_DIR = path.resolve(__dirname, "../../data/questions-txt");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const RESET = args.includes("--reset");

/* ────────────────────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────────────────────── */

/** Code de chapitre à partir de son intitulé : "01. ORGANISATION..." → "ORGANISATION" */
function topicCode(name: string, index: number): string {
  const cleaned = name
    .replace(/^\d+\.\s*/, "") // "01. "
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const short = cleaned.split("-").slice(0, 3).join("-").slice(0, 28) || `CHAP-${index}`;
  return `${index}-${short}`.slice(0, 40);
}

/** Identifiant de question : `<CODE>-<numéro sur 3 chiffres>` */
function questionId(subjectCode: string, number: number): string {
  return `${subjectCode}-${String(number).padStart(3, "0")}`;
}

/** Complète les options manquantes par des booléens, pour les QCM à 2 ou 3 choix. */
function normalizedOptions(q: ParsedQuestion): { A: string; B: string; C: string; D: string } {
  const bools = ["Vrai", "Faux", "—", "—"];
  let b = 0;
  const fill = (value: string) => (value.trim() ? value.trim() : bools[b++] ?? "—");
  return {
    A: fill(q.options.A),
    B: fill(q.options.B),
    C: fill(q.options.C),
    D: fill(q.options.D),
  };
}

/* ────────────────────────────────────────────────────────────────
   Import
   ──────────────────────────────────────────────────────────────── */

interface SubjectReport {
  code: string;
  name: string;
  topics: number;
  imported: number;
  skipped: number;
  flagged: number;
  missingFile?: boolean;
}

async function seedSubject(
  prisma: PrismaClient,
  seed: (typeof SUBJECTS)[number]
): Promise<SubjectReport> {
  const filePath = path.join(DATA_DIR, seed.file);
  const report: SubjectReport = {
    code: seed.code,
    name: seed.name,
    topics: 0,
    imported: 0,
    skipped: 0,
    flagged: 0,
  };

  if (!fs.existsSync(filePath)) {
    report.missingFile = true;
    console.warn(`   ⚠ fichier introuvable : ${seed.file}`);
    return report;
  }

  const parsed = parseQuestionsFile(fs.readFileSync(filePath, "utf8"));
  report.skipped = parsed.skipped.length;
  report.flagged = parsed.questions.filter((q) => q.flagged).length;

  if (DRY_RUN) {
    report.topics = parsed.sections.length;
    report.imported = parsed.questions.length;
    return report;
  }

  // ── Matière ──
  const subject = await prisma.subject.upsert({
    where: { code: seed.code },
    update: {
      name: seed.name,
      questionCount: seed.questionCount,
      durationMinutes: seed.durationMinutes,
      passThreshold: seed.passThreshold,
      displayOrder: seed.displayOrder,
      isActive: true,
    },
    create: {
      code: seed.code,
      name: seed.name,
      questionCount: seed.questionCount,
      durationMinutes: seed.durationMinutes,
      passThreshold: seed.passThreshold,
      displayOrder: seed.displayOrder,
    },
  });

  // ── Chapitres ──
  const sections = parsed.sections.length ? parsed.sections : ["GÉNÉRALITÉS"];
  const topicIdBySection = new Map<string, number>();

  for (const [index, section] of sections.entries()) {
    const code = topicCode(section, index + 1);
    const topic = await prisma.topic.upsert({
      where: { subjectId_code: { subjectId: subject.id, code } },
      update: { name: section.slice(0, 190) },
      create: { subjectId: subject.id, code, name: section.slice(0, 190) },
    });
    topicIdBySection.set(section, topic.id);
  }
  report.topics = sections.length;

  // ── Questions ──
  const data = parsed.questions.map((q) => {
    const options = normalizedOptions(q);
    return {
      id: questionId(seed.code, q.number),
      subjectId: subject.id,
      topicId: topicIdBySection.get(q.section) ?? null,
      statement: q.statement,
      optionA: options.A,
      optionB: options.B,
      optionC: options.C,
      optionD: options.D,
      correctOption: q.correctOption!,
      explanation: q.explanation,
      difficulty: "MEDIUM",
      isActive: true,
    };
  });

  if (RESET) {
    await prisma.sessionQuestion.deleteMany({
      where: { question: { subjectId: subject.id } },
    });
    await prisma.question.deleteMany({ where: { subjectId: subject.id } });
  }

  // Création par lots (createMany ignore les contraintes relationnelles en
  // SQLite mais reste de loin la voie la plus rapide).
  const BATCH = 500;
  const before = await prisma.question.count({ where: { subjectId: subject.id } });

  for (let i = 0; i < data.length; i += BATCH) {
    const chunk = data.slice(i, i + BATCH);
    const ids = chunk.map((q) => q.id);
    const existing = new Set(
      (
        await prisma.question.findMany({
          where: { id: { in: ids } },
          select: { id: true },
        })
      ).map((q) => q.id)
    );
    const toCreate = chunk.filter((q) => !existing.has(q.id));
    const toUpdate = chunk.filter((q) => existing.has(q.id));

    if (toCreate.length) {
      await prisma.question.createMany({ data: toCreate });
    }
    for (const q of toUpdate) {
      const { id, ...rest } = q;
      await prisma.question.update({ where: { id }, data: rest });
    }
  }

  const after = await prisma.question.count({ where: { subjectId: subject.id } });
  report.imported = after;
  if (before && after !== before + data.length) {
    report.imported = after;
  }

  // ── Quotas par chapitre (répartition proportionnelle au contenu) ──
  await prisma.subjectTopicQuota.deleteMany({ where: { subjectId: subject.id } });
  const counts = await prisma.question.groupBy({
    by: ["topicId"],
    where: { subjectId: subject.id, isActive: true },
    _count: { _all: true },
  });

  const total = counts.reduce((sum, c) => sum + c._count._all, 0);
  if (total > 0) {
    // Répartition au plus fort reste
    const quotas = counts
      .filter((c) => c.topicId !== null)
      .map((c) => {
        const raw = (c._count._all / total) * seed.questionCount;
        return {
          topicId: c.topicId as number,
          n: Math.floor(raw),
          rest: raw - Math.floor(raw),
        };
      });
    const assigned = quotas.reduce((s, q) => s + q.n, 0);
    const missing = seed.questionCount - assigned;
    quotas.sort((a, b) => b.rest - a.rest);
    for (let i = 0; i < missing; i++) quotas[i % quotas.length].n += 1;

    await prisma.subjectTopicQuota.createMany({
      data: quotas
        .filter((q) => q.n > 0)
        .map((q) => ({ subjectId: subject.id, topicId: q.topicId, questionCount: q.n })),
    });
  }

  return report;
}

/* ────────────────────────────────────────────────────────────────
   Épreuves
   ──────────────────────────────────────────────────────────────── */

async function seedPapers(prisma: PrismaClient): Promise<void> {
  // 1) Une épreuve mono-matière par matière (« une matière = une épreuve »)
  for (const seed of SUBJECTS) {
    const subject = await prisma.subject.findUnique({ where: { code: seed.code } });
    if (!subject) continue;

    const code = `${seed.code}-SEUL`;
    const paper = await prisma.examPaper.upsert({
      where: { code },
      update: {
        name: `${seed.name} — épreuve individuelle`,
        description: seed.description,
        durationMinutes: seed.durationMinutes,
        displayOrder: seed.displayOrder,
        isActive: true,
      },
      create: {
        code,
        name: `${seed.name} — épreuve individuelle`,
        description: seed.description,
        durationMinutes: seed.durationMinutes,
        displayOrder: seed.displayOrder,
      },
    });

    await prisma.examPaperSubject.upsert({
      where: { paperId_subjectId: { paperId: paper.id, subjectId: subject.id } },
      update: { questionCount: seed.questionCount, displayOrder: 1 },
      create: {
        paperId: paper.id,
        subjectId: subject.id,
        questionCount: seed.questionCount,
        displayOrder: 1,
      },
    });
  }

  // 2) Une épreuve groupée de démonstration (format « épreuve commune »)
  const commune = ["DRA", "FA", "MTO", "RDO"];
  const subjects = await prisma.subject.findMany({ where: { code: { in: commune } } });
  if (subjects.length !== commune.length) return;

  const ordered = commune.map((c) => subjects.find((s) => s.code === c)!);
  const duration = ordered.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalQuestions = ordered.reduce((sum, s) => sum + s.questionCount, 0);

  const paper = await prisma.examPaper.upsert({
    where: { code: "COMMUNE" },
    update: {
      name: "Épreuve commune (démonstration)",
      description:
        "Épreuve groupée rassemblant quatre matières sous un seuil commun — illustre le format « épreuve commune ».",
      durationMinutes: duration,
      displayOrder: 100,
      isActive: true,
    },
    create: {
      code: "COMMUNE",
      name: "Épreuve commune (démonstration)",
      description:
        "Épreuve groupée rassemblant quatre matières sous un seuil commun — illustre le format « épreuve commune ».",
      durationMinutes: duration,
      displayOrder: 100,
    },
  });

  for (const [index, subject] of ordered.entries()) {
    await prisma.examPaperSubject.upsert({
      where: { paperId_subjectId: { paperId: paper.id, subjectId: subject.id } },
      update: { questionCount: subject.questionCount, displayOrder: index + 1 },
      create: {
        paperId: paper.id,
        subjectId: subject.id,
        questionCount: subject.questionCount,
        displayOrder: index + 1,
      },
    });
  }

  console.log(
    `   Épreuve groupée « COMMUNE » : ${ordered.map((s) => s.code).join(" + ")} — ${totalQuestions} questions, ${duration} min`
  );
}

/* ────────────────────────────────────────────────────────────────
   Main
   ──────────────────────────────────────────────────────────────── */

async function main(): Promise<void> {
  console.log(
    `\n${DRY_RUN ? "🔍 ANALYSE (aucune écriture)" : "🌱 IMPORT"} — ${SUBJECTS.length} matières\n${"─".repeat(74)}`
  );

  if (!fs.existsSync(DATA_DIR)) {
    throw new Error(
      `Dossier des questions introuvable : ${DATA_DIR}\n` +
        "Attendu : server/data/questions-txt/*.txt"
    );
  }

  const prisma = new PrismaClient();

  const reports: SubjectReport[] = [];
  for (const seed of SUBJECTS) {
    const report = await seedSubject(prisma, seed);
    reports.push(report);
    const status = report.missingFile ? "⚠" : "✓";
    console.log(
      ` ${status} ${seed.code.padEnd(4)} ${seed.name.slice(0, 42).padEnd(44)} ` +
        `${String(report.topics).padStart(2)} chap. ` +
        `${String(report.imported).padStart(5)} q` +
        (report.skipped ? `  (${report.skipped} écartée${report.skipped > 1 ? "s" : ""})` : "")
    );
  }

  if (!DRY_RUN) {
    console.log("─".repeat(74));
    await seedPapers(prisma);
  }

  const totalQuestions = reports.reduce((s, r) => s + r.imported, 0);
  const totalTopics = reports.reduce((s, r) => s + r.topics, 0);
  const totalSkipped = reports.reduce((s, r) => s + r.skipped, 0);
  const totalFlagged = reports.reduce((s, r) => s + r.flagged, 0);

  console.log("─".repeat(74));
  console.log(` TOTAL : ${totalQuestions} questions · ${totalTopics} chapitres · ${reports.length} matières`);
  if (totalSkipped) console.log(` ${totalSkipped} question(s) écartée(s) — sans options ou réponse indéterminable`);
  if (totalFlagged) console.log(` ${totalFlagged} question(s) conservée(s) mais signalée(s) comme douteuse(s)`);
  console.log(DRY_RUN ? "\n Analyse terminée — relancer sans --dry-run pour importer.\n" : "\n Import terminé.\n");
}

main()
  .catch((error) => {
    console.error("\n❌ Échec du seed :", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
