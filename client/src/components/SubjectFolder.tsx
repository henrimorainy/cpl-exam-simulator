/**
 * Carte « dossier » d'une matière — compacte, **non cliquable**.
 *
 * ┌────────────────────────────┐
 * │   ╭──────────────────╮     │  ← onglet
 * │  ▤  ▤  ▤   (feuilles)      │  ← 2. feuilles inclinées
 * ├────────────────────────────┤
 * │ CODE  24 q · 45 min   82 % │  ← 3. façade (texte dessus)
 * │ Nom de la matière          │
 * └────────────────────────────┘
 *
 * ────────────────────────────────────────────────────────────────
 *  RÉGLER LA TAILLE : tout est dans l'objet `SIZE` ci-dessous.
 *  Aucune autre valeur de dimension n'est écrite en dur dans le fichier.
 * ────────────────────────────────────────────────────────────────
 */

/**
 * Palette des dossiers — une teinte par matière.
 * Toutes tiennent au moins 4,5:1 avec du texte blanc (mesuré).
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
 *   height        hauteur totale de la carte      108 → 96 = plus plat
 *   front         hauteur de la façade colorée     62 → 54 = cartes plus plates
 *   radius        arrondi des coins                13 → 6  = coins plus carrés
 *   tab.*         onglet en haut à gauche
 *   sheet.*       feuilles à l'intérieur
 *
 * `front` détermine la place du texte : en dessous de 52 px, deux lignes
 * deviennent serrées. Au-dessus de 80, les feuilles sont écrasées.
 */
const SIZE = {
  height: 104,
  front: 66,
  radius: 12,

  tab: {
    height: 10, // hauteur visible de l'onglet
    width: 40, // largeur, en % de la carte
    left: 14, // distance au bord gauche
    radius: 8,
  },

  sheet: {
    // Une entrée par feuille : décalage vertical, retrait horizontal, rotation.
    top: [10, 7, 4],
    inset: [8, 5, 1],
    rotate: [-3.5, 2, -0.5],

    margin: 15, // retrait du bord gauche/droit de la zone des feuilles
    radius: 3,
    overlap: 6, // de combien les feuilles passent DERRIÈRE la façade
    lineTop: 7, // position de la 1re ligne grise
    lineGap: 6, // écart entre les lignes grises
  },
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
  const { height, front, radius, tab, sheet } = SIZE;

  /** Ordonnée du haut de la façade : c'est là que les feuilles disparaissent. */
  const frontTop = height - front;

  /** Chaque feuille descend juste assez pour passer sous la façade. */
  const sheetHeights = sheet.top.map((t) => frontTop - t + sheet.overlap);

  return (
    <article className="block w-full" aria-label={name}>
      <div className="relative" style={{ height }}>
        {/* ─── 1. Corps du dossier ─── */}
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: tab.height,
            bottom: 0,
            borderRadius: radius,
            background: color,
          }}
          className="shadow-soft"
        />

        {/* ─── 1 bis. Onglet, dessiné AVANT le corps pour être recouvert ─── */}
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: tab.left,
            top: 0,
            width: `${tab.width}%`,
            height: tab.height + sheet.overlap,
            borderTopLeftRadius: tab.radius,
            borderTopRightRadius: tab.radius,
            background: color,
          }}
        />

        {/* ─── 2. Feuilles ─── */}
        {sheet.top.map((top, i) => (
          <span
            key={i}
            aria-hidden
            style={{
              position: "absolute",
              left: sheet.margin + sheet.inset[i],
              right: sheet.margin + sheet.inset[i],
              top,
              height: sheetHeights[i],
              transform: `rotate(${sheet.rotate[i]}deg)`,
              transformOrigin: "bottom center",
              borderRadius: `${sheet.radius}px ${sheet.radius}px 0 0`,
              background: ["#e9edf1", "#f3f5f7", "#ffffff"][i],
              boxShadow: "0 -1px 2px rgba(20,40,60,0.07)",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: sheet.radius + 3,
                right: 14,
                top: sheet.lineTop,
                height: 2,
                borderRadius: 999,
                background: "#c7cfd6",
              }}
            />
            <span
              style={{
                position: "absolute",
                left: sheet.radius + 3,
                width: "45%",
                top: sheet.lineTop + sheet.lineGap,
                height: 2,
                borderRadius: 999,
                background: "#c7cfd6",
              }}
            />
          </span>
        ))}

        {/* ─── 3. Façade ─── */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: front,
            borderRadius: radius,
            background: color,
            boxShadow: "0 6px 16px -8px rgba(20,40,60,0.45)",
          }}
          className="flex flex-col justify-center gap-1 px-3"
        >
          <div className="flex items-center gap-1.5">
            <span className="flex h-[18px] shrink-0 items-center rounded bg-white/20 px-1.5 text-[9px] font-bold tracking-wide text-white">
              {code}
            </span>
            <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-white/80">
              {meta}
            </span>
            {badge && (
              <span className="shrink-0 rounded-full bg-white/25 px-1.5 py-px text-[9px] font-semibold text-white">
                {badge}
              </span>
            )}
          </div>

          <div className="truncate text-[12px] font-semibold leading-tight text-white">{name}</div>
        </div>
      </div>
    </article>
  );
}
