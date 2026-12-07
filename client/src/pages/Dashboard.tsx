/**
 * Tableau de bord du candidat.
 *
 * Reproduction de la maquette validée par l'utilisateur :
 *
 *   ┌──────────────────────────────────────────┬──────────────┐
 *   │ Bannière (Bonjour, préparation, prochaine)│              │
 *   ├──────────────────────────────────────────┤  Objectif    │
 *   │ 4 indicateurs                            │  de la       │
 *   ├──────────────────────────────────────────┤  semaine     │
 *   │ Mes matières (filtres + dossiers)        │  Prochaine   │
 *   │                                          │  étape       │
 *   └──────────────────────────────────────────┴──────────────┘
 *
 * La colonne de droite n'apparaît qu'à partir de 1280 px ; en dessous, les
 * deux blocs passent sous la grille.
 *
 * Les données proviennent de /api/papers et /api/sessions. Ce qui n'existe
 * pas encore en base (progression, planning, objectif) est simulé dans
 * `donnees.ts`, clairement marqué DEMO.
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Page, Spinner } from "../components/ui";
import { api } from "../lib/api";
import type { Paper, SessionSummary } from "../lib/types";
import { useAuth } from "../store/auth";
import { Banniere } from "./dashboard/Banniere";
import { Indicateurs } from "./dashboard/Indicateurs";
import { MesMatieres } from "./dashboard/MesMatieres";
import { ObjectifSemaine } from "./dashboard/ObjectifSemaine";
import {
  DETAILS,
  DERNIERE_SESSION,
  MOYENNE,
  OBJECTIF,
  OBJECTIFS,
  OBJECTIFS_FAITS,
  PREPARATION,
  PREPARATION_DELTA,
  PROCHAINE,
  REVISION_DELTA,
  REVISION_SEMAINE,
  type Matiere,
} from "./dashboard/donnees";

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
      .then(([papers, sessions]) => setData({ papers: papers.papers, sessions: sessions.sessions }))
      .catch((err: Error) => setError(err.message));
  }, []);

  /** Matières réelles (/api/papers) enrichies des métadonnées d'affichage. */
  const matieres: Matiere[] = useMemo(() => {
    if (!data) return [];
    return data.papers
      .filter((p) => p.mode === "SIMPLE")
      .map((p) => {
        const code = p.subjects[0]?.code ?? p.code;
        const d = DETAILS[code];
        return {
          code,
          label: d?.label ?? (p.subjects[0]?.name ?? p.name),
          nom: p.subjects[0]?.name ?? p.name,
          fiches: p.questionCount,
          statut: d?.statut ?? "En cours",
          echeance: d?.echeance ?? "À planifier",
        };
      });
  }, [data]);

  if (error) {
    return (
      <Page>
        <Card className="border-l-4 border-coral">{error}</Card>
      </Page>
    );
  }
  if (!data) return <Spinner label="Chargement de votre tableau de bord…" />;

  const finished = data.sessions.filter((s) => s.status === "FINISHED");
  const solides = matieres.filter((m) => m.statut === "Solide").length;

  return (
    <Page>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <Banniere
            prenom={user?.firstName ?? ""}
            preparation={PREPARATION}
            delta={PREPARATION_DELTA}
            prochaine={PROCHAINE}
            onContinue={() => navigate("/epreuves")}
            onPlanning={() => navigate("/epreuves")}
          />

          <Indicateurs
            matieresTotal={matieres.length}
            matieresValidees={solides}
            preparation={PREPARATION}
            preparationDelta={PREPARATION_DELTA}
            moyenne={MOYENNE}
            objectif={OBJECTIF}
            derniereSession={DERNIERE_SESSION}
            sessionsCount={finished.length}
            revisionSemaine={REVISION_SEMAINE}
            revisionDelta={REVISION_DELTA}
          />

          <MesMatieres
            matieres={matieres}
            onOpen={() => navigate("/epreuves")}
          />
        </div>

        <div className="xl:sticky xl:top-5">
          <ObjectifSemaine
            objectives={OBJECTIFS}
            done={OBJECTIFS_FAITS}
            next={PROCHAINE}
            onPrepare={() => navigate("/epreuves")}
          />
        </div>
      </div>
    </Page>
  );
}
