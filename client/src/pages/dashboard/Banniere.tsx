/**
 * Bannière d'accueil du tableau de bord.
 *
 *   ┌──────────────────────────────────────────────────────────┐
 *   │ TABLEAU DE BORD · SESSION 2026              ╭──────────╮ │
 *   │ Bonjour Henri !                             │          │ │
 *   │ Prêt à poursuivre votre envol ? …           │  pilote  │ │
 *   │                                             ╰──────────╯ │
 *   │ ┌────────────────┐  ┌───────────────────────────────┐   │
 *   │ │ PRÉPARATION    │  │ Prochaine épreuve            │   │
 *   │ │ 65 %  ▓▓▓▓░░   │  │ NAV · épreuve blanche         │   │
 *   │ │ +6 % cette sem.│  │ Aujourd'hui, 14:00 · 20 q     │   │
 *   │ │ [Continuer] [Planning]                          │   │
 *   │ └────────────────┘  └───────────────────────────────┘   │
 *   └──────────────────────────────────────────────────────────┘
 *
 * Le fond est clair (canvas + halo turquoise) : le texte reste en encre,
 * donc aucune question de contraste. L'illustration est posée à droite.
 */

import { MdFlightTakeoff, MdSchedule } from "react-icons/md";

export function Banniere({
  prenom,
  preparation,
  delta,
  prochaine,
  onContinue,
  onPlanning,
}: {
  prenom: string;
  preparation: number;
  delta: number;
  prochaine: { code: string; intitule: string; quand: string; questions: number };
  onContinue: () => void;
  onPlanning: () => void;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-card bg-white shadow-soft">
      {/* Halo turquoise, très dilué */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 h-[340px] w-[340px] rounded-full bg-turquoise/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-sky/8"
      />

      <div className="relative z-10 px-6 py-7 md:px-9 md:py-8">
        <div className="flex flex-wrap items-start gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              <MdFlightTakeoff size={13} className="text-turquoise" />
              Tableau de bord · Session 2026
            </div>

            <h1 className="mt-2.5 text-2xl font-light leading-tight tracking-tight text-ink md:text-[2.1rem]">
              Bonjour {prenom} !
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
              Prêt à poursuivre votre envol ? Trois matières à consolider avant l'examen du
              12 mars 2027. On décolle ?
            </p>
          </div>

          <img
            src="/illustrations/candidat-ecrit.png"
            alt=""
            aria-hidden
            className="pointer-events-none hidden h-[150px] w-auto shrink-0 drop-shadow-[0_10px_22px_rgba(20,80,122,0.16)] lg:block"
          />
        </div>

        {/* ── Deux blocs : préparation et prochaine épreuve ── */}
        <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="rounded-2xl bg-canvas p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Préparation globale
              </span>
              <span className="numeral text-2xl leading-none text-ink">
                {preparation}
                <span className="text-sm text-muted">%</span>
              </span>
            </div>

            <span className="mt-2.5 block h-2 overflow-hidden rounded-full bg-white">
              <span
                className="block h-full rounded-full bg-turquoise transition-[width] duration-500"
                style={{ width: `${preparation}%` }}
              />
            </span>

            <div className="mt-2 text-[11px] font-medium text-turquoise">+{delta} % cette semaine</div>

            <div className="mt-3.5 flex gap-2">
              <button
                type="button"
                onClick={onContinue}
                className="rounded-xl bg-navy px-3.5 py-2 text-[12px] font-semibold text-white transition hover:brightness-110"
              >
                Continuer ma préparation
              </button>
              <button
                type="button"
                onClick={onPlanning}
                className="rounded-xl bg-white px-3 py-2 text-[12px] font-semibold text-ink shadow-soft transition hover:bg-canvas"
              >
                Voir le planning
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-line/70 p-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                <MdSchedule size={12} />
                Prochaine épreuve
              </div>
              <div className="mt-1.5 text-sm font-semibold text-ink">
                {prochaine.code} · {prochaine.intitule}
              </div>
              <div className="mt-0.5 text-[12px] text-muted">
                {prochaine.quand} · {prochaine.questions} questions
              </div>
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="mt-3 self-start rounded-xl bg-turquoise px-3.5 py-2 text-[12px] font-semibold text-white transition hover:brightness-95"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
