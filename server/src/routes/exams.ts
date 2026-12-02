/**
 * Épreuves et sessions d'examen.
 *
 *  GET  /api/papers                       catalogue des épreuves disponibles
 *  GET  /api/papers/:id                   détail (composition des matières)
 *  POST /api/sessions                     démarrer une session
 *  GET  /api/sessions                     historique du candidat
 *  GET  /api/sessions/:id                 copie en cours (sans les réponses)
 *  PATCH /api/sessions/:id/questions/:sq  verrouiller une réponse
 *  POST /api/sessions/:id/finish          terminer
 *  POST /api/sessions/:id/abandon         abandonner
 *  GET  /api/sessions/:id/results         correction détaillée
 *
 * Règles appliquées côté serveur (jamais côté client) :
 *  • le chronomètre et l'expiration (`endsAt`)
 *  • le mélange des options (`optionOrder`), figé au démarrage
 *  • le verrouillage définitif d'une question
 *  • le calcul du score et du seuil
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  asyncHandler,
  badRequest,
  conflict,
  forbidden,
  notFound,
  parseBody,
} from "../lib/http";
import { requireAuth } from "../middleware/auth";
import {
  buildOptionOrder,
  computeScore,
  displayLetters,
  displayToOriginal,
  drawSubjectQuestions,
  isSessionActive,
  mulberry32,
  parseOptions,
  secondsRemaining,
  seedFrom,
  type Letter,
} from "../services/examEngine";

export const papersRouter = Router();
export const sessionsRouter = Router();

const LETTERS = ["A", "B", "C", "D"] as const;

/** Express 5 peut typer un paramètre comme string[] : on normalise. */
function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

/* ────────────────────────────────────────────────────────────────
   Catalogue des épreuves
   ──────────────────────────────────────────────────────────────── */

papersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const papers = await prisma.examPaper.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        subjects: {
          orderBy: { displayOrder: "asc" },
          include: { subject: { select: { id: true, code: true, name: true } } },
        },
        _count: { select: { sessions: true } },
      },
    });

    res.json({
      papers: papers.map((paper) => ({
        id: paper.id,
        code: paper.code,
        name: paper.name,
        description: paper.description,
        durationMinutes: paper.durationMinutes,
        questionCount: paper.subjects.reduce((sum, s) => sum + s.questionCount, 0),
        subjectCount: paper.subjects.length,
        mode: paper.subjects.length > 1 ? "GROUPEE" : "SIMPLE",
        subjects: paper.subjects.map((s) => ({
          id: s.subject.id,
          code: s.subject.code,
          name: s.subject.name,
          questionCount: s.questionCount,
          passThreshold: s.passThreshold,
          displayOrder: s.displayOrder,
        })),
        attempts: paper._count.sessions,
      })),
    });
  })
);

papersRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(param(req.params.id));
    if (!Number.isInteger(id)) throw badRequest("Identifiant d'épreuve invalide.");

    const paper = await prisma.examPaper.findUnique({
      where: { id },
      include: {
        subjects: {
          orderBy: { displayOrder: "asc" },
          include: {
            subject: {
              select: {
                id: true,
                code: true,
                name: true,
                passThreshold: true,
                _count: { select: { questions: true, topics: true } },
              },
            },
            paper: false,
          },
        },
      },
    });

    if (!paper) throw notFound("Épreuve introuvable.");

    res.json({
      paper: {
        id: paper.id,
        code: paper.code,
        name: paper.name,
        description: paper.description,
        durationMinutes: paper.durationMinutes,
        isActive: paper.isActive,
        subjects: paper.subjects.map((s) => ({
          id: s.subject.id,
          code: s.subject.code,
          name: s.subject.name,
          questionCount: s.questionCount,
          passThreshold: s.passThreshold ?? s.subject.passThreshold,
          availableQuestions: s.subject._count.questions,
          topicCount: s.subject._count.topics,
        })),
      },
    });
  })
);

/* ────────────────────────────────────────────────────────────────
   Démarrage d'une session
   ──────────────────────────────────────────────────────────────── */

const startSchema = z.object({
  paperId: z.number().int().positive("Épreuve invalide."),
  /** Mode dérogatoire : seuil personnalisé (entraînement) */
  passThreshold: z.number().int().min(0).max(100).optional(),
  /** Mode dérogatoire : ignore les quotas par chapitre */
  ignoreTopicQuotas: z.boolean().optional(),
});

sessionsRouter.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = parseBody(startSchema, req.body);
    const userId = req.auth!.sub;

    const paper = await prisma.examPaper.findUnique({
      where: { id: body.paperId },
      include: {
        subjects: { orderBy: { displayOrder: "asc" }, include: { subject: true } },
      },
    });
    if (!paper) throw notFound("Épreuve introuvable.");
    if (!paper.isActive) throw badRequest("Cette épreuve n'est pas ouverte.");
    if (!paper.subjects.length) throw badRequest("Cette épreuve ne contient aucune matière.");

    // Une seule session en cours à la fois : la précédente est abandonnée.
    const active = await prisma.examSession.findFirst({
      where: { userId, status: "IN_PROGRESS" },
    });
    if (active) {
      await prisma.examSession.update({
        where: { id: active.id },
        data: { status: "ABANDONED", finishReason: "ABANDON", finishedAt: new Date() },
      });
    }

    const sessionId = crypto.randomUUID();
    const random = mulberry32(seedFrom(`${sessionId}:draw`));

    // ── Tirage des questions, matière par matière ──
    const drawn: { questionId: string; subjectId: number; topicId: number | null }[] = [];
    const warnings: { subjectId: number; requested: number; obtained: number; reason: string }[] = [];

    for (const item of paper.subjects) {
      const result = await drawSubjectQuestions(
        prisma,
        {
          subjectId: item.subjectId,
          questionCount: item.questionCount,
          ignoreTopicQuotas: body.ignoreTopicQuotas,
        },
        random
      );
      drawn.push(...result.questions);
      if (result.warning) warnings.push(result.warning);
    }

    if (!drawn.length) {
      throw badRequest(
        "Aucune question disponible pour cette épreuve. Vérifiez que la banque de questions est importée (npm run db:seed)."
      );
    }

    // Mélange final : les matières sont entrelacées, comme dans une vraie épreuve
    const order = mulberry32(seedFrom(`${sessionId}:order`));
    const shuffled = [...drawn];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(order() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const passThreshold = body.passThreshold ?? 75;
    // Norme CPL : seuil par matière. Une session mono-matière est équivalente
    // aux deux modes ; une épreuve groupée peut passer en GLOBAL à la demande.
    const thresholdMode = "PER_SUBJECT";
    const durationMinutes = paper.durationMinutes;
    const startedAt = new Date();

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.examSession.create({
        data: {
          id: sessionId,
          userId,
          paperId: paper.id,
          thresholdMode,
          passThreshold,
          customThreshold: body.passThreshold !== undefined,
          ignoreTopicQuotas: body.ignoreTopicQuotas === true,
          startedAt,
          endsAt: new Date(startedAt.getTime() + durationMinutes * 60_000),
          status: "IN_PROGRESS",
          totalQuestions: shuffled.length,
          durationMinutes,
        },
      });

      // Nombre réel de propositions de chaque question (2 à 4) : il détermine
      // le mélange des propositions, donc la longueur de `optionOrder`.
      const counts = new Map(
        (
          await tx.question.findMany({
            where: { id: { in: shuffled.map((q) => q.questionId) } },
            select: { id: true, options: true },
          })
        ).map((q) => [q.id, Math.min(Math.max(parseOptions(q.options).length, 2), 4)] as const)
      );

      await tx.sessionQuestion.createMany({
        data: shuffled.map((q, index) => ({
          sessionId: created.id,
          questionId: q.questionId,
          position: index + 1,
          optionOrder: buildOptionOrder(
            created.id,
            q.questionId,
            counts.get(q.questionId) ?? 4
          ),
          state: "NOT_VISITED",
        })),
      });

      return created;
    });

    res.status(201).json({
      session: {
        id: session.id,
        paperId: paper.id,
        status: session.status,
        startedAt: session.startedAt,
        endsAt: session.endsAt,
        totalQuestions: session.totalQuestions,
        durationMinutes,
        passThreshold,
        thresholdMode,
        customThreshold: body.passThreshold !== undefined,
        remainingSeconds: secondsRemaining(session.endsAt),
      },
      drawn: {
        requested: paper.subjects.reduce((sum, s) => sum + s.questionCount, 0),
        obtained: shuffled.length,
      },
      warnings,
    });
  })
);

/* ────────────────────────────────────────────────────────────────
   Historique
   ──────────────────────────────────────────────────────────────── */

sessionsRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const sessions = await prisma.examSession.findMany({
      where: { userId: req.auth!.sub, ...(status ? { status } : {}) },
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { paper: { select: { id: true, code: true, name: true } } },
    });

    res.json({
      sessions: sessions.map((s) => ({
        id: s.id,
        paper: s.paper,
        status: s.status,
        finishReason: s.finishReason,
        startedAt: s.startedAt,
        finishedAt: s.finishedAt,
        passThreshold: s.passThreshold,
        thresholdMode: s.thresholdMode,
        score: s.score,
        percentage: s.percentage,
        passed: s.passed,
        totalQuestions: s.totalQuestions,
      })),
    });
  })
);

/* ────────────────────────────────────────────────────────────────
   Copie en cours
   ──────────────────────────────────────────────────────────────── */

/** Charge une session du candidat et vérifie qu'elle lui appartient. */
async function loadOwnedSession(sessionId: string, userId: string) {
  const session = await prisma.examSession.findUnique({
    where: { id: sessionId },
    include: { paper: { select: { id: true, code: true, name: true } } },
  });
  if (!session) throw notFound("Session introuvable.");
  if (session.userId !== userId) throw forbidden("Cette session appartient à un autre candidat.");
  return session;
}

sessionsRouter.get(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await loadOwnedSession(param(req.params.id), req.auth!.sub);

    const questions = await prisma.sessionQuestion.findMany({
      where: { sessionId: session.id },
      orderBy: { position: "asc" },
      include: {
        question: {
          select: {
            id: true,
            subjectId: true,
            statement: true,
            options: true,
            topic: { select: { id: true, name: true } },
            subject: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    res.json({
      session: {
        id: session.id,
        paper: session.paper,
        status: session.status,
        /** Fin de session effective (le serveur fait foi) */
        endsAt: session.endsAt,
        remainingSeconds: secondsRemaining(session.endsAt),
        totalQuestions: session.totalQuestions,
        durationMinutes: session.durationMinutes,
        passThreshold: session.passThreshold,
        thresholdMode: session.thresholdMode,
        active: isSessionActive(session),
      },
      questions: questions.map((sq) => {
        const originals = parseOptions(sq.question.options);
        // Les propositions sont réordonnées selon `optionOrder`
        // (`optionOrder[i]` = lettre d'origine affichée à la position i).
        const displayed = [...sq.optionOrder].map((letter, index) => ({
          letter: LETTERS[index],
          text: originals[LETTERS.indexOf(letter as Letter)] ?? "",
        }));

        return {
          position: sq.position,
          questionId: sq.question.id,
          subject: sq.question.subject,
          topic: sq.question.topic,
          statement: sq.question.statement,
          options: displayed,
          state: sq.state,
          selected: sq.selectedDisplay,
        };
      }),
    });
  })
);

/* ────────────────────────────────────────────────────────────────
   Répondre / verrouiller
   ──────────────────────────────────────────────────────────────── */

const answerSchema = z.object({
  selectedDisplay: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  /** true = verrouillage définitif (une seule tentative) */
  lock: z.boolean().default(false),
  /** true = simple ouverture, sans réponse */
  open: z.boolean().optional(),
});

sessionsRouter.patch(
  "/:id/questions/:position",
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await loadOwnedSession(param(req.params.id), req.auth!.sub);
    const position = Number(param(req.params.position));
    if (!Number.isInteger(position) || position < 1) {
      throw badRequest("Position de question invalide.");
    }

    if (session.status !== "IN_PROGRESS") {
      throw conflict("Cette session est terminée.");
    }

    // Chronomètre : le serveur peut clore la session à la place du client
    if (!isSessionActive(session)) {
      await finalizeSession(session.id, "TIMEOUT");
      throw conflict("Temps écoulé : la session a été automatiquement terminée.");
    }

    const body = parseBody(answerSchema, req.body);

    const sq = await prisma.sessionQuestion.findUnique({
      where: { sessionId_position: { sessionId: session.id, position } },
      include: { question: { select: { correctOption: true } } },
    });
    if (!sq) throw notFound("Question introuvable dans cette session.");

    if (sq.state === "LOCKED") {
      throw conflict("Cette question est déjà verrouillée : la réponse ne peut plus être modifiée.");
    }

    // ── Simple ouverture ──
    if (body.open && !body.lock && body.selectedDisplay === undefined) {
      const updated = await prisma.sessionQuestion.update({
        where: { id: sq.id },
        data: { state: "OPENED", openedAt: sq.openedAt ?? new Date() },
      });
      res.json({ question: serializeState(updated) });
      return;
    }

    // ── Réponse ──
    const display = body.selectedDisplay ?? null;
    let isCorrect: boolean | null = null;
    if (display) {
      const original = displayToOriginal(sq.optionOrder, display);
      if (!original) throw badRequest("Lettre de réponse invalide.");
      isCorrect = original === sq.question.correctOption;

      // Vérifie qu'une ligne vide (option inexistante) n'a pas été choisie
      if (!originalExists(sq.optionOrder, original)) {
        throw badRequest("Cette option n'existe pas pour cette question.");
      }
    }

    const now = new Date();
    const updated = await prisma.sessionQuestion.update({
      where: { id: sq.id },
      data: {
        selectedDisplay: display,
        state: body.lock ? "LOCKED" : "OPENED",
        openedAt: sq.openedAt ?? now,
        lockedAt: body.lock ? now : null,
        isCorrect,
      },
    });

    res.json({ question: serializeState(updated) });
  })
);

/** Une option « fantôme » (question à 2 ou 3 choix) ne doit pas être sélectionnable. */
/** Une proposition existe réellement à cette position affichée ? */
function originalExists(order: string, letter: Letter): boolean {
  return order.includes(letter);
}

function serializeState(sq: {
  position: number;
  state: string;
  selectedDisplay: string | null;
  openedAt: Date | null;
  lockedAt: Date | null;
}) {
  return {
    position: sq.position,
    state: sq.state,
    selected: sq.selectedDisplay,
    openedAt: sq.openedAt,
    lockedAt: sq.lockedAt,
  };
}

/* ────────────────────────────────────────────────────────────────
   Fin de session
   ──────────────────────────────────────────────────────────────── */

/**
 * Clôture une session : correction, résultats par matière et score.
 * Idempotent : une session déjà terminée n'est pas recalculée.
 */
async function finalizeSession(
  sessionId: string,
  reason: "USER" | "TIMEOUT" | "ABANDON"
): Promise<void> {
  const session = await prisma.examSession.findUnique({
    where: { id: sessionId },
    include: {
      questions: { include: { question: { select: { subjectId: true } } } },
      paper: { include: { subjects: true } },
    },
  });
  if (!session || session.status !== "IN_PROGRESS") return;

  // Seuils effectifs : un seuil dérogatoire de session prime sur tous les
  // seuils officiels (matières et composition d'épreuve).
  const thresholds: Record<number, number> = {};
  if (!session.customThreshold) {
    for (const item of session.paper?.subjects ?? []) {
      if (item.passThreshold !== null) thresholds[item.subjectId] = item.passThreshold;
    }
  }

  const score = computeScore({
    questions: session.questions.map((sq) => ({
      subjectId: sq.question.subjectId,
      isCorrect: sq.isCorrect,
      answered: sq.selectedDisplay !== null,
    })),
    passThreshold: session.passThreshold,
    thresholds,
    mode: session.thresholdMode as "GLOBAL" | "PER_SUBJECT",
  });

  const finishedAt = new Date();
  const abandoned = reason === "ABANDON";

  await prisma.$transaction(async (tx) => {
    await tx.sessionQuestion.updateMany({
      where: { sessionId, state: "OPENED" },
      data: { state: "LOCKED", lockedAt: finishedAt },
    });

    await tx.sessionSubjectResult.deleteMany({ where: { sessionId } });
    await tx.sessionSubjectResult.createMany({
      data: score.perSubject.map((s) => ({
        sessionId,
        subjectId: s.subjectId,
        questionCount: s.questionCount,
        correctCount: s.correctCount,
        percentage: s.percentage,
        passThreshold: s.passThreshold,
        passed: s.passed,
      })),
    });

    await tx.examSession.update({
      where: { id: sessionId },
      data: {
        status: abandoned ? "ABANDONED" : "FINISHED",
        finishReason: reason,
        finishedAt,
        // Un abandon ne produit pas de résultat exploitable
        score: abandoned ? null : score.score,
        percentage: abandoned ? null : score.percentage,
        passed: abandoned ? null : score.passed,
      },
    });
  });
}

sessionsRouter.post(
  "/:id/finish",
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await loadOwnedSession(param(req.params.id), req.auth!.sub);
    if (session.status !== "IN_PROGRESS") throw conflict("Cette session est déjà terminée.");

    const timedOut = !isSessionActive(session);
    await finalizeSession(session.id, timedOut ? "TIMEOUT" : "USER");

    const finished = await prisma.examSession.findUnique({ where: { id: session.id } });
    res.json({
      session: {
        id: finished!.id,
        status: finished!.status,
        finishReason: finished!.finishReason,
        score: finished!.score,
        percentage: finished!.percentage,
        passed: finished!.passed,
        finishedAt: finished!.finishedAt,
      },
    });
  })
);

sessionsRouter.post(
  "/:id/abandon",
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await loadOwnedSession(param(req.params.id), req.auth!.sub);
    if (session.status !== "IN_PROGRESS") throw conflict("Cette session est déjà terminée.");
    await finalizeSession(session.id, "ABANDON");
    res.json({ session: { id: session.id, status: "ABANDONED" } });
  })
);

/* ────────────────────────────────────────────────────────────────
   Résultats
   ──────────────────────────────────────────────────────────────── */

sessionsRouter.get(
  "/:id/results",
  requireAuth,
  asyncHandler(async (req, res) => {
    const session = await loadOwnedSession(param(req.params.id), req.auth!.sub);

    if (session.status === "IN_PROGRESS") {
      throw conflict("La session est encore en cours. Terminez-la pour voir les résultats.");
    }
    if (session.status === "ABANDONED") {
      throw conflict("Session abandonnée : aucun résultat n'est calculé.");
    }

    const subjectResults = await prisma.sessionSubjectResult.findMany({
      where: { sessionId: session.id },
      include: { subject: { select: { id: true, code: true, name: true } } },
      orderBy: { subjectId: "asc" },
    });

    const questions = await prisma.sessionQuestion.findMany({
      where: { sessionId: session.id },
      orderBy: { position: "asc" },
      include: {
        question: {
          select: {
            id: true,
            statement: true,
            options: true,
            correctOption: true,
            explanation: true,
            subject: { select: { id: true, code: true } },
            topic: { select: { name: true } },
          },
        },
      },
    });

    res.json({
      session: {
        id: session.id,
        paper: session.paper,
        finishedAt: session.finishedAt,
        score: session.score,
        percentage: session.percentage,
        passed: session.passed,
        totalQuestions: session.totalQuestions,
        passThreshold: session.passThreshold,
        thresholdMode: session.thresholdMode,
      },
      subjects: subjectResults.map((r) => ({
        subjectId: r.subject.id,
        code: r.subject.code,
        name: r.subject.name,
        questionCount: r.questionCount,
        correctCount: r.correctCount,
        percentage: r.percentage,
        passThreshold: r.passThreshold,
        passed: r.passed,
      })),
      questions: questions.map((sq) => {
        const originals = parseOptions(sq.question.options);
        const displayed = [...sq.optionOrder].map((letter, index) => ({
          letter: LETTERS[index],
          text: originals[LETTERS.indexOf(letter as Letter)] ?? "",
          correct: letter === sq.question.correctOption,
        }));

        return {
          position: sq.position,
          questionId: sq.question.id,
          subject: sq.question.subject,
          topic: sq.question.topic?.name ?? null,
          statement: sq.question.statement,
          options: displayed,
          selected: sq.selectedDisplay,
          correct: sq.isCorrect,
          answered: sq.selectedDisplay !== null,
          explanation: sq.question.explanation,
        };
      }),
    });
  })
);
