/**
 * Parseur des recueils de QCM au format texte
 * (`server/data/questions-txt/*.txt`).
 *
 * Format d'un fichier :
 *
 *   ==============================================================================
 *     TITRE DE LA MATIÈRE
 *   ==============================================================================
 *     <entête, sommaire, légende...>
 *
 *   ##############################################################################
 *   #  NOM DU CHAPITRE
 *   ##############################################################################
 *
 *   1) Énoncé de la question (commence en colonne 0)
 *         1) proposition interne éventuelle (indentée)
 *      A) Option A
 *      B) Option B
 *      C) Option C
 *      D) Option D
 *      ➜ Réponse : B
 *      Remarque : explication
 *      Source : document d'origine
 *
 * Points d'attention :
 *  - Une question commence TOUJOURS en colonne 0 (`1) `), alors que les
 *    propositions internes d'un énoncé sont indentées (`      1) `).
 *  - Certaines questions n'ont que 2 ou 3 options (vrai/faux, 3 choix).
 *    On complète alors avec des options vides, booléens `1`/`0`.
 *  - Certaines questions sont défectueuses : pas d'options, ou réponse
 *    indéterminable. Elles sont exclues et signalées.
 */

export interface ParsedQuestion {
  /** Numéro dans le fichier source (1..N) */
  number: number;
  statement: string;
  options: { A: string; B: string; C: string; D: string };
  /** Lettre de la bonne réponse, ou null si indéterminable */
  correctOption: "A" | "B" | "C" | "D" | null;
  explanation: string | null;
  source: string | null;
  /** Question signalée défectueuse dans le document d'origine */
  flagged: boolean;
  /** Nombre d'options réellement présentes dans le fichier (2, 3 ou 4) */
  optionCount: number;
  /** Chapter (section `#  ...`) auquel la question appartient */
  section: string;
  /** Numéro de ligne de départ (diagnostic) */
  line: number;
  /**
   * `true` : question présente dans le recueil mais inexploitable en l'état
   * (figure ou annexe manquante, réponse indéterminable, options erronées).
   * Elle n'est pas importée telle quelle : seule une correction explicite
   * (`repair`) dans le fichier de complétions peut la rendre utilisable.
   */
  defective: boolean;
}

export interface ParsedFile {
  title: string;
  sections: string[];
  questions: ParsedQuestion[];
  /** Questions volontairement écartées */
  skipped: { number: number; reason: string }[];
}

const Q_RE = /^(\d+)\)\s+(.*)$/;
const SECTION_RE = /^#\s{2,}(.+?)\s*$/;
const OPTION_RE = /^ {2,}([A-F])\)\s?(.*)$/;
const ANSWER_RE = /^ {2,}➜\s*Réponse\s*:\s*(.*)$/;
const EXPLANATION_RE = /^ {2,}⚠?\s*(?:Remarque|Correction)\s*:\s?(.*)$/;
const SOURCE_RE = /^ {2,}Source\s*:\s?(.*)$/;
const FLAG_RE = /^ {2,}⚠/;

/** Ligne appartenant au corps d'une option (continuation) */
const CONT_RE = /^ {4,}\S/;

function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function isMeta(line: string): boolean {
  return (
    ANSWER_RE.test(line) ||
    EXPLANATION_RE.test(line) ||
    SOURCE_RE.test(line) ||
    FLAG_RE.test(line)
  );
}

export function parseQuestionsFile(content: string): ParsedFile {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);

  // ── Titre : première ligne non vide après le cadre de '=' ──
  let title = "";
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^=+$/.test(t)) continue;
    title = t;
    break;
  }

  const sections: string[] = [];
  const questions: ParsedQuestion[] = [];
  const skipped: { number: number; reason: string }[] = [];

  let currentSection = "";
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    const sectionMatch = SECTION_RE.exec(line);
    if (sectionMatch) {
      currentSection = clean(sectionMatch[1]);
      sections.push(currentSection);
      i++;
      continue;
    }

    const qMatch = Q_RE.exec(line);
    if (!qMatch) {
      i++;
      continue;
    }

    const number = Number(qMatch[1]);
    const startLine = i;

    // ── Énoncé (jusqu'à la première option, réponse ou question suivante) ──
    const statementParts: string[] = [clean(qMatch[2])];
    i++;
    while (
      i < lines.length &&
      !OPTION_RE.test(lines[i]) &&
      !isMeta(lines[i]) &&
      !Q_RE.test(lines[i]) &&
      !SECTION_RE.test(lines[i])
    ) {
      const t = lines[i].trim();
      if (t) statementParts.push(t);
      i++;
    }
    const statement = statementParts.join("\n");

    // ── Options ──
    const options: Record<string, string> = {};
    while (i < lines.length) {
      const optMatch = OPTION_RE.exec(lines[i]);
      if (!optMatch) break;
      const letter = optMatch[1];
      const parts: string[] = [optMatch[2].trim()];
      i++;
      // Contin... : lignes indentées ne commençant pas par une nouvelle option
      while (
        i < lines.length &&
        CONT_RE.test(lines[i]) &&
        !OPTION_RE.test(lines[i]) &&
        !isMeta(lines[i]) &&
        !Q_RE.test(lines[i]) &&
        !SECTION_RE.test(lines[i])
      ) {
        parts.push(lines[i].trim());
        i++;
      }
      options[letter] = clean(parts.join(" "));
    }

    // ── Réponse ──
    let correctOption: ParsedQuestion["correctOption"] = null;
    let rawAnswer = "";
    let explanation: string | null = null;
    let source: string | null = null;
    let flagged = false;

    while (i < lines.length && !Q_RE.test(lines[i])) {
      const answerMatch = ANSWER_RE.exec(lines[i]);
      if (answerMatch) {
        rawAnswer = clean(answerMatch[1]);
        const letter = rawAnswer.toUpperCase();
        if (["A", "B", "C", "D"].includes(letter) && options[letter]) {
          correctOption = letter as "A" | "B" | "C" | "D";
        }
        i++;
        continue;
      }

      if (SOURCE_RE.test(lines[i])) {
        source = clean(SOURCE_RE.exec(lines[i])![1]);
        i++;
        continue;
      }

      if (EXPLANATION_RE.test(lines[i])) {
        const parts = [clean(EXPLANATION_RE.exec(lines[i])![1])];
        if (FLAG_RE.test(lines[i])) flagged = true;
        i++;
        // Remarque multi-lignes
        while (
          i < lines.length &&
          CONT_RE.test(lines[i]) &&
          !isMeta(lines[i]) &&
          !Q_RE.test(lines[i]) &&
          !OPTION_RE.test(lines[i]) &&
          !SECTION_RE.test(lines[i])
        ) {
          parts.push(lines[i].trim());
          i++;
        }
        explanation = clean(parts.join(" "));
        continue;
      }

      if (FLAG_RE.test(lines[i])) {
        flagged = true;
        i++;
        continue;
      }

      // Une section termine le bloc de question
      if (SECTION_RE.test(lines[i])) break;

      // Ligne hors question : fin du bloc
      if (lines[i].trim() === "") {
        i++;
        continue;
      }
      // Une option isolée après la réponse n'est pas attendue : on avance
      i++;
    }

    // ── Validation ──
    const letters = Object.keys(options).filter((l) => options[l].trim() !== "");
    const optionCount = letters.length;

    if (!statement) {
      skipped.push({ number, reason: "énoncé vide" });
      continue;
    }

    // Une question inexploitable n'est plus écartée silencieusement : elle est
    // conservée avec `defective = true` pour que le fichier de corrections
    // puisse la réparer (réécriture complète).
    let defective = false;
    if (optionCount < 2) {
      defective = true;
      skipped.push({
        number,
        reason: optionCount === 0 ? "aucune option (question rédigée)" : "une seule option",
      });
    }
    if (!correctOption) {
      defective = true;
      skipped.push({
        number,
        reason: rawAnswer
          ? `réponse non exploitable : « ${rawAnswer.slice(0, 60)} »`
          : "aucune réponse indiquée",
      });
    }

    const fullOptions = {
      A: options.A ?? "",
      B: options.B ?? "",
      C: options.C ?? "",
      D: options.D ?? "",
    };

    questions.push({
      number,
      statement,
      options: fullOptions,
      correctOption,
      explanation,
      source,
      flagged,
      optionCount,
      section: currentSection,
      line: startLine + 1,
      defective,
    });
  }

  return { title, sections, questions, skipped };
}
