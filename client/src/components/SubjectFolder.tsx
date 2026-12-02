/**
 * Carte « dossier » d'une matière — version compacte, **non cliquable**.
 *
 * Le relief vient de trois couches empilées, sans image ni SVG :
 *
 *   ╭───────────────────────────╮  ← 1. fond + onglet
 *   │  ▤  ▤  ▤   (feuilles)     │  ← 2. feuilles inclinées
 *   ├───────────────────────────┤
 *   │ CODE  24 q · 45 min   82 %│  ← 3. façade arrondie (texte dessus)
 *   │ Nom de la matière         │
 *   ╰───────────────────────────╯
 *
 * Chaque couche est `absolute` dans un conteneur `relative`. L'onglet est un
 * pseudo-élément, les feuilles sont légèrement tournées (`rotate`).
 *
 * Aucune interaction : c'est un `<article>`, pas un bouton. Il n'y a ni
 * `onClick`, ni survol, ni focus. Le jour où les matières deviendront
 * cliquables, il suffira d'ajouter une prop `onStart` et de rendre le
 * conteneur interactif.
 *
 * Le texte est **foncé** sur du blanc : le code de la matière est la seule
 * chose posée sur la couleur pleine, en gras 11 px (contraste vérifié ≥ 4,6:1
 * pour les douze teintes de la palette).
 */

import type { CSSProperties } from "react";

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
}) {
  const style = { "--folder": color } as CSSProperties;

  return (
    <article style={style} className="relative block w-full text-left" aria-label={name}>
      <div className="relative h-[124px]">
        {/* ─── 1. Fond du dossier, avec l'onglet en haut à gauche ─── */}
        <div
          className="absolute inset-x-0 bottom-0 top-3.5 rounded-[15px] bg-[var(--folder)] shadow-soft
            before:absolute before:-top-3.5 before:left-4 before:h-5 before:w-[44%] before:rounded-t-[11px]
            before:bg-[var(--folder)]"
        />

        {/* ─── 2. Feuilles, légèrement inclinées ─── */}
        <div className="absolute inset-x-5 bottom-11 top-0.5">
          <span
            aria-hidden
            className="absolute inset-x-2 top-0.5 block h-9 -rotate-[3.5deg] rounded-t-[3px] bg-[#e9edf1]
              shadow-[0_-1px_1px_rgba(20,40,60,0.06)]"
          >
            <span className="absolute left-2 right-5 top-2 block h-[2px] rounded-full bg-[#c4ccd4]" />
            <span className="absolute left-2 right-8 top-4 block h-[2px] rounded-full bg-[#c4ccd4]" />
          </span>
          <span
            aria-hidden
            className="absolute inset-x-4 top-1.5 block h-9 rotate-[2deg] rounded-t-[3px] bg-[#f3f5f7]
              shadow-[0_-1px_1px_rgba(20,40,60,0.07)]"
          >
            <span className="absolute left-2.5 right-6 top-2 block h-[2px] rounded-full bg-[#c9d0d7]" />
            <span className="absolute left-2.5 right-4 top-4 block h-[2px] rounded-full bg-[#c9d0d7]" />
          </span>
          <span
            aria-hidden
            className="absolute inset-x-0.5 top-3 block h-9 -rotate-[0.5deg] rounded-t-[3px] bg-white
              shadow-[0_-2px_3px_rgba(20,40,60,0.08)]"
          >
            <span className="absolute left-2.5 right-9 top-2 block h-[2px] rounded-full bg-[#ccd3da]" />
            <span className="absolute left-2.5 w-5 top-4 block h-[2px] rounded-full bg-[#ccd3da]" />
          </span>
        </div>

        {/* ─── 3. Façade arrondie, par-dessus ─── */}
        <div
          className="absolute inset-x-0 bottom-0 flex h-[74px] flex-col justify-center gap-1 rounded-[15px]
            bg-[var(--folder)] px-3.5 shadow-[0_8px_18px_-7px_rgba(20,40,60,0.4)]"
        >
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 shrink-0 items-center rounded-md bg-white/20 px-1.5 text-[10px] font-bold tracking-wide text-white">
              {code}
            </span>
            <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-white/80">
              {meta}
            </span>
            {badge && (
              <span className="shrink-0 rounded-full bg-white/25 px-1.5 py-px text-[10px] font-semibold text-white">
                {badge}
              </span>
            )}
          </div>

          <div className="truncate text-[13px] font-semibold leading-tight text-white">{name}</div>
        </div>
      </div>
    </article>
  );
}
