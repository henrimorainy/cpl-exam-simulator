/**
 * Complétion et réparation de la banque de questions.
 *
 * Le recueil d'origine ne contient pas toujours 4 propositions : certaines
 * questions n'en ont que 2 (vrai/faux) ou 3, et quelques-unes sont
 * inexploitables (figure ou annexe manquante, options erronées).
 *
 * Ce module fournit un **fichier de corrections** appliqué par le seed :
 *
 * ```json
 * {
 *   "NAV-001": {
 *     "type": "completion",
 *     "options": { "D": "…" },            // propositions ajoutées
 *     "note": "Pourquoi ce distracteur est faux."
 *   },
 *   "MTO-218": {
 *     "type": "repair",
 *     "statement": "…",                    // énoncé conservé
 *     "options": ["…", "…", "…", "…"],     // liste complète réécrite
 *     "correctOption": "B",
 *     "explanation": "…"
 *   }
 * }
 * ```
 *
 * Règles :
 *  • `completion` ne touche pas la bonne réponse ; les propositions déjà
 *    présentes demeurent, les nouvelles sont ajoutées aux positions libres ;
 *  • `repair` remplace intégralement énoncé, propositions, bonne réponse et
 *    explication (questions défectueuses) ;
 *  • une question complétée automatiquement est marquée `reviewed = false`,
 *    une question réparée reste `reviewed = true` mais porte une `revisionNote`.
 */

import fs from "node:fs";
import path from "node:path";

export const LETTERS = ["A", "B", "C", "D"] as const;
export type Letter = (typeof LETTERS)[number];

export interface CompletionEntry {
  /** `completion` = distracteurs ajoutés ; `repair` = question réécrite. */
  type: "completion" | "repair";
  /** Propositions ajoutées, indexées par lettre (completion). */
  options?: Partial<Record<Letter, string>>;
  /** Liste complète des propositions (repair). */
  statement?: string;
  /** Énoncé remplacé, si nécessaire (repair). */
  fullOptions?: string[];
  /** Bonne réponse (relecture, ou repair). */
  correctOption?: Letter;
  /** Explication du corrigé (repair, ou précision ajoutée). */
  explanation?: string;
  /** Justification de la correction — obligatoire. */
  note: string;
}

export type CompletionFile = Record<string, CompletionEntry>;

const FILE = path.resolve(__dirname, "../../data/completions/completions.json");

let cache: CompletionFile | null = null;

export function loadCompletions(): CompletionFile {
  if (cache) return cache;
  if (!fs.existsSync(FILE)) {
    cache = {};
    return cache;
  }
  cache = JSON.parse(fs.readFileSync(FILE, "utf8")) as CompletionFile;
  return cache;
}

/** Nombre de propositions réellement présentes dans le recueil. */
export function presentOptions(q: {
  options: { A: string; B: string; C: string; D: string };
}): { letter: Letter; text: string }[] {
  return LETTERS.map((letter) => ({ letter, text: q.options[letter].trim() })).filter(
    (o) => o.text.length > 0
  );
}

export interface AppliedQuestion {
  statement: string;
  options: string[];
  correctOption: Letter;
  explanation: string | null;
  /** false = propositions complétées automatiquement, à relire. */
  reviewed: boolean;
  /** Trace de la correction appliquée. */
  revisionNote: string | null;
}

export interface ApplyInput {
  id: string;
  statement: string;
  options: { A: string; B: string; C: string; D: string };
  /** `null` pour une question inexploitable du recueil. */
  correctOption: Letter | null;
  explanation: string | null;
  /** Question inexploitable : une réparation complète est obligatoire. */
  defective?: boolean;
}

/**
 * Applique la correction éventuelle d'une question et renvoie l'état final.
 *
 * Sans correction : les propositions telles quelles (2 à 4, les vides
 * disparaissent) ; la question reste `reviewed = true`.
 */
export function applyCompletion(q: ApplyInput, file: CompletionFile): AppliedQuestion {
  const entry = file[q.id];
  const existing = presentOptions(q);

  // ── Question réécrite ──
  if (entry?.type === "repair") {
    const options = (entry.fullOptions ?? existing.map((o) => o.text)).map((s) => s.trim());
    if (options.length < 2 || options.length > 4) {
      throw new Error(`${q.id} : une question réparée doit avoir 2 à 4 propositions.`);
    }
    const correctOption = entry.correctOption;
    if (!correctOption) {
      throw new Error(`${q.id} : une question réparée doit préciser sa bonne réponse.`);
    }
    const index = LETTERS.indexOf(correctOption);
    if (index < 0 || index >= options.length) {
      throw new Error(`${q.id} : la bonne réponse ${correctOption} n'existe pas parmi les propositions.`);
    }
    return {
      statement: entry.statement?.trim() || q.statement,
      options,
      correctOption,
      explanation: entry.explanation ?? q.explanation,
      reviewed: true,
      revisionNote: `repair — ${entry.note}`,
    };
  }

  // ── Propositions complétées ──
  if (entry?.type === "completion") {
    const merged: { letter: Letter; text: string }[] = [...existing];
    for (const letter of LETTERS) {
      const text = entry.options?.[letter]?.trim();
      if (!text) continue;
      if (merged.some((o) => o.letter === letter)) {
        throw new Error(`${q.id} : la proposition ${letter} existe déjà, impossible de la compléter.`);
      }
      merged.push({ letter, text });
    }
    merged.sort((a, b) => LETTERS.indexOf(a.letter) - LETTERS.indexOf(b.letter));

    const options = merged.map((o) => o.text);
    if (options.length < 3) {
      throw new Error(`${q.id} : complétion incomplète (${options.length} propositions).`);
    }
    // La bonne réponse doit rester à sa place logique.
    const correctOption = entry.correctOption ?? q.correctOption;
    if (!correctOption) {
      throw new Error(`${q.id} : complétion impossible sans bonne réponse.`);
    }
    if (!merged.some((o) => o.letter === correctOption)) {
      throw new Error(`${q.id} : la bonne réponse ${correctOption} a disparu.`);
    }
    return {
      statement: q.statement,
      options,
      correctOption,
      explanation: entry.explanation ?? q.explanation,
      reviewed: false,
      revisionNote: `completion — ${entry.note}`,
    };
  }

  if (q.defective) {
    throw new Error(
      `${q.id} : question inexploitable dans le recueil (figure ou annexe manquante), ` +
        "une réparation est obligatoire dans data/completions/completions.json."
    );
  }

  // ── Aucune correction : on conserve le recueil ──
  return {
    statement: q.statement,
    options: existing.map((o) => o.text),
    correctOption: q.correctOption as Letter,
    explanation: q.explanation,
    reviewed: true,
    revisionNote: null,
  };
}

/** Diagnostic : liste les questions encore à traiter (moins de 4 propositions). */
export function pendingIds(questions: { id: string; options: string[] }[]): string[] {
  return questions.filter((q) => q.options.length < 4).map((q) => q.id);
}
