/**
 * Écran d'examen.
 *
 * Reproduction des conditions réelles :
 *  • une question à la fois, navigation libre entre les questions ouvertes
 *  • chronomètre piloté par l'API (`endsAt`), rafraîchi chaque seconde
 *  • validation définitive : la réponse est verrouillée côté serveur
 *  • aucune correction avant la fin de la session
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  MdCheckCircle,
  MdChevronLeft,
  MdChevronRight,
  MdFlag,
  MdLock,
  MdTimer,
} from "react-icons/md";
import { Badge, Button, Card, Page, Spinner } from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { CopyQuestion, ExamCopy } from "../lib/types";

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function ExamPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [copy, setCopy] = useState<ExamCopy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const finishingRef = useRef(false);

  /* ─────────────── Chargement ─────────────── */

  useEffect(() => {
    if (!id) return;
    api
      .get<ExamCopy>(`/sessions/${id}`)
      .then((data) => {
        if (data.session.status !== "IN_PROGRESS") {
          navigate(`/resultats/${id}`, { replace: true });
          return;
        }
        setCopy(data);
        setRemaining(data.session.remainingSeconds);
        setDraft(
          Object.fromEntries(
            data.questions.filter((q) => q.selected).map((q) => [q.position, q.selected!])
          )
        );
        // Reprendre sur la première question non verrouillée
        const firstOpen = data.questions.find((q) => q.state !== "LOCKED");
        setIndex(firstOpen ? firstOpen.position - 1 : 0);
      })
      .catch((err: Error) => setError(err.message));
  }, [id, navigate]);

  /* ─────────────── Chronomètre ─────────────── */

  const finish = useCallback(
    async (reason: "USER" | "TIMEOUT") => {
      if (!id || finishingRef.current) return;
      finishingRef.current = true;
      try {
        await api.post(`/sessions/${id}/finish`);
      } catch {
        // La session a peut-être déjà été clôturée côté serveur
      }
      navigate(`/resultats/${id}`, { replace: true, state: { reason } });
    },
    [id, navigate]
  );

  useEffect(() => {
    if (!copy) return;
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void finish("TIMEOUT");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [copy, finish]);

  /* ─────────────── Actions ─────────────── */

  const question: CopyQuestion | null = copy?.questions[index] ?? null;
  const locked = question?.state === "LOCKED";
  const answered = useMemo(
    () =>
      new Set(
        copy?.questions
          .filter((q) => q.state === "LOCKED" || draft[q.position])
          .map((q) => q.position) ?? []
      ),
    [copy, draft]
  );

  async function submit(final: boolean) {
    if (!id || !question || busy) return;
    const letter = draft[question.position];
    if (!letter) return;

    setBusy(true);
    setError(null);
    try {
      const { question: updated } = await api.patch<{
        question: { state: CopyQuestion["state"]; selected: string | null };
      }>(`/sessions/${id}/questions/${question.position}`, {
        selectedDisplay: letter,
        lock: final,
      });

      setCopy((prev) =>
        prev
          ? {
              ...prev,
              questions: prev.questions.map((q) =>
                q.position === question.position
                  ? { ...q, state: updated.state, selected: updated.selected }
                  : q
              ),
            }
          : prev
      );

      // Après validation, on avance automatiquement à la question suivante
      if (final) {
        const next = copy!.questions.findIndex(
          (q) => q.position > question.position && q.state !== "LOCKED"
        );
        if (next >= 0) setIndex(next);
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Enregistrement impossible.";
      setError(message);
      if (message.includes("Temps écoulé") || message.includes("terminée")) {
        void finish("TIMEOUT");
      }
    } finally {
      setBusy(false);
    }
  }

  if (error && !copy) {
    return (
      <Page>
        <Card className="border-l-4 border-coral">{error}</Card>
      </Page>
    );
  }
  if (!copy || !question) return <Spinner label="Préparation de votre copie…" />;

  const progress = (answered.size / copy.questions.length) * 100;
  const urgent = remaining < 300;

  return (
    <div className="min-h-screen bg-canvas">
      {/* ── Barre supérieure : chrono + progression ── */}
      <div className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-5 py-3 md:px-8">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-ink">
              {copy.session.paper?.name ?? "Épreuve"}
            </div>
            <div className="text-xs text-muted">
              Question {index + 1} sur {copy.questions.length} · {answered.size} traitée
              {answered.size > 1 ? "s" : ""}
            </div>
          </div>

          <div
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 ${
              urgent ? "bg-coral/12 text-coral" : "bg-canvas text-ink"
            }`}
          >
            <MdTimer size={20} />
            <span className="numeral text-lg">{formatTime(remaining)}</span>
          </div>

          <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
            <MdFlag size={16} />
            <span className="hidden sm:inline">Terminer</span>
          </Button>
        </div>
        <div className="h-1 w-full bg-line">
          <div
            className="h-full bg-turquoise transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Page width="max-w-3xl">
        {error && (
          <p className="mb-4 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">
            {error}
          </p>
        )}

        {/* ── Question ── */}
        <Card className="mb-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="navy">{question.subject.code}</Badge>
            {question.topic && <span className="text-xs text-muted">{question.topic.name}</span>}
            {locked && (
              <Badge tone="turquoise" className="ml-auto">
                <MdLock size={12} /> Validée
              </Badge>
            )}
          </div>

          <p className="whitespace-pre-line text-base leading-relaxed text-ink md:text-lg">
            {question.statement}
          </p>
        </Card>

        <div className="space-y-2.5">
          {question.options.map((option) => {
            const selected = draft[question.position] === option.letter;
            return (
              <button
                key={option.letter}
                disabled={locked || busy}
                onClick={() => setDraft((prev) => ({ ...prev, [question.position]: option.letter }))}
                className={`flex w-full items-start gap-3.5 rounded-card border-2 p-4 text-left transition
                  ${
                    selected
                      ? "border-turquoise bg-turquoise/8"
                      : "border-transparent bg-white shadow-soft hover:border-line"
                  }
                  ${locked ? "cursor-default" : ""}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold
                    ${selected ? "bg-turquoise text-white" : "bg-canvas text-muted"}`}
                >
                  {option.letter}
                </span>
                <span className="text-sm leading-relaxed text-ink">{option.text}</span>
              </button>
            );
          })}
        </div>

        {/* ── Actions ── */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            <MdChevronLeft size={18} />
            Précédent
          </Button>

          {!locked ? (
            <>
              <Button
                variant="secondary"
                onClick={() => void submit(false)}
                disabled={!draft[question.position] || busy}
              >
                Enregistrer sans valider
              </Button>
              <Button
                onClick={() => void submit(true)}
                disabled={!draft[question.position] || busy}
                className="ml-auto"
              >
                <MdCheckCircle size={18} />
                Valider définitivement
              </Button>
            </>
          ) : (
            <Button
              onClick={() => setIndex((i) => Math.min(copy.questions.length - 1, i + 1))}
              className="ml-auto"
            >
              Suivant
              <MdChevronRight size={18} />
            </Button>
          )}
        </div>

        {!locked && (
          <p className="mt-3 text-center text-xs text-muted">
            « Valider définitivement » verrouille la réponse : elle ne pourra plus être modifiée.
          </p>
        )}

        {/* ── Navigateur de questions ── */}
        <Card className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Navigation
            </h3>
            <div className="flex gap-3 text-xs text-muted">
              <Legend className="bg-turquoise" label="validée" />
              <Legend className="bg-sun" label="répondue" />
              <Legend className="bg-line" label="à traiter" />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {copy.questions.map((q, i) => {
              const isCurrent = i === index;
              const isLocked = q.state === "LOCKED";
              const isAnswered = !!draft[q.position] && !isLocked;
              return (
                <button
                  key={q.position}
                  onClick={() => setIndex(i)}
                  className={`h-8 w-8 rounded-lg text-xs font-semibold transition
                    ${
                      isLocked
                        ? "bg-turquoise text-white"
                        : isAnswered
                          ? "bg-sun/70 text-[#7a5600]"
                          : "bg-canvas text-muted hover:bg-line"
                    }
                    ${isCurrent ? "ring-2 ring-navy ring-offset-2 ring-offset-white" : ""}`}
                  aria-label={`Question ${q.position}`}
                >
                  {q.position}
                </button>
              );
            })}
          </div>
        </Card>
      </Page>

      {/* ── Confirmation de fin ── */}
      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/30 px-5 backdrop-blur-sm">
          <Card className="w-full max-w-md animate-fade-in md:p-7">
            <h3 className="text-lg font-semibold text-ink">Terminer l'épreuve ?</h3>
            <p className="mt-2 text-sm text-muted">
              {answered.size} question{answered.size > 1 ? "s" : ""} sur {copy.questions.length}{" "}
              traitée{answered.size > 1 ? "s" : ""}. Les questions non répondues compteront comme
              fausses et la correction sera définitive.
            </p>
            <div className="mt-6 flex gap-3">
              <Button variant="secondary" full onClick={() => setConfirming(false)}>
                Continuer l'épreuve
              </Button>
              <Button full onClick={() => void finish("USER")}>
                Terminer
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${className}`} />
      {label}
    </span>
  );
}
