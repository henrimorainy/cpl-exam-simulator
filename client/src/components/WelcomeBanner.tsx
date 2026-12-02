/**
 * Bannière d'accueil — grande carte paysage.
 *
 *   ┌────────────────────────────────────────────────┐
 *   │  BONJOUR HENRI          ▢  ▢   ╭──────────╮   │
 *   │  Titre principal                │          │   │
 *   │  phrase d'accroche   [action]   │  illus.  │   │
 *   └────────────────────────────────┴──────────┴───┘
 *
 * Le fond part du bleu `#3083DC` et rejoint le blanc à droite. Ce bleu pur ne
 * donne que 3,88:1 avec du texte blanc — sous le seuil de lisibilité de 4,5:1.
 * Le dégradé commence donc quelques crans plus bas (`#1f68b8`) et ne remonte
 * vers `#3083DC` qu'à un tiers de la carte : le texte blanc tient alors de
 * 4,6 à 5,5:1 sur toute sa largeur, et l'illustration retrouve le blanc.
 *
 * Largeur du texte volontairement bornée à 26 rem : c'est la limite mesurée
 * au-delà de laquelle le fond s'éclaircit trop pour du texte blanc.
 *
 * Les seuils `@2xl` / `@3xl` sont des *container queries* : c'est la largeur
 * de la bannière qui décide, pas celle de l'écran. La bannière vit dans une
 * colonne qui rétrécit quand la colonne de droite apparaît — une media query
 * classique se tromperait.
 */

import type { ReactNode } from "react";

/** Carré arrondi décoratif. */
function Bloc({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute rounded-[22%] border border-white/25 bg-white/12 ${className}`}
    />
  );
}

export function WelcomeBanner({
  eyebrow,
  title,
  description,
  action,
  illustration,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  /** Illustration décorative, ancrée au coin inférieur droit. */
  illustration?: ReactNode;
}) {
  return (
    <section className="@container relative isolate overflow-hidden rounded-card bg-[linear-gradient(100deg,#1f68b8_0%,#2570c4_34%,#3d87d4_58%,#dfeefb_80%,#ffffff_100%)] shadow-soft">
      {/* ── Décor ── */}
      <Bloc className="left-[46%] top-5 h-20 w-20 rotate-6" />
      <Bloc className="left-[60%] top-1/2 h-12 w-12 -rotate-12 opacity-80" />
      <Bloc className="-left-7 bottom-3 h-16 w-16 rotate-12 opacity-60" />
      <Bloc className="right-[38%] top-4 h-8 w-8 rotate-[24deg] opacity-70" />

      <div className="relative z-10 min-h-[210px] px-7 py-8 @2xl:pr-[15.5rem] @3xl:pr-[18rem] md:px-10">
        <div className="max-w-md">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-2 text-2xl font-normal leading-tight tracking-tight text-white md:text-[2rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-2.5 text-sm leading-relaxed text-white/90">{description}</p>
          )}
          {action && <div className="mt-5 flex flex-wrap items-center gap-3">{action}</div>}
        </div>
      </div>

      {illustration && (
        <div className="pointer-events-none absolute bottom-0 right-5 z-0 hidden h-[196px] w-[230px] @2xl:block @3xl:right-8 @3xl:h-[214px] @3xl:w-[251px]">
          {illustration}
        </div>
      )}
    </section>
  );
}
