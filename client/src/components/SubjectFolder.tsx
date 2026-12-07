/**
 * Carte « dossier » d'une matière — compacte, non cliquable.
 *
 * ┌────────────────────────────┐
 * │ code               badge   │  ← haut : couleur pleine, texte blanc
 * │                            │
 * │      [icône papiers]       │  ← milieu : illustration
 * │                            │
 * │ Nom de la matière          │  ← bas : fond blanc, texte foncé
 * │ meta (24 q · 45 min)       │
 * └────────────────────────────┘
 *
 * Une teinte moyenne ne porte ni texte clair ni texte sombre de façon
 * lisible : le texte blanc reste donc dans la zone pleine (haut), le texte
 * foncé dans la zone blanche (bas).
 *
 * RÉGLER LA TAILLE : tout est dans `SIZE`. Le dégradé est dans `gradient()`.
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

export type FolderColor = (typeof FOLDER_COLORS)[number];

/** Renvoie une couleur de la palette selon l'index (boucle si > 12). */
export const folderColor = (i: number): FolderColor =>
  FOLDER_COLORS[i % FOLDER_COLORS.length];

/** Toutes les dimensions, en pixels. */
const SIZE = {
  height: 112, // hauteur de la carte
  radius: 14, // arrondi des coins
  icon: 36, // taille de l'illustration
  padX: 12, // marge horizontale
  padTop: 8,
  padBottom: 10,
  pillHeight: 20, // hauteur des pastilles
  fontPill: 11, // texte des pastilles (11 px minimum pour rester lisible)
  fontName: 13,
  fontMeta: 11,
};

/**
 * Dégradé vertical : couleur pleine jusqu'à 40 %, puis fondu vers le blanc.
 * Le blanc pur est atteint à 78 %, là où commence le texte foncé.
 */
function gradient(color: string) {
  const mid = `color-mix(in srgb, ${color} 45%, white)`;
  const soft = `color-mix(in srgb, ${color} 3%, white)`;
  return `linear-gradient(180deg, ${color} 0%, ${color} 40%, ${mid} 52%, ${soft} 70%, #ffffff 78%)`;
}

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
  /** Couleur pleine du dossier (palette mesurée). */
  color: FolderColor;
  /** Pastille facultative en haut à droite (score, par exemple). */
  badge?: string;
}) {
  const s = SIZE;
  const padX = { paddingLeft: s.padX, paddingRight: s.padX };

  // Pastille : fond noir translucide → assombrit, donc le contraste du blanc augmente.
  const pill = "flex shrink-0 items-center bg-black/20 font-semibold text-white";
  const pillStyle = { height: s.pillHeight, fontSize: s.fontPill };

  return (
    <article
      className="relative flex flex-col overflow-hidden shadow-soft"
      aria-label={name}
      style={{ height: s.height, borderRadius: s.radius, background: gradient(color) }}
    >
      {/* Haut : code à gauche, badge à droite */}
      <div className="flex items-center gap-1.5" style={{ ...padX, paddingTop: s.padTop }}>
        <span className={`${pill} rounded px-1.5 tracking-wide`} style={pillStyle}>
          {code}
        </span>
        {badge && (
          <span className={`${pill} ml-auto rounded-full px-2`} style={pillStyle}>
            {badge}
          </span>
        )}
      </div>

      {/* Milieu : illustration */}
      <div className="pointer-events-none flex flex-1 items-center justify-center">
        <img
          src="/illustrations/documents.png"
          alt=""
          width={s.icon}
          height={s.icon}
          draggable={false}
          decoding="async"
          className="select-none"
        />
      </div>

      {/* Bas : nom et détails sur la zone blanche */}
      <div style={{ ...padX, paddingBottom: s.padBottom }}>
        <div
          className="truncate font-semibold leading-tight text-ink"
          style={{ fontSize: s.fontName }}
          title={name}
        >
          {name}
        </div>
        <div
          className="mt-0.5 truncate font-medium text-muted"
          style={{ fontSize: s.fontMeta }}
        >
          {meta}
        </div>
      </div>
    </article>
  );
}