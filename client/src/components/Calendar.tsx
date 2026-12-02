/**
 * Calendrier mensuel compact.
 *
 * Autonome : aucune dépendance de date, aucun état d'ouverture de mois.
 * Semaine du lundi au dimanche, comme en France et à Madagascar.
 *
 *   ‹  Décembre 2026  ›
 *   L  M  M  J  V  S  D
 *   1  2  3  4  5  6  7
 *   …
 *
 * `marked` permet d'épingler des jours (ex. jours d'épreuve) ; `today`
 * est repéré automatiquement.
 */

import { useMemo, useState } from "react";
import { MdChevronLeft, MdChevronRight } from "react-icons/md";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const MOIS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** Clé stable d'une date, en heure locale (pas de dérive UTC). */
function cleJour(annee: number, mois: number, jour: number) {
  return `${annee}-${mois}-${jour}`;
}

export function Calendar({
  marked = [],
  onSelect,
}: {
  /** Jours à signaler, au format Date (comparable jour par jour). */
  marked?: Date[];
  onSelect?: (date: Date) => void;
}) {
  const aujourdhui = new Date();
  const [curseur, setCurseur] = useState({
    annee: aujourdhui.getFullYear(),
    mois: aujourdhui.getMonth(),
  });

  const cases = useMemo(() => {
    const { annee, mois } = curseur;
    const premier = new Date(annee, mois, 1);
    // getDay() : 0 = dimanche. On décale pour commencer le lundi.
    const decalage = (premier.getDay() + 6) % 7;
    const nbJours = new Date(annee, mois + 1, 0).getDate();

    const vide = Array.from({ length: decalage }, () => null);
    const jours = Array.from({ length: nbJours }, (_, i) => {
      const d = i + 1;
      const date = new Date(annee, mois, d);
      return {
        jour: d,
        date,
        cle: cleJour(annee, mois, d),
        estAujourdhui: cleJour(annee, mois, d) === cleJour(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate()),
        estMarque: marked.some(
          (m) => cleJour(m.getFullYear(), m.getMonth(), m.getDate()) === cleJour(annee, mois, d)
        ),
      };
    });
    return [...vide, ...jours];
  }, [curseur, marked, aujourdhui]);

  function decaler(delta: number) {
    setCurseur((c) => {
      const d = new Date(c.annee, c.mois + delta, 1);
      return { annee: d.getFullYear(), mois: d.getMonth() };
    });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => decaler(-1)}
          aria-label="Mois précédent"
          className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
        >
          <MdChevronLeft size={18} />
        </button>
        <span className="text-sm font-semibold capitalize text-ink">
          {MOIS[curseur.mois]} {curseur.annee}
        </span>
        <button
          type="button"
          onClick={() => decaler(1)}
          aria-label="Mois suivant"
          className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
        >
          <MdChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {JOURS.map((j, i) => (
          <div key={i} className="pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted/70">
            {j}
          </div>
        ))}

        {cases.map((c, i) =>
          c === null ? (
            <div key={`vide-${i}`} />
          ) : (
            <button
              key={c.cle}
              type="button"
              onClick={() => onSelect?.(c.date)}
              className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs transition
                ${c.estAujourdhui ? "bg-sky font-semibold text-white" : "text-ink hover:bg-canvas"}
                ${!c.estAujourdhui && c.estMarque ? "font-semibold text-sky" : ""}`}
            >
              {c.jour}
              {!c.estAujourdhui && c.estMarque && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-sky" aria-hidden />
              )}
            </button>
          )
        )}
      </div>
    </div>
  );
}
