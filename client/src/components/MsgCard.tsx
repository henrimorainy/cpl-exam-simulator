/**
 * Petite carte d'information — motif « Information / Success / Error /
 * Warning », revisité en version colorée : fond teinté, liseré à gauche,
 * pastille pleine et libellé dans la couleur de la carte.
 *
 * Quatre variantes, quatre couleurs distinctes du thème :
 *
 *   bleu    (sky)        information
 *   turquoise            réussite
 *   orange               attention
 *   corail   (coral)     alerte
 *
 * Les couleurs viennent de `index.css` (`@theme`) via `var(--color-…)` :
 * changer une teinte du thème met les cartes à jour partout.
 */

import type { ReactNode } from "react";

type Variante = "sky" | "turquoise" | "orange" | "coral";

/**
 * `text` : couleur du libellé et du chiffre.
 * `bg`   : fond de la carte, très dilué pour ne pas gêner la lecture.
 * `ring` : liseré à gauche, couleur pleine.
 * `pill` : pastille du pictogramme.
 */
const STYLES: Record<Variante, { text: string; bg: string; ring: string; pill: string }> = {
  // `--color-…` en style inline : les fractions d'opacité de Tailwind ne
  // s'appliquent pas aux couleurs déclarées en variables CSS.
  sky: {
    text: "color-mix(in srgb, var(--color-sky) 68%, #0b3a52)",
    bg: "color-mix(in srgb, var(--color-sky) 7%, white)",
    ring: "var(--color-sky)",
    pill: "color-mix(in srgb, var(--color-sky) 16%, white)",
  },
  turquoise: {
    text: "color-mix(in srgb, var(--color-turquoise) 72%, #0d3f42)",
    bg: "color-mix(in srgb, var(--color-turquoise) 9%, white)",
    ring: "var(--color-turquoise)",
    pill: "color-mix(in srgb, var(--color-turquoise) 22%, white)",
  },
  orange: {
    text: "color-mix(in srgb, var(--color-orange) 78%, #5a2c05)",
    bg: "color-mix(in srgb, var(--color-orange) 8%, white)",
    ring: "var(--color-orange)",
    pill: "color-mix(in srgb, var(--color-orange) 18%, white)",
  },
  coral: {
    text: "color-mix(in srgb, var(--color-coral) 82%, #521a12)",
    bg: "color-mix(in srgb, var(--color-coral) 7%, white)",
    ring: "var(--color-coral)",
    pill: "color-mix(in srgb, var(--color-coral) 16%, white)",
  },
};

export function MsgCard({
  variant,
  icon,
  title,
  description,
}: {
  variant: Variante;
  /** Pictogramme affiché dans la pastille. */
  icon?: ReactNode;
  title: string;
  description?: string;
}) {
  const s = STYLES[variant];

  return (
    <div
      className="relative overflow-hidden rounded-2xl py-3 pl-4 pr-3.5 shadow-soft"
      style={{ backgroundColor: s.bg }}
    >
      {/* Liseré de gauche, dans la couleur pleine de la carte. */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: s.ring }}
      />

      <div className="flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: s.pill, color: s.text }}
          aria-hidden
        >
          {icon}
        </span>

        <span className="min-w-0 flex-1 text-[13px] font-semibold leading-tight" style={{ color: s.text }}>
          {title}
        </span>

        {description && (
          <span className="shrink-0 text-[11px] font-medium text-muted">{description}</span>
        )}
      </div>
    </div>
  );
}
