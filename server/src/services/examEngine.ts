/**
 * Moteur d'examen.
 *
 * Trois responsabilités :
 *
 *  1. **Tirage** — sélectionner les questions d'une session en respectant les
 *     quotas par chapitre puis les quotas par matière, avec un mélange
 *     reproductible (PRNG déterministe semé par la session).
 *  2. **Passation** — ouvrir, verrouiller, abandonner ; le chronomètre est
 *     contrôlé côté serveur, jamais côté client.
 *  3. **Correction** — calcul des résultats globaux et par matière, selon le
 *     mode de seuil retenu (`PER_SUBJECT` ou `GLOBAL`).
 *
 * Toutes les fonctions sont pures vis-à-vis de la base : elles reçoivent un
 * client Prisma, ce qui les rend testables.
 */

import type { PrismaClient } from "@prisma/client";

/* ────────────────────────────────────────────────────────────────
   Aléatoire déterministe
   ──────────────────────────────────────────────────────────────── */

/** PRNG mulberry32 : rapide, reproductible à partir d'une graine 32 bits. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Graine dérivée d'une chaîne (id de session, id de question…). */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mélange de Fisher-Yates avec un générateur fourni. */
export function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ────────────────────────────────────────────────────────────────
   Tirage des questions
   ──────────────────────────────────────────────────────────────── */

export interface DrawInput {
  subjectId: number;
  /** Nombre de questions souhaité pour cette matière */
  questionCount: number;
  /** Si true, on ignore les quotas par chapitre et on tire au hasard */
  ignoreTopicQuotas?: boolean;
}

export interface DrawnQuestion {
  questionId: string;
  subjectId: number;
  topicId: number | null;
}

export interface DrawWarning {
  subjectId: number;
  requested: number;
  obtained: number;
  reason: string;
}

/**
 * Tire les questions d'une matière en respectant ses quotas par chapitre.
 *
 * Si un chapitre n'a pas assez de questions, on complète avec les autres
 * chapitres de la même matière ; si la matière reste incomplète, un
 * avertissement est remonté (l'épreuve est alors plus courte que prévu).
 */
export async function drawSubjectQuestions(
  prisma: PrismaClient,
  input: DrawInput,
  random: () => number
): Promise<{ questions: DrawnQuestion[]; warning: DrawWarning | null }> {
  const { subjectId, questionCount } = input;

  const quotas = input.ignoreTopicQuotas
    ? []
    : await prisma.subjectTopicQuota.findMany({
        where: { subjectId },
        orderBy: { id: "asc" },
      });

  const picked: DrawnQuestion[] = [];
  const used = new Set<string>();
  const remaining = new Map<number | null, string[]>();

  /** Questions disponibles par chapitre (chargées une fois) */
  async function pool(topicId: number | null): Promise<string[]> {
    if (remaining.has(topicId)) return remaining.get(topicId)!;
    const rows = await prisma.question.findMany({
      where: { subjectId, isActive: true, ...(topicId ? { topicId } : {}) },
      select: { id: true, topicId: true },
    });
    const ids = shuffle(
      rows.map((r) => r.id),
      random
    );
    remaining.set(topicId, ids);
    return ids;
  }

  function take(topicId: number | null, count: number): void {
    const ids = remaining.get(topicId) ?? [];
    for (const id of ids) {
      if (picked.length >= questionCount) return;
      if (count <= 0) return;
      if (used.has(id)) continue;
      used.add(id);
      picked.push({ questionId: id, subjectId, topicId });
      count--;
    }
  }

  // 1) Quotas par chapitre
  for (const quota of quotas) {
    await pool(quota.topicId);
    take(quota.topicId, quota.questionCount);
  }

  // 2) Complément au hasard dans les chapitres non encore épuisés
  if (picked.length < questionCount) {
    const topicIds = quotas.length
      ? quotas.map((q) => q.topicId)
      : (await prisma.topic.findMany({ where: { subjectId }, select: { id: true } })).map(
          (t) => t.id
        );

    for (const topicId of shuffle(topicIds, random)) {
      await pool(topicId);
      take(topicId, questionCount - picked.length);
      if (picked.length >= questionCount) break;
    }
  }

  // 3) Questions sans chapitre (topicId null) en dernier recours
  if (picked.length < questionCount) {
    await pool(null);
    take(null, questionCount - picked.length);
  }

  const warning: DrawWarning | null =
    picked.length < questionCount
      ? {
          subjectId,
          requested: questionCount,
          obtained: picked.length,
          reason: "banque de questions insuffisante pour cette matière",
        }
      : null;

  return { questions: picked, warning };
}

/* ────────────────────────────────────────────────────────────────
   Ordre d'affichage des options
   ──────────────────────────────────────────────────────────────── */

const LETTERS = ["A", "B", "C", "D"] as const;
export type Letter = (typeof LETTERS)[number];

/**
 * Mélange des propositions d'une question : renvoie `"CADB"`, c'est-à-dire
 * l'ordre d'affichage des propositions d'origine.
 *
 * Exemple : `optionOrder = "CA"` (question à 2 propositions) signifie que la
 * position A affichée contient la proposition C d'origine, la position B la
 * proposition A. Une question peut en effet compter 2, 3 ou 4 propositions
 * (vrai/faux compris).
 */
export function buildOptionOrder(
  sessionId: string,
  questionId: string,
  optionCount: number
): string {
  const count = Math.min(Math.max(optionCount, 2), LETTERS.length);
  const random = mulberry32(seedFrom(`${sessionId}:${questionId}:options`));
  return shuffle([...LETTERS.slice(0, count)], random).join("");
}

/** Nombre de propositions décrites par un ordre d'affichage. */
export function optionCountOf(order: string): number {
  return order.length;
}

/** Lettres d'affichage possibles pour un ordre donné (A, B, …). */
export function displayLetters(order: string): Letter[] {
  return LETTERS.slice(0, order.length) as Letter[];
}

/** Convertit la lettre affichée au candidat en lettre d'origine. */
export function displayToOriginal(order: string, displayLetter: string): Letter | null {
  const index = LETTERS.indexOf(displayLetter.toUpperCase() as Letter);
  if (index < 0 || index >= order.length) return null;
  const original = order[index];
  const inRange = LETTERS.indexOf(original as Letter);
  return (inRange >= 0 && inRange < order.length ? original : null) as Letter | null;
}

/** Convertit une lettre d'origine en lettre affichée (pour la correction). */
export function originalToDisplay(order: string, originalLetter: string): Letter | null {
  const index = order.indexOf(originalLetter.toUpperCase());
  if (index < 0 || index >= order.length) return null;
  return LETTERS[index];
}

/**
 * Extrait les propositions d'une question stockée en JSON.
 * Tolère une valeur vide ou corrompue (renvoie une liste vide).
 */
export function parseOptions(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter((v) => v.length > 0);
  } catch {
    return [];
  }
}

/* ────────────────────────────────────────────────────────────────
   Correction
   ──────────────────────────────────────────────────────────────── */

export interface SubjectScore {
  subjectId: number;
  questionCount: number;
  correctCount: number;
  percentage: number;
  passThreshold: number;
  passed: boolean;
}

export interface SessionScore {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  perSubject: SubjectScore[];
  failedSubjects: number[];
}

export interface CorrectionInput {
  questions: {
    subjectId: number;
    isCorrect: boolean | null;
    answered: boolean;
  }[];
  /** Seuil global de la session, en % */
  passThreshold: number;
  /** Seuils spécifiques par matière (prioritaires) */
  thresholds?: Record<number, number>;
  mode: "GLOBAL" | "PER_SUBJECT";
}

/**
 * Calcule le résultat d'une session.
 *
 *  • `PER_SUBJECT` : chaque matière doit atteindre son seuil (norme CPL).
 *  • `GLOBAL`      : la moyenne pondérée doit atteindre le seuil global.
 *
 * Une question non répondue compte comme fausse.
 */
export function computeScore(input: CorrectionInput): SessionScore {
  const bySubject = new Map<number, { total: number; correct: number }>();

  for (const q of input.questions) {
    const entry = bySubject.get(q.subjectId) ?? { total: 0, correct: 0 };
    entry.total += 1;
    if (q.answered && q.isCorrect === true) entry.correct += 1;
    bySubject.set(q.subjectId, entry);
  }

  const perSubject: SubjectScore[] = [...bySubject.entries()]
    .map(([subjectId, { total, correct }]) => {
      const percentage = total === 0 ? 0 : Math.round((correct / total) * 10000) / 100;
      const passThreshold = input.thresholds?.[subjectId] ?? input.passThreshold;
      return {
        subjectId,
        questionCount: total,
        correctCount: correct,
        percentage,
        passThreshold,
        passed: percentage >= passThreshold,
      };
    })
    .sort((a, b) => a.subjectId - b.subjectId);

  const total = perSubject.reduce((sum, s) => sum + s.questionCount, 0);
  const score = perSubject.reduce((sum, s) => sum + s.correctCount, 0);
  const percentage = total === 0 ? 0 : Math.round((score / total) * 10000) / 100;

  const failedSubjects = perSubject.filter((s) => !s.passed).map((s) => s.subjectId);

  const passed =
    input.mode === "GLOBAL"
      ? percentage >= input.passThreshold
      : perSubject.length > 0 && failedSubjects.length === 0;

  return { score, total, percentage, passed, perSubject, failedSubjects };
}

/* ────────────────────────────────────────────────────────────────
   Chronomètre
   ──────────────────────────────────────────────────────────────── */

/** Une session est-elle encore ouverte ? (contrôle serveur) */
export function isSessionActive(session: {
  status: string;
  endsAt: Date;
}): boolean {
  return session.status === "IN_PROGRESS" && session.endsAt.getTime() > Date.now();
}

/** Temps restant en secondes (jamais négatif). */
export function secondsRemaining(endsAt: Date): number {
  return Math.max(0, Math.floor((endsAt.getTime() - Date.now()) / 1000));
}
