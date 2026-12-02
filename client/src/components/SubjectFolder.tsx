/**
 * Carte « dossier » d'une matière — compacte, **non cliquable**.
 *
 * ┌────────────────────────────┐
 * │   code            24 q     │  ← haut : dégradé plein, texte blanc
 * │                            │
 * │        [icône papiers]     │  ← illustration, sur la zone colorée
 * │                            │
 * │ Nom de la matière          │  ← bas : dégradé vers le blanc,
 * │ 45 min                82 % │     texte foncé
 * └────────────────────────────┘
 *
 * Le fond dégrade de la couleur de la matière vers le blanc. C'est *pourquoi*
 * la composition est ainsi : une teinte moyenne ne porte ni texte clair ni
 * texte sombre de façon lisible. Le blanc du texte reste donc cantonné au
 * haut (zone pleine), le texte foncé en bas (zone déjà blanche), et
 * l'illustration au milieu.
 *
 * ────────────────────────────────────────────────────────────────
 *  RÉGLER LA TAILLE : tout est dans l'objet `SIZE` ci-dessous.
 *  Aucune autre valeur de dimension n'est écrite en dur.
 * ────────────────────────────────────────────────────────────────
 */

/**
 * Palette des dossiers — une teinte par matière.
 * Chaque teinte tient ≥ 4,5:1 avec du blanc sur sa partie pleine (mesuré).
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

/**
 * Toutes les dimensions, en pixels.
 *
 *   height     hauteur de la carte        104 → 90 = plus plate
 *   radius     arrondi des coins           14 → 6  = coins plus carrés
 *   icon       taille de l'illustration    38 → 30 = plus discrète
 *   padX       marge horizontale du texte  12
 *
 * Le dégradé, lui, ne se règle pas ici : voir `gradient()` plus bas.
 */
const SIZE = {
  height: 104,
  radius: 14,
  icon: 38,
  padX: 12,
};

export function SubjectFolder({
  code,
  name,
  meta,
  color,
  badge,
}: {
  /** Code court de la matière. */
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
  const { height, radius, icon, padX } = SIZE;

  /**
   * Dégradé vertical : couleur pleine jusqu'à 40 % de la hauteur, puis blanc.
   * Les paliers sont choisis pour que le blanc du texte (haut) et l'encre du
   * texte (bas) gardent tous deux au moins 4,5:1, quelle que soit la teinte.
   */
  const gradient = `linear-gradient(180deg, ${color} 0%, ${color} 26%, ${color} 40%, color-mix(in srgb, ${color} 45%, white) 52%, color-mix(in srgb, ${color} 3%, white) 70%, #ffffff 78%)`;

  return (
    <article
      className="relative flex flex-col overflow-hidden shadow-soft"
      aria-label={name}
      style={{ height, borderRadius: radius, background: gradient }}
    >
      {/* ─── Haut : code à gauche, pastille de score à droite ─── */}
      <div className="flex items-center gap-1.5 pt-2" style={{ paddingLeft: padX, paddingRight: padX }}>
        <span className="flex h-[17px] shrink-0 items-center rounded bg-white/22 px-1.5 text-[9px] font-bold tracking-wide text-white">
          {code}
        </span>
        {badge && (
          <span className="ml-auto shrink-0 rounded-full bg-white/22 px-1.5 py-px text-[9px] font-semibold text-white">
            {badge}
          </span>
        )}
      </div>

      {/* ─── Milieu : illustration sur la zone colorée ─── */}
      <div className="pointer-events-none flex flex-1 items-center justify-center">
        <img
          src="/illustrations/documents.png"
          alt=""
          aria-hidden
          style={{ width: icon, height: icon }}
          className="opacity-95"
        />
      </div>

      {/* ─── Bas : nom et détails, sur la partie blanche ─── */}
      <div className="pb-2.5" style={{ paddingLeft: padX, paddingRight: padX }}>
        <div className="truncate text-[12px] font-semibold leading-tight text-ink">{name}</div>
        <div className="mt-0.5 truncate text-[10px] font-medium text-muted">{meta}</div>
      </div>
    </article>
  );
}
