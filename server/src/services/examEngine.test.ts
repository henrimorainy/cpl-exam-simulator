/**
 * Tests du moteur d'examen — aucune base de données n'est nécessaire :
 * le tirage reçoit un faux client Prisma, la correction est pure.
 */

import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import {
  buildOptionOrder,
  computeScore,
  displayLetters,
  displayToOriginal,
  drawSubjectQuestions,
  isSessionActive,
  mulberry32,
  optionCountOf,
  originalToDisplay,
  parseOptions,
  secondsRemaining,
  seedFrom,
  shuffle,
} from "./examEngine";

/* ────────────────────────────────────────────────────────────────
   Faux client Prisma pour le tirage
   ──────────────────────────────────────────────────────────────── */

interface FakeQuestion {
  id: string;
  subjectId: number;
  topicId: number | null;
  isActive: boolean;
}

function fakePrisma(questions: FakeQuestion[], quotas: { subjectId: number; topicId: number; questionCount: number }[]) {
  return {
    question: {
      findMany: async ({ where }: any) =>
        questions.filter(
          (q) =>
            q.subjectId === where.subjectId &&
            q.isActive !== false &&
            (where.topicId === undefined || q.topicId === where.topicId)
        ),
      count: async ({ where }: any) =>
        questions.filter(
          (q) =>
            q.subjectId === where.subjectId &&
            q.isActive !== false &&
            (where.topicId === undefined || q.topicId === where.topicId)
        ).length,
    },
    subjectTopicQuota: {
      findMany: async ({ where }: any) =>
        quotas.filter((q) => q.subjectId === where.subjectId).map((q, i) => ({ id: i + 1, ...q })),
    },
    topic: {
      findMany: async ({ where }: any) =>
        [...new Set(questions.filter((q) => q.subjectId === where.subjectId).map((q) => q.topicId))]
          .filter((t): t is number => t !== null)
          .map((t) => ({ id: t })),
    },
  } as unknown as PrismaClient;
}

/** Banque de test : 3 chapitres de 10 questions pour la matière 1. */
function bank(subjectId = 1) {
  const questions: FakeQuestion[] = [];
  for (const topicId of [10, 20, 30]) {
    for (let i = 1; i <= 10; i++) {
      questions.push({ id: `S${subjectId}-T${topicId}-Q${i}`, subjectId, topicId, isActive: true });
    }
  }
  return questions;
}

/* ──────────────────────────────────────────────────────────────── */

describe("aléatoire déterministe", () => {
  it("reproduit la même suite pour une même graine", () => {
    const a = mulberry32(seedFrom("session-42"));
    const b = mulberry32(seedFrom("session-42"));
    const first = [a(), a(), a(), a()];
    const second = [b(), b(), b(), b()];
    expect(first).toEqual(second);
    expect(first.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("produit des suites différentes pour des graines différentes", () => {
    const a = mulberry32(seedFrom("session-A"));
    const b = mulberry32(seedFrom("session-B"));
    expect([a(), a(), a()]).not.toEqual([b(), b(), b()]);
  });

  it("mélange sans perdre ni dupliquer d'élément", () => {
    const source = Array.from({ length: 50 }, (_, i) => i);
    const mixed = shuffle(source, mulberry32(12345));
    expect(mixed).toHaveLength(source.length);
    expect(new Set(mixed)).toEqual(new Set(source));
    expect(source[0]).toBe(0); // la source n'est pas modifiée
  });
});

describe("tirage des questions", () => {
  it("respecte les quotas par chapitre", async () => {
    const prisma = fakePrisma(bank(), [
      { subjectId: 1, topicId: 10, questionCount: 3 },
      { subjectId: 1, topicId: 20, questionCount: 2 },
      { subjectId: 1, topicId: 30, questionCount: 1 },
    ]);
    const { questions, warning } = await drawSubjectQuestions(
      prisma,
      { subjectId: 1, questionCount: 6 },
      mulberry32(seedFrom("session-1"))
    );
    expect(warning).toBeNull();
    expect(questions).toHaveLength(6);
    const perTopic = (t: number) => questions.filter((q) => q.topicId === t).length;
    expect([perTopic(10), perTopic(20), perTopic(30)]).toEqual([3, 2, 1]);
  });

  it("complète hors quota quand le total demandé dépasse la somme des quotas", async () => {
    const prisma = fakePrisma(bank(), [{ subjectId: 1, topicId: 10, questionCount: 3 }]);
    const { questions, warning } = await drawSubjectQuestions(
      prisma,
      { subjectId: 1, questionCount: 12 },
      mulberry32(7)
    );
    expect(warning).toBeNull();
    expect(questions).toHaveLength(12);
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(12);
  });

  it("n'attribue jamais deux fois la même question", async () => {
    const prisma = fakePrisma(bank(), [
      { subjectId: 1, topicId: 10, questionCount: 5 },
      { subjectId: 1, topicId: 10, questionCount: 5 }, // quota dupliqué volontaire
    ]);
    const { questions } = await drawSubjectQuestions(prisma, { subjectId: 1, questionCount: 10 }, mulberry32(3));
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(10);
  });

  it("avertit quand la banque est insuffisante", async () => {
    const prisma = fakePrisma(bank(), [{ subjectId: 1, topicId: 10, questionCount: 2 }]);
    const { questions, warning } = await drawSubjectQuestions(
      prisma,
      { subjectId: 1, questionCount: 99 },
      mulberry32(11)
    );
    expect(questions).toHaveLength(30);
    expect(warning).toEqual({
      subjectId: 1,
      requested: 99,
      obtained: 30,
      reason: "banque de questions insuffisante pour cette matière",
    });
  });

  it("ignore les quotas quand ignoreTopicQuotas est vrai", async () => {
    const prisma = fakePrisma(bank(), [{ subjectId: 1, topicId: 10, questionCount: 9 }]);
    const { questions } = await drawSubjectQuestions(
      prisma,
      { subjectId: 1, questionCount: 6, ignoreTopicQuotas: true },
      mulberry32(5)
    );
    expect(questions).toHaveLength(6);
  });

  it("est reproductible : même session et même graine = même tirage", async () => {
    const prisma = fakePrisma(bank(), [{ subjectId: 1, topicId: 10, questionCount: 4 }]);
    const draw = () =>
      drawSubjectQuestions(prisma, { subjectId: 1, questionCount: 10 }, mulberry32(seedFrom("session-X")));
    const first = (await draw()).questions.map((q) => q.questionId);
    const second = (await draw()).questions.map((q) => q.questionId);
    expect(first).toEqual(second);
  });
});

describe("ordre d'affichage des propositions", () => {
  it("produit une permutation valide pour 2, 3 et 4 propositions", () => {
    for (const count of [2, 3, 4]) {
      const order = buildOptionOrder("session-1", `Q-${count}`, count);
      expect(order).toHaveLength(count);
      expect(new Set(order.split("")).size).toBe(count);
      for (const letter of order.split("")) {
        expect("ABCD".indexOf(letter)).toBeLessThan(count);
      }
    }
  });

  it("borne le nombre de propositions entre 2 et 4", () => {
    expect(buildOptionOrder("s", "q", 1)).toHaveLength(2);
    expect(buildOptionOrder("s", "q", 9)).toHaveLength(4);
  });

  it("est stable pour une même question d'une même session", () => {
    const a = buildOptionOrder("session-9", "Q-77", 4);
    const b = buildOptionOrder("session-9", "Q-77", 4);
    expect(a).toBe(b);
  });

  it("convertit les lettres affichées en lettres d'origine et retour", () => {
    const order = "CADB";
    expect(optionCountOf(order)).toBe(4);
    expect(displayLetters(order)).toEqual(["A", "B", "C", "D"]);
    expect(displayToOriginal(order, "A")).toBe("C");
    expect(displayToOriginal(order, "C")).toBe("D");
    expect(originalToDisplay(order, "C")).toBe("A");
    expect(originalToDisplay(order, "D")).toBe("C");
    expect(displayToOriginal(order, "E")).toBeNull();
    expect(originalToDisplay("CA", "D")).toBeNull();
  });

  it("gère une question à deux propositions (vrai/faux)", () => {
    const order = buildOptionOrder("session-2", "Q-bool", 2);
    expect(displayLetters(order)).toEqual(["A", "B"]);
    expect(displayToOriginal(order, "B")).toBe(order[1]);
    expect(originalToDisplay(order, order[0])).toBe("A");
  });
});

describe("lecture des propositions stockées", () => {
  it("analyse un tableau JSON et supprime les entrées vides", () => {
    expect(parseOptions('["a","b","c","d"]')).toEqual(["a", "b", "c", "d"]);
    expect(parseOptions('["a","","c "]')).toEqual(["a", "c"]);
    expect(parseOptions('["Vrai","Faux"]')).toEqual(["Vrai", "Faux"]);
  });

  it("tolère les valeurs vides ou corrompues", () => {
    expect(parseOptions(null)).toEqual([]);
    expect(parseOptions("")).toEqual([]);
    expect(parseOptions("{pas du json")).toEqual([]);
    expect(parseOptions('{"a":1}')).toEqual([]);
    expect(parseOptions("[1,2]")).toEqual([]);
  });
});

describe("correction et seuils", () => {
  /** 10 questions de la matière 1, 10 de la matière 2. */
  const questions = (correct1: number, correct2: number) => [
    ...Array.from({ length: 10 }, (_, i) => ({
      subjectId: 1,
      isCorrect: i < correct1,
      answered: i < correct1,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      subjectId: 2,
      isCorrect: i < correct2,
      answered: i < correct2,
    })),
  ];

  it("valide quand toutes les matières atteignent le seuil (PER_SUBJECT)", () => {
    const result = computeScore({ questions: questions(8, 9), passThreshold: 75, mode: "PER_SUBJECT" });
    expect(result.passed).toBe(true);
    expect(result.score).toBe(17);
    expect(result.total).toBe(20);
    expect(result.percentage).toBe(85);
    expect(result.failedSubjects).toEqual([]);
  });

  it("invalide si une seule matière est sous le seuil (PER_SUBJECT)", () => {
    const result = computeScore({ questions: questions(10, 7), passThreshold: 75, mode: "PER_SUBJECT" });
    expect(result.passed).toBe(false);
    expect(result.failedSubjects).toEqual([2]);
    expect(result.perSubject.find((s) => s.subjectId === 2)?.percentage).toBe(70);
  });

  it("seuil par défaut à 75 % : 74 % échoue, 75 % réussit", () => {
    const build = (correct: number) => [
      ...Array.from({ length: 100 }, (_, i) => ({
        subjectId: 1,
        isCorrect: i < correct,
        answered: i < correct,
      })),
    ];
    expect(computeScore({ questions: build(74), passThreshold: 75, mode: "GLOBAL" }).passed).toBe(false);
    expect(computeScore({ questions: build(75), passThreshold: 75, mode: "GLOBAL" }).passed).toBe(true);
  });

  it("applique un seuil spécifique par matière avant le seuil global", () => {
    const result = computeScore({
      questions: questions(10, 7),
      passThreshold: 60,
      thresholds: { 2: 75 },
      mode: "PER_SUBJECT",
    });
    expect(result.passed).toBe(false);
    expect(result.perSubject.find((s) => s.subjectId === 2)?.passThreshold).toBe(75);
  });

  it("en mode GLOBAL, la moyenne pondérée décide, pas les matières", () => {
    const result = computeScore({ questions: questions(10, 7), passThreshold: 80, mode: "GLOBAL" });
    expect(result.percentage).toBe(85);
    expect(result.passed).toBe(true);
    expect(result.failedSubjects).toEqual([2]); // information conservée
  });

  it("compte une question non répondue comme fausse", () => {
    const result = computeScore({
      questions: [
        { subjectId: 1, isCorrect: true, answered: true },
        { subjectId: 1, isCorrect: false, answered: false },
      ],
      passThreshold: 75,
      mode: "PER_SUBJECT",
    });
    expect(result.score).toBe(1);
    expect(result.total).toBe(2);
    expect(result.percentage).toBe(50);
    expect(result.passed).toBe(false);
  });

  it("ne valide jamais une session sans question", () => {
    const result = computeScore({ questions: [], passThreshold: 75, mode: "PER_SUBJECT" });
    expect(result.total).toBe(0);
    expect(result.percentage).toBe(0);
    expect(result.passed).toBe(false);
  });
});

describe("chronomètre", () => {
  it("considère active une session en cours non expirée", () => {
    expect(isSessionActive({ status: "IN_PROGRESS", endsAt: new Date(Date.now() + 60_000) })).toBe(true);
  });

  it("considère inactive une session expirée ou clôturée", () => {
    expect(isSessionActive({ status: "IN_PROGRESS", endsAt: new Date(Date.now() - 1_000) })).toBe(false);
    expect(isSessionActive({ status: "SUBMITTED", endsAt: new Date(Date.now() + 60_000) })).toBe(false);
    expect(isSessionActive({ status: "EXPIRED", endsAt: new Date(Date.now() + 60_000) })).toBe(false);
  });

  it("ne renvoie jamais un temps négatif", () => {
    expect(secondsRemaining(new Date(Date.now() + 30_000))).toBeGreaterThan(25);
    expect(secondsRemaining(new Date(Date.now() - 30_000))).toBe(0);
  });
});
