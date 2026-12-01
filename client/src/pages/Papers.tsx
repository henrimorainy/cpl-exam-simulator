/**
 * Catalogue des épreuves et démarrage d'une session.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdGroups, MdPlayArrow, MdSchool } from "react-icons/md";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PageTitle,
  Spinner,
  type Tone,
} from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { Paper } from "../lib/types";

const TONES: Tone[] = ["turquoise", "sun", "orange", "coral", "navy", "sky"];

export function PapersPage() {
  const navigate = useNavigate();
  const [papers, setPapers] = useState<Paper[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<number | null>(null);

  useEffect(() => {
    api
      .get<{ papers: Paper[] }>("/papers")
      .then((r) => setPapers(r.papers))
      .catch((err: Error) => setError(err.message));
  }, []);

  async function start(paper: Paper) {
    setStarting(paper.id);
    setError(null);
    try {
      const { session } = await api.post<{ session: { id: string } }>("/sessions", {
        paperId: paper.id,
      });
      navigate(`/examen/${session.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de démarrer l'épreuve.");
      setStarting(null);
    }
  }

  if (error && !papers) return <Page><Card>{error}</Card></Page>;
  if (!papers) return <Spinner label="Chargement des épreuves…" />;

  const simple = papers.filter((p) => p.mode === "SIMPLE");
  const grouped = papers.filter((p) => p.mode === "GROUPEE");

  return (
    <Page width="max-w-5xl">
      <PageTitle
        title="Épreuves"
        subtitle="Une matière par épreuve, ou une épreuve groupée sous un seuil commun."
      />

      {error && (
        <p className="mb-5 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">
          {error}
        </p>
      )}

      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        Épreuves par matière
      </h2>
      <div className="mb-8 grid gap-3 md:grid-cols-2">
        {simple.map((paper, index) => (
          <PaperCard
            key={paper.id}
            paper={paper}
            tone={TONES[index % TONES.length]}
            starting={starting === paper.id}
            onStart={() => start(paper)}
          />
        ))}
      </div>

      {grouped.length > 0 && (
        <>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Épreuves groupées
          </h2>
          <div className="grid gap-3">
            {grouped.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                tone="navy"
                grouped
                starting={starting === paper.id}
                onStart={() => start(paper)}
              />
            ))}
          </div>
        </>
      )}

      {!papers.length && (
        <EmptyState
          icon={<MdSchool size={28} />}
          title="Aucune épreuve disponible"
          description="L'administrateur doit configurer des épreuves et importer la banque de questions."
        />
      )}
    </Page>
  );
}

function PaperCard({
  paper,
  tone,
  grouped = false,
  starting,
  onStart,
}: {
  paper: Paper;
  tone: Tone;
  grouped?: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const subject = paper.subjects[0];
  const multiplier = Math.round((paper.questionCount / (grouped ? paper.subjectCount : 1)) || 0);

  return (
    <Card as="div" className="flex flex-col gap-4">
      <div className="flex items-start gap-3.5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: `var(--color-${tone})` }}
        >
          {grouped ? <MdGroups size={22} /> : <MdSchool size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug text-ink">
            {grouped ? paper.name : (subject?.name ?? paper.name)}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone={tone}>
              {paper.questionCount} questions
            </Badge>
            <Badge tone="navy">{paper.durationMinutes} min</Badge>
            {grouped && <Badge tone="sun">{multiplier} matières</Badge>}
          </div>
        </div>
      </div>

      {paper.description && <p className="text-xs leading-relaxed text-muted">{paper.description}</p>}

      <Button onClick={onStart} disabled={starting} full variant={grouped ? "primary" : "secondary"}>
        <MdPlayArrow size={18} />
        {starting ? "Démarrage…" : "Commencer"}
      </Button>
    </Card>
  );
}
