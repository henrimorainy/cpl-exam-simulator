/**
 * Résultats d'une session : verdict, détail par matière, puis correction
 * question par question (bonne réponse + explication).
 */

import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  MdCheckCircle,
  MdChevronRight,
  MdClose,
  MdHistory,
  MdLightbulb,
  MdReplay,
  MdTimer,
} from "react-icons/md";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PageTitle,
  Progress,
  SectionLabel,
  Spinner,
} from "../components/ui";
import { api } from "../lib/api";
import type { ExamResults, ResultQuestion } from "../lib/types";

type Filter = "ALL" | "WRONG" | "FLAGGED";

export function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [results, setResults] = useState<ExamResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");

  useEffect(() => {
    if (!id) return;
    api
      .get<ExamResults>(`/sessions/${id}/results`)
      .then(setResults)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <Page>
        <Card className="border-l-4 border-coral">{error}</Card>
      </Page>
    );
  }
  if (!results) return <Spinner label="Calcul de votre résultat…" />;

  const { session, subjects } = results;
  const perSubject = session.thresholdMode === "PER_SUBJECT";
  const rounded = Math.round(session.percentage);

  const wrong = results.questions.filter((q) => q.correct === false || q.selected === null);

  const questions = results.questions.filter((q) => {
    if (filter === "WRONG") return q.correct === false || q.selected === null;
    if (filter === "FLAGGED") return q.correct === false && q.selected !== null;
    return true;
  });

  return (
    <Page width="max-w-4xl">
      <button
        onClick={() => navigate("/historique")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
      >
        <MdHistory size={16} />
        Historique
      </button>

      <PageTitle
        title={session.paper?.name ?? "Résultats"}
        subtitle={
          (location.state as { reason?: string } | null)?.reason === "TIMEOUT"
            ? "Temps écoulé — la session a été clôturée automatiquement."
            : undefined
        }
      />

      {/* ── Verdict ── */}
      <Card className="mb-6 overflow-hidden md:p-0">
        <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
          <div
            className={`flex flex-col items-center justify-center px-6 py-8 text-white md:px-10 ${
              session.passed ? "bg-turquoise" : "bg-orange"
            }`}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.16em] opacity-90">
              Score
            </span>
            <span className="numeral mt-1 text-6xl md:text-7xl">
              {rounded}
              <span className="ml-0.5 text-2xl">%</span>
            </span>
            <span className="mt-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              {session.passed ? "Admis" : "Non admis"}
            </span>
          </div>

          <div className="px-5 pb-6 md:px-6 md:py-6">
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Metric label="Bonnes réponses" value={`${session.score} / ${session.totalQuestions}`} />
              <Metric
                label={perSubject ? "Seuil par matière" : "Seuil de réussite"}
                value={`${session.passThreshold} %`}
              />
              <Metric
                label="Réussite"
                value={perSubject ? "Toutes les matières" : "Moyenne générale"}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => navigate("/epreuves")}>
                <MdReplay size={16} />
                Refaire une épreuve
              </Button>
              <span className="text-xs text-muted">
                {session.finishedAt &&
                  `Terminée le ${new Date(session.finishedAt).toLocaleString("fr-FR", {
                    dateStyle: "long",
                    timeStyle: "short",
                  })}`}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* ── Détail par matière ── */}
      {subjects.length > 1 && (
        <>
          <SectionLabel>Détail par matière</SectionLabel>
          <div className="mb-8 grid gap-3 md:grid-cols-2">
            {subjects.map((s) => (
              <Card key={s.subjectId} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{s.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {s.correctCount} / {s.questionCount} bonnes réponses · seuil {s.passThreshold} %
                    </div>
                  </div>
                  <Badge tone={s.passed ? "turquoise" : "coral"}>
                    {s.passed ? <MdCheckCircle size={12} /> : <MdClose size={12} />}
                    {s.percentage} %
                  </Badge>
                </div>
                <Progress
                  value={s.percentage}
                  tone={s.passed ? "turquoise" : "coral"}
                  height="h-1.5"
                />
              </Card>
            ))}
          </div>
        </>
      )}

      {/* ── Correction ── */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SectionLabel>Correction</SectionLabel>
        <div className="mb-3 inline-flex rounded-full bg-white p-1 shadow-soft">
          {(
            [
              ["ALL", `Toutes (${results.questions.length})`],
              ["WRONG", `À revoir (${wrong.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key ? "bg-navy text-white" : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {questions.length === 0 ? (
        <EmptyState
          icon={<MdLightbulb size={28} />}
          title={filter === "WRONG" ? "Toutes les réponses sont justes" : "Aucune question"}
          description={
            filter === "WRONG"
              ? "Rien à revoir sur cette épreuve : félicitations."
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <QuestionReview key={q.position} question={q} />
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-xs text-muted">
        Seuil appliqué : {session.passThreshold} % —{" "}
        {perSubject ? "chaque matière doit être validée" : "moyenne générale de la session"}.
      </p>
    </Page>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-0.5 text-base font-semibold text-ink">{value}</div>
    </div>
  );
}

function QuestionReview({ question }: { question: ResultQuestion }) {
  const [open, setOpen] = useState(false);
  const answered = question.selected !== null;
  const ok = question.correct === true;

  return (
    <Card as="article" className="!p-0 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 px-5 py-4 text-left"
      >
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white ${
            ok ? "bg-turquoise" : answered ? "bg-coral" : "bg-muted/50"
          }`}
        >
          {ok ? <MdCheckCircle size={15} /> : answered ? <MdClose size={15} /> : "—"}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <span>Question {question.position}</span>
            <span aria-hidden>·</span>
            <span>{question.subject.code}</span>
            {question.topic && (
              <>
                <span aria-hidden>·</span>
                <span className="normal-case tracking-normal">{question.topic}</span>
              </>
            )}
          </span>
          <span className="mt-1 block text-sm leading-snug text-ink">
            {question.statement.length > 130
              ? `${question.statement.slice(0, 130)}…`
              : question.statement}
          </span>
        </span>

        <MdChevronRight
          size={20}
          className={`mt-1 shrink-0 text-muted transition ${open ? "rotate-90" : ""}`}
        />
      </button>

      {open && (
        <div className="space-y-2 border-t border-line px-5 py-4">
          <p className="mb-3 whitespace-pre-line text-sm leading-relaxed text-ink">
            {question.statement}
          </p>
          {question.options.map((option) => {
            const isCorrect = option.correct;
            const isSelected = question.selected === option.letter;
            return (
              <div
                key={option.letter}
                className={`flex items-start gap-3 rounded-xl px-3.5 py-2.5 text-sm
                  ${
                    isCorrect
                      ? "bg-turquoise/10 ring-1 ring-turquoise/40"
                      : isSelected
                        ? "bg-coral/8 ring-1 ring-coral/30"
                        : "bg-canvas"
                  }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold
                    ${
                      isCorrect
                        ? "bg-turquoise text-white"
                        : isSelected
                          ? "bg-coral text-white"
                          : "bg-white text-muted"
                    }`}
                >
                  {option.letter}
                </span>
                <span className="flex-1 leading-relaxed text-ink">{option.text}</span>
                {isCorrect && <span className="text-[11px] font-semibold text-[#2f9a9d]">Bonne réponse</span>}
                {isSelected && !isCorrect && (
                  <span className="text-[11px] font-semibold text-coral">Votre choix</span>
                )}
              </div>
            );
          })}

          {!answered && (
            <p className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-muted">
              <MdTimer size={14} />
              Sans réponse
            </p>
          )}

          {question.explanation && (
            <div className="mt-3 flex gap-2.5 rounded-xl bg-sun/12 px-4 py-3">
              <MdLightbulb size={18} className="mt-0.5 shrink-0 text-[#a97a14]" />
              <p className="text-xs leading-relaxed text-[#7a5600]">{question.explanation}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
