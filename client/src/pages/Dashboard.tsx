/**
 * Tableau de bord du candidat : indicateurs, progression par matière,
 * reprise d'une session en cours.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdBarChart, MdLightbulb, MdPlayArrow, MdTimer } from "react-icons/md";
import {
  Badge,
  Button,
  Card,
  Page,
  PageTitle,
  SectionLabel,
  Spinner,
  Stat,
  type Tone,
} from "../components/ui";
import { api } from "../lib/api";
import type { Paper, SessionSummary, SubjectResult } from "../lib/types";
import { useAuth } from "../store/auth";

interface DashboardData {
  papers: Paper[];
  sessions: SessionSummary[];
}

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ papers: Paper[] }>("/papers"),
      api.get<{ sessions: SessionSummary[] }>("/sessions"),
    ])
      .then(([papers, sessions]) =>
        setData({ papers: papers.papers, sessions: sessions.sessions })
      )
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <Page>
        <Card className="border-l-4 border-coral">{error}</Card>
      </Page>
    );
  }
  if (!data) return <Spinner label="Chargement de votre tableau de bord…" />;

  const finished = data.sessions.filter((s) => s.status === "FINISHED");
  const inProgress = data.sessions.find((s) => s.status === "IN_PROGRESS");
  const passed = finished.filter((s) => s.passed);
  const bestPercentage = finished.reduce((max, s) => Math.max(max, s.percentage ?? 0), 0);

  // Meilleur résultat par matière (pour la carte de progression)
  const bestBySubject = new Map<string, SubjectResult>();
  const simplePapers = data.papers.filter((p) => p.mode === "SIMPLE");

  return (
    <Page width="max-w-5xl">
      <PageTitle
        title={`Bonjour ${user?.firstName ?? ""}`}
        subtitle="Votre préparation à l'examen théorique CPL."
        action={
          <Button onClick={() => navigate("/epreuves")}>
            <MdPlayArrow size={18} />
            Nouvelle épreuve
          </Button>
        }
      />

      {inProgress && (
        <Card className="mb-6 border-l-4 border-sun">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sun/20 text-[#b8860b]">
                <MdTimer size={22} />
              </span>
              <div>
                <div className="text-sm font-semibold text-ink">Session en cours</div>
                <div className="text-sm text-muted">
                  {inProgress.paper?.name} — {inProgress.totalQuestions} questions
                </div>
              </div>
            </div>
            <Button onClick={() => navigate(`/examen/${inProgress.id}`)}>Reprendre</Button>
          </div>
        </Card>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Épreuves passées"
          value={finished.length}
          tone="navy"
          icon={<MdBarChart size={20} />}
        />
        <Stat
          label="Épreuves réussies"
          value={passed.length}
          tone="turquoise"
          icon={<MdLightbulb size={20} />}
        />
        <Stat
          label="Meilleur score"
          value={finished.length ? Math.round(bestPercentage) : "—"}
          unit={finished.length ? "%" : undefined}
          tone="sun"
          icon={<MdBarChart size={20} />}
        />
        <Stat
          label="Épreuves disponibles"
          value={data.papers.length}
          tone="sky"
          icon={<MdPlayArrow size={20} />}
        />
      </div>

      <SectionLabel>Matières du programme</SectionLabel>
      <div className="grid gap-3 md:grid-cols-2">
        {simplePapers.map((paper, index) => {
          const subject = paper.subjects[0];
          const best = bestBySubject.get(subject?.code ?? "");
          return (
            <SubjectRow
              key={paper.id}
              paper={paper}
              index={index}
              best={best}
              onStart={() => navigate(`/epreuves/${paper.id}`)}
            />
          );
        })}
      </div>
    </Page>
  );
}

const TONES: Tone[] = ["turquoise", "sun", "orange", "coral", "navy", "sky"];

function SubjectRow({
  paper,
  index,
  best,
  onStart,
}: {
  paper: Paper;
  index: number;
  best?: SubjectResult;
  onStart: () => void;
}) {
  const subject = paper.subjects[0];
  const tone = TONES[index % TONES.length];

  return (
    <Card as="div" className="group flex items-center gap-4 transition hover:shadow-soft-lg">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white bg-${tone}`}
        style={{ backgroundColor: `var(--color-${tone})` }}
      >
        {subject?.code ?? paper.code}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-ink">{subject?.name ?? paper.name}</div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          <span>{paper.questionCount} questions</span>
          <span aria-hidden>·</span>
          <span>{paper.durationMinutes} min</span>
          {best && (
            <>
              <span aria-hidden>·</span>
              <Badge tone={best.passed ? "turquoise" : "sun"}>{best.percentage} %</Badge>
            </>
          )}
        </div>
      </div>

      <Button variant="ghost" size="sm" onClick={onStart} aria-label={`Démarrer ${subject?.name}`}>
        <MdPlayArrow size={20} />
      </Button>
    </Card>
  );
}
