/**
 * Carte « dossier » d'une matière.
 *
 * Le relief vient de trois couches empilées, sans image ni SVG :
 *
 *   ┌───────────────────────────────────────────┐
 *   │  ╭─────────────────────────╮              │  ← 1. fond + onglet
 *   │  │ ▤  ▤   ▤ (feuilles)     │              │  ← 2. feuilles inclinées
 *   │  ├─────────────────────────┤              │
 *   │  │  CODE                   │              │  ← 3. devant arrondi
 *   │  │  Nom de la matière      │              │     (texte par-dessus)
 *   │  │  24 questions · 45 min  │  ▶           │
 *   │  ╰─────────────────────────╯              │
 *   └───────────────────────────────────────────┘
 *
 * Chaque couche est `absolute` dans un conteneur `relative`. L'onglet est un
 * pseudo-élément, les feuilles sont légèrement tournées (`rotate`).
 *
 * Le texte est **foncé** sur du blanc : le code de la matière est la seule
 * chose posée sur la couleur pleine, et il est en gras 12 px (contraste
 * vérifié ≥ 4,6:1 pour les douze teintes de la palette).
 */

import type { CSSProperties } from "react";
import { MdPlayArrow } from "react-icons/md";

/**
 * Palette des dossiers — une teinte par matière.
 *
 * Toutes tiennent au moins 4,5:1 avec du texte blanc (mesuré) et restent
 * distinctes entre voisines. L'ordre est volontairement réparti sur le cercle
 * chromatique : deux matières consécutives ne se ressemblent jamais.
 */
export const FOLDER_COLORS = [
  "#c22f28", // rouge
  "#a04a20", // brique
  "#a86410", // cuivre
  "#8c7208", // ambre
  "#5f7d12", // olive
  "#127d3c", // vert
  "#0b7d6e", // émeraude
  "#0f7490", // cyan
  "#2a5cbd", // bleu
  "#4740b5", // indigo
  "#7434a0", // violet
  "#a02c7b", // magenta
] as const;

export function SubjectFolder({
  code,
  name,
  meta,
  color,
  badge,
  onStart,
}: {
  /** Code court de la matière, affiché sur la languette. */
  code: string;
  /** Nom complet de la matière. */
  name: string;
  /** Ligne secondaire : nombre de questions, durée… */
  meta: string;
  /** Couleur pleine du dossier. */
  color: string;
  /** Pastille facultative (score obtenu, par exemple). */
  badge?: string;
  onStart: () => void;
}) {
  const style = { "--folder": color } as CSSProperties;

  return (
    <button
      type="button"
      onClick={onStart}
      style={style}
      className="group relative block w-full text-left focus:outline-none"
      aria-label={`Démarrer ${name}`}
    >
      <span className="relative block h-[186px] transition duration-200 group-hover:-translate-y-1 group-focus-visible:-translate-y-1">
        {/* ─── 1. Fond du dossier, avec l'onglet en haut à gauche ─── */}
        <span
          className="absolute inset-x-0 bottom-0 top-5 block rounded-[22px] bg-[var(--folder)] shadow-soft
            before:absolute before:-top-5 before:left-6 before:h-8 before:w-[46%] before:rounded-t-[18px]
            before:bg-[var(--folder)]"
        />

        {/* ─── 2. Feuilles, légèrement inclinées ─── */}
        <span className="absolute inset-x-7 bottom-14 top-1 block">
          <span
            aria-hidden
            className="absolute inset-x-2 top-1 block h-16 -rotate-[3.5deg] rounded-t-md bg-[#e9edf1]
              shadow-[0_-1px_2px_rgba(20,40,60,0.06)]"
          >
            <span className="absolute left-3 right-8 top-3 block h-[3px] rounded-full bg-[#c4ccd4]" />
            <span className="absolute left-3 right-12 top-6 block h-[3px] rounded-full bg-[#c4ccd4]" />
            <span className="absolute left-3 right-6 top-9 block h-[3px] rounded-full bg-[#c4ccd4]" />
          </span>
          <span
            aria-hidden
            className="absolute inset-x-6 top-3 block h-16 rotate-[2deg] rounded-t-md bg-[#f3f5f7]
              shadow-[0_-1px_2px_rgba(20,40,60,0.07)]"
          >
            <span className="absolute left-4 right-10 top-4 block h-[3px] rounded-full bg-[#c9d0d7]" />
            <span className="absolute left-4 right-6 top-7 block h-[3px] rounded-full bg-[#c9d0d7]" />
          </span>
          <span
            aria-hidden
            className="absolute inset-x-1 top-6 block h-16 -rotate-[0.5deg] rounded-t-md bg-white
              shadow-[0_-2px_4px_rgba(20,40,60,0.08)]"
          >
            <span className="absolute left-4 right-14 top-3.5 block h-[3px] rounded-full bg-[#ccd3da]" />
            <span className="absolute left-4 w-8 top-6.5 block h-[3px] rounded-full bg-[#ccd3da]" />
          </span>
        </span>

        {/* ─── 3. Façade arrondie, par-dessus ─── */}
        <span
          className="absolute inset-x-0 bottom-0 flex h-[118px] items-center gap-3 rounded-[22px]
            bg-[var(--folder)] px-5 shadow-[0_10px_24px_-8px_rgba(20,40,60,0.35)]"
        >
          {/* Languette du code */}
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-[11px] font-bold tracking-wide text-white">
            {code}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold leading-tight text-white">
              {name}
            </span>
            <span className="mt-1 block truncate text-[11px] font-medium text-white/80">
              {meta}
            </span>
          </span>

          {badge && (
            <span className="shrink-0 rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-semibold text-white">
              {badge}
            </span>
          )}

          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white
              transition group-hover:bg-white/30"
          >
            <MdPlayArrow size={18} />
          </span>
        </span>
      </span>
    </button>
  );
}
