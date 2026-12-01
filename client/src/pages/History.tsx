/**
 * Historique des sessions, avec filtres.
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdBarChart, MdChevronRight, MdHistory, MdTimer } from "react-icons/md";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PageTitle,
  SectionLabel,
  Spinner,
} from "../components/ui";
import { api } from "../lib/api";
import type { SessionSummary } from "../lib/types";

type Filter = "ALL" | "FINISHED" | "IN_PROGRESS";

export function HistoryPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");

  useEffect(() => {
    api
      .get<{ sessions: SessionSummary[] }>("/sessions")
      .then((r) => setSessions(r.sessions))
      .catch((err: Error) => setError(err.message));
  }, []);

  const finished = useMemo(
    () => (sessions ?? []).filter((s) => s.status === "FINISHED"),
    [sessions]
  );

  const stats = useMemo(() => {
    if (!finished.length) return null;
    const average = finished.reduce((sum, s) => sum + (s.percentage ?? 0), 0) / finished.length;
    return {
      average: Math.round(average),
      passed: finished.filter((s) => s.passed).length,
      total: finished.length,
    };
  }, [finished]);

  if (error) return <Page><Card className="border-l-4 border-coral">{error}</Card></Page>;
  if (!sessions) return <Spinner label="Chargement de votre historique…" />;

  const visible = sessions.filter((s) => {
    if (filter === "FINISHED") return s.status === "FINISHED";
    if (filter === "IN_PROGRESS") return s.status === "IN_PROGRESS";
    return true;
  });

  return (
    <Page width="max-w-4xl">
      <PageTitle
        title="Historique"
        subtitle={
          stats
            ? `${stats.total} épreuve${stats.total > 1 ? "s" : ""} terminée${
                stats.total > 1 ? "s" : ""
              } · ${stats.passed} réussie${stats.passed > 1 ? "s" : ""} · moyenne ${stats.average} %`
            : "Vos sessions d'examen et leurs résultats."
        }
        action={
          <Button variant="secondary" onClick={() => navigate("/epreuves")}>
            <MdBarChart size={16} />
            Nouvelle épreuve
          </Button>
        }
      />

      <div className="mb-5 inline-flex rounded-full bg-white p-1 shadow-soft">
        {(
          [
            ["ALL", "Toutes"],
            ["FINISHED", "Terminées"],
            ["IN_PROGRESS", "En cours"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === key ? "bg-navy text-white" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<MdHistory size={28} />}
          title="Aucune session"
          description="Lancez une première épreuve pour suivre votre progression."
          action={
            <Button onClick={() => navigate("/epreuves")}>Choisir une épreuve</Button>
          }
        />
      ) : (
        <>
          <SectionLabel>{visible.length} session{visible.length > 1 ? "s" : ""}</SectionLabel>
          <div className="space-y-2.5">
            {visible.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onOpen={() =>
                  navigate(
                    session.status === "IN_PROGRESS"
                      ? `/examen/${session.id}`
                      : `/resultats/${session.id}`
                  )
                }
              />
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

function SessionRow({ session, onOpen }: { session: SessionSummary; onOpen: () => void }) {
  const inProgress = session.status === "IN_PROGRESS";
  const aborted = session.status === "ABANDONED";
  const started = new Date(session.startedAt);

  const date = started.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <Card
      as="div"
      className="flex cursor-pointer items-center gap-4 transition hover:shadow-soft-lg"
    >
      <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-4 text-left">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${
            inProgress ? "bg-sun" : aborted ? "bg-muted/40" : session.passed ? "bg-turquoise" : "bg-orange"
          }`}
        >
          {inProgress ? <MdTimer size={22} /> : <MdBarChart size={22} />}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">
            {session.paper?.name ?? "Épreuve supprimée"}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{date}</span>
            <span aria-hidden>·</span>
            <span>{session.totalQuestions} questions</span>
            {session.status === "FINISHED" && (
              <>
                <span aria-hidden>·</span>
                <span>seuil {session.passThreshold} %</span>
              </>
            )}
            {aborted && <Badge tone="coral">Abandonnée</Badge>}
            {inProgress && <Badge tone="sun">En cours</Badge>}
          </span>
        </span>

        {session.status === "FINISHED" && (
          <span className="flex shrink-0 items-baseline gap-1">
            <span className={`numeral text-2xl ${session.passed ? "text-ink" : "text-orange"}`}>
              {Math.round(session.percentage ?? 0)}
            </span>
            <span className="text-xs font-semibold text-muted">%</span>
            <span
              className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                session.passed ? "bg-turquoise/15 text-[#2f9a9d]" : "bg-orange/15 text-[#b8621f]"
              }`}
            >
              {session.passed ? "Admis" : "Échec"}
            </span>
          </span>
        )}

        <MdChevronRight size={20} className="shrink-0 text-muted" />
      </button>
    </Card>
  );
}
