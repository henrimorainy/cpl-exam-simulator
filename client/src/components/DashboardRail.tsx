/**
 * Colonne de droite du tableau de bord.
 *
 * Deux blocs empilés :
 *   1. calendrier du mois ;
 *   2. les indicateurs, une carte colorée par indicateur.
 *
 * Composant présentationnel : il ne lit aucune API, tout arrive en props.
 */

import { MdBarChart, MdCheckCircle, MdLightbulb, MdPlayArrow } from "react-icons/md";
import { Calendar } from "./Calendar";
import { MsgCard } from "./MsgCard";

export interface DashboardIndicators {
  /** Épreuves terminées. */
  attempts: number;
  /** Épreuves réussies. */
  passed: number;
  /** Meilleur score en %, ou null si aucune épreuve terminée. */
  best: number | null;
  /** Épreuves disponibles au catalogue. */
  available: number;
}

export function DashboardRail({ indicators }: { indicators: DashboardIndicators }) {
  const { attempts, passed, best, available } = indicators;

  return (
    <aside className="flex flex-col gap-4">
      {/* ── Calendrier ── */}
      <section className="rounded-card bg-white p-5 shadow-soft">
        <Calendar />
      </section>

      {/* ── Indicateurs : une couleur par carte ── */}
      <div className="flex flex-col gap-2.5">
        <MsgCard
          variant="sky"
          icon={<MdBarChart size={14} />}
          title="Épreuves passées"
          description={String(attempts)}
        />
        <MsgCard
          variant="turquoise"
          icon={<MdCheckCircle size={14} />}
          title="Réussies"
          description={String(passed)}
        />
        <MsgCard
          variant="orange"
          icon={<MdLightbulb size={14} />}
          title="Meilleur score"
          description={best === null ? "—" : `${best} %`}
        />
        <MsgCard
          variant="coral"
          icon={<MdPlayArrow size={14} />}
          title="Disponibles"
          description={String(available)}
        />
      </div>
    </aside>
  );
}
