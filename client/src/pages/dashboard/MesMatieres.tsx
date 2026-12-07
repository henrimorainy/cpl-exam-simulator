/**
 * Section « Mes matières » : en-tête, filtres, grille de dossiers.
 *
 * Les dossiers viennent du composant fourni dans `Composant/`
 * (`folder/FolderCard`), repris tel quel. On ne fait que lui passer une
 * teinte de sa palette et le nombre de fiches.
 *
 * Le statut (Solide / En cours / À revoir) est affiché **hors** de la carte,
 * dans une petite étiquette au-dessus : le composant fourni ne prévoit pas
 * cette notion, et le modifier aurait été trahir votre design.
 */

import { useMemo, useState } from "react";
import FolderCard from "../../components/folder/FolderCard";
import { COLORS } from "../../components/folder/colors";
import { STATUTS, type Filtre, type Matiere } from "./donnees";

const STATUT_STYLE: Record<Matiere["statut"], string> = {
  Solide: "bg-turquoise/15 text-[#1f7a6b]",
  "En cours": "bg-sky/15 text-[#1a5d7f]",
  "À revoir": "bg-orange/15 text-[#8a4a10]",
};

export function MesMatieres({
  matieres,
  onOpen,
}: {
  matieres: Matiere[];
  onOpen: (m: Matiere) => void;
}) {
  const [filtre, setFiltre] = useState<Filtre>("Toutes");

  const visibles = useMemo(() => {
    if (filtre === "Toutes") return matieres;
    if (filtre === "Solides") return matieres.filter((m) => m.statut === "Solide");
    return matieres.filter((m) => m.statut === filtre);
  }, [matieres, filtre]);

  return (
    <section>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-ink md:text-xl">Mes matières</h2>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-muted shadow-soft">
              {matieres.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            Le programme CPL, classé par dossier. Ouvrez une matière pour réviser ou lancer
            une épreuve.
          </p>
        </div>

        {/* ── Filtres ── */}
        <div className="flex items-center gap-0.5 rounded-full bg-white p-1 shadow-soft">
          {STATUTS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFiltre(s)}
              aria-pressed={filtre === s}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                filtre === s ? "bg-navy text-white" : "text-muted hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
        {visibles.map((m) => {
          // Une teinte par matière, stable quel que soit le filtre affiché.
          const rang = matieres.findIndex((x) => x.code === m.code);
          const color = COLORS[rang % COLORS.length];

          return (
            <div key={m.code} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-muted">{m.label}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUT_STYLE[m.statut]}`}
                >
                  {m.statut}
                </span>
              </div>

              <FolderCard title={m.nom} count={m.fiches} color={color} radius={18} />

              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] text-muted">{m.echeance}</span>
                <button
                  type="button"
                  onClick={() => onOpen(m)}
                  className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-navy transition hover:bg-white"
                >
                  Ouvrir
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {visibles.length === 0 && (
        <p className="rounded-card bg-white px-5 py-8 text-center text-sm text-muted shadow-soft">
          Aucune matière dans ce filtre.
        </p>
      )}
    </section>
  );
}
