/**
 * Tableau de bord du candidat : indicateurs, progression par matière,
 * reprise d'une session en cours.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdPlayArrow, MdTimer } from "react-icons/md";
import {
  Button,
  Card,
  Page,
  SectionLabel,
  Spinner,
} from "../components/ui";
import { DashboardRail } from "../components/DashboardRail";
import { FOLDER_COLORS, SubjectFolder } from "../components/SubjectFolder";
import { WelcomeBanner } from "../components/WelcomeBanner";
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

  const indicators = {
    attempts: finished.length,
    passed: passed.length,
    best: finished.length ? Math.round(bestPercentage) : null,
    available: data.papers.length,
  };

  return (
    <Page>
      {/* Bannière + colonne de droite : la grille place la colonne à droite
          dès 1280 px, et l'empile en dessous sur écran plus étroit. */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start">
        <div className="min-w-0">
          <WelcomeBanner
            eyebrow={`Bonjour ${user?.firstName ?? ""}`}
            title="Prêt pour l'examen théorique CPL ?"
            description="Reprenez là où vous en étiez, jusqu'au seuil de 75 %."
            action={
              <Button onClick={() => navigate("/epreuves")}>
                <MdPlayArrow size={18} />
                Nouvelle épreuve
              </Button>
            }
            illustration={
              <img
                src="/illustrations/candidat-ecrit.png"
                alt=""
                aria-hidden
                className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_28px_rgba(20,80,122,0.18)]"
              />
            }
          />

          {inProgress && (
            <Card className="mt-6 border-l-4 border-sun">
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

          <div className="mt-8">
            <SectionLabel>Matières du programme</SectionLabel>
            <div className="grid gap-3 md:grid-cols-2">
              {simplePapers.map((paper, index) => {
                const subject = paper.subjects[0];
                const best = bestBySubject.get(subject?.code ?? "");
                return (
                  <SubjectFolder
                    key={paper.id}
                    code={subject?.code ?? paper.code}
                    name={subject?.name ?? paper.name}
                    meta={`${paper.questionCount} questions · ${paper.durationMinutes} min`}
                    color={FOLDER_COLORS[index % FOLDER_COLORS.length]}
                    badge={best ? `${best.percentage} %` : undefined}
                    onStart={() => navigate(`/epreuves/${paper.id}`)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <DashboardRail indicators={indicators} />
      </div>
    </Page>
  );
}

