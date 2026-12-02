/**
 * Petite carte d'information — déclinaison du motif « Information / Error /
 * Success » : une pastille colorée à gauche, un titre, un texte, une action
 * facultative.
 *
 * Les valeurs viennent du thème (`index.css`), pas de constantes en dur :
 * changer une couleur du thème suffit à mettre les cartes à jour.
 */

import type { ReactNode } from "react";

type Variante = "info" | "success" | "error" | "warning";

const STYLES: Record<
  Variante,
  { icone: string; pastille: string; titre: string; action: string }
> = {
  info: {
    icone: "text-sky",
    pastille: "bg-sky",
    titre: "text-ink",
    action: "text-sky",
  },
  success: {
    icone: "text-turquoise",
    pastille: "bg-turquoise",
    titre: "text-ink",
    action: "text-turquoise",
  },
  error: {
    icone: "text-coral",
    pastille: "bg-coral",
    titre: "text-ink",
    action: "text-coral",
  },
  warning: {
    icone: "text-orange",
    pastille: "bg-orange",
    titre: "text-ink",
    action: "text-orange",
  },
};

export function MsgCard({
  variant = "info",
  icon,
  title,
  value,
  description,
  action,
}: {
  variant?: Variante;
  /** Pictogramme affiché dans la pastille. */
  icon?: ReactNode;
  title: string;
  /** Chiffre mis en avant, à la place du simple titre si fourni. */
  value?: string | number;
  description?: string;
  action?: ReactNode;
}) {
  const s = STYLES[variant];

  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-soft">
      <div className="flex items-start gap-2.5">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${s.pastille}/12 ${s.icone}`}
          aria-hidden
        >
          {icon}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`text-[13px] font-semibold ${s.titre}`}>{title}</span>
            {value !== undefined && (
              <span className="numeral shrink-0 text-xl leading-none text-ink">{value}</span>
            )}
          </div>
          {description && (
            <p className="mt-0.5 text-[11px] leading-snug text-muted">{description}</p>
          )}
          {action && <div className={`mt-1.5 text-[11px] font-semibold ${s.action}`}>{action}</div>}
        </div>
      </div>
    </div>
  );
}
