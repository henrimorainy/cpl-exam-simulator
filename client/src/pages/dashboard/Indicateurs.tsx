/**
 * Bandeau des quatre indicateurs, sous la bannière.
 *
 *   ┌──────────────┬──────────────┬──────────────┬──────────────┐
 *   │ 3/11         │ 65 %         │ 14,3 / 20    │ 12 oct. 2026 │
 *   │ validées     │ globale      │ Moyenne      │ 7 épreuves   │
 *   │ +2 ce mois   │ +6 pts   ∿∿  │ Objectif 15  │ Sessions     │
 *   └──────────────┴──────────────┴──────────────┴──────────────┘
 *
 * Chaque tuile : une valeur, un libellé, une ligne de contexte, et pour
 * certaines une micro-courbe (`Sparkline`) ou une jauge.
 */

import { MdArrowForward, MdCheckCircle } from "react-icons/md";

/** Micro-courbe décorative. Purement visuelle : aucune donnée réelle. */
function Sparkline({ values, tone }: { values: number[]; tone: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 26 - ((v - min) / span) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="h-6 w-16" aria-hidden>
      <polyline
        points={points}
        fill="none"
        stroke={tone}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Barre({ value, tone }: { value: number; tone: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-line">
      <span
        className="block h-full rounded-full"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: tone }}
      />
    </span>
  );
}

/** Tuile d'indicateur. */
function Tuile({
  valeur,
  sur,
  libelle,
  note,
  visuel,
}: {
  valeur: string;
  sur?: string;
  libelle: string;
  note?: string;
  visuel?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between rounded-card bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="numeral text-[2rem] leading-none text-ink">
          {valeur}
          {sur && <span className="ml-0.5 text-base font-normal text-muted">{sur}</span>}
        </div>
        {visuel}
      </div>
      <div className="mt-3">
        <div className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{libelle}</div>
        {note && <div className="mt-1 text-[11px] font-medium text-muted/80">{note}</div>}
      </div>
    </div>
  );
}

export function Indicateurs({
  matieresTotal,
  matieresValidees,
  preparation,
  preparationDelta,
  moyenne,
  objectif,
  derniereSession,
  sessionsCount,
  revisionSemaine,
  revisionDelta,
}: {
  matieresTotal: number;
  matieresValidees: number;
  preparation: number;
  preparationDelta: number;
  moyenne: number;
  objectif: number;
  derniereSession: string;
  sessionsCount: number;
  revisionSemaine: string;
  revisionDelta: number;
}) {
  const pctValidees = matieresTotal ? Math.round((matieresValidees / matieresTotal) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tuile
        valeur={`${matieresValidees}/${matieresTotal}`}
        libelle="validées"
        note={`+${revisionDelta} ce mois`}
        visuel={
          <Barre value={pctValidees} tone="var(--color-turquoise)" />
        }
      />

      <Tuile
        valeur={String(preparation)}
        sur="%"
        libelle="globale"
        note={`+${preparationDelta} pts`}
        visuel={<Sparkline values={[30, 38, 35, 48, 52, 60, preparation]} tone="#2f9fc9" />}
      />

      <Tuile
        valeur={String(moyenne).replace(".", ",")}
        sur=" / 20"
        libelle="Moyenne"
        note={`Objectif ${objectif}`}
        visuel={
          <span className="flex items-center gap-1 text-[11px] font-semibold text-turquoise">
            <MdCheckCircle size={14} />
            +1,2
          </span>
        }
      />

      <Tuile
        valeur={derniereSession}
        libelle="Sessions"
        note={`${sessionsCount} épreuves`}
        visuel={
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-canvas text-muted">
            <MdArrowForward size={14} />
          </span>
        }
      />

      <p className="col-span-2 -mt-1 flex items-center gap-1.5 px-1 text-[11px] text-muted lg:col-span-4">
        <span className="h-1 w-1 rounded-full bg-turquoise" />
        {revisionSemaine} de révision cette semaine
      </p>
    </div>
  );
}
