/**
 * Colonne de droite basse : objectif de la semaine + prochaine étape.
 *
 *   ┌───────────────────────────────┐
 *   │ Objectif de la semaine        │
 *   │ 1 / 3 étapes          33 %    │
 *   │ ✓ Terminer l'épreuve NAV      │
 *   │ ○ Réviser 2 chapitres de MTO  │
 *   └───────────────────────────────┘
 *   ┌───────────────────────────────┐
 *   │ Prochaine étape               │
 *   │ Épreuve blanche · NAV         │
 *   │ Aujourd'hui à 14:00 · 20 q    │
 *   │ Dans 2 h 15   [Se préparer]   │
 *   └───────────────────────────────┘
 */

import { MdCheckCircle, MdRadioButtonUnchecked, MdSchedule } from "react-icons/md";

export function ObjectifSemaine({
  objectives,
  done,
  next,
  onPrepare,
}: {
  objectives: string[];
  done: number;
  next: { code: string; intitule: string; quand: string; questions: number; minutes: number; dans: string };
  onPrepare: () => void;
}) {
  const pct = Math.round((done / objectives.length) * 100);

  return (
    <div className="flex flex-col gap-4">
      {/* ── Objectif de la semaine ── */}
      <section className="rounded-card bg-white p-5 shadow-soft">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Objectif de la semaine</h2>
          <span className="numeral text-sm text-muted">{pct} %</span>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <span
              className="block h-full rounded-full bg-turquoise transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="text-[11px] font-medium text-muted">
            {done} / {objectives.length} étapes
          </span>
        </div>

        <ul className="mt-4 space-y-2.5">
          {objectives.map((o, i) => {
            const fait = i < done;
            return (
              <li key={o} className="flex items-start gap-2 text-[12.5px] leading-snug">
                <span className={`mt-px shrink-0 ${fait ? "text-turquoise" : "text-line"}`}>
                  {fait ? <MdCheckCircle size={15} /> : <MdRadioButtonUnchecked size={15} />}
                </span>
                <span className={fait ? "text-muted line-through" : "text-ink"}>{o}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Prochaine étape ── */}
      <section className="rounded-card bg-navy p-5 text-white shadow-soft">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
          <MdSchedule size={13} />
          Prochaine étape
        </div>

        <h2 className="mt-2 text-base font-semibold leading-snug">
          {next.intitule} · {next.code}
        </h2>

        <p className="mt-1.5 text-[12px] leading-relaxed text-white/70">
          {next.quand} · {next.questions} questions, {next.minutes} minutes.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white">
            Dans {next.dans}
          </span>
          <button
            type="button"
            onClick={onPrepare}
            className="ml-auto rounded-xl bg-white px-3.5 py-2 text-[12px] font-semibold text-navy transition hover:brightness-95"
          >
            Se préparer
          </button>
        </div>
      </section>
    </div>
  );
}
