/**
 * Colonne de droite du tableau de bord.
 *
 * Deux blocs empilés :
 *   1. calendrier du mois ;
 *   2. les indicateurs, sous forme de petites cartes blanches
 *      (motif Information / Success / Error / Warning).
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
  const taux = attempts > 0 ? Math.round((passed / attempts) * 100) : 0;

  return (
    <aside className="flex flex-col gap-4">
      {/* ── Calendrier ── */}
      <section className="rounded-card bg-white p-5 shadow-soft">
        <Calendar />
      </section>

      {/* ── Indicateurs ── */}
      <div className="flex flex-col gap-2.5">
        <MsgCard
          variant="info"
          icon={<MdBarChart size={13} />}
          title="Épreuves passées"
          value={attempts}
          description={
            attempts === 0 ? "Aucune épreuve terminée pour l'instant." : `${taux} % du total réussi`
          }
        />
        <MsgCard
          variant="success"
          icon={<MdCheckCircle size={13} />}
          title="Épreuves réussies"
          value={passed}
          description="Seuil de validation : 75 % par matière."
        />
        <MsgCard
          variant="warning"
          icon={<MdLightbulb size={13} />}
          title="Meilleur score"
          value={best === null ? "—" : `${best} %`}
          description={best === null ? "Passez une épreuve pour établir un record." : undefined}
        />
        <MsgCard
          variant="info"
          icon={<MdPlayArrow size={13} />}
          title="Épreuves disponibles"
          value={available}
          description="Au catalogue, prêtes à démarrer."
        />
      </div>
    </aside>
  );
}
