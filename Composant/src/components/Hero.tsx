import { ArrowRight, ArrowUpRight, Check, FolderClosed } from "lucide-react";
import FolderCard from "./FolderCard";
import { COLORS, type FolderColor } from "../data/colors";

type HeroProps = {
  color: FolderColor;
  title: string;
  count: number;
  onPick: (color: FolderColor) => void;
};

export default function Hero({ color, title, count, onPick }: HeroProps) {
  return (
    <section id="accueil" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-52 h-[560px] w-[560px] rounded-full bg-[#ffe3e9] opacity-70 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-52 top-40 h-[420px] w-[420px] rounded-full bg-[#e9e6ff] opacity-60 blur-[100px]"
      />

      <div className="relative mx-auto max-w-[1240px] px-5 pb-14 pt-12 sm:px-8 md:pb-20 md:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.03fr_0.97fr] lg:gap-10">
          {/* copy */}
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-2 pr-3 shadow-[0_2px_6px_-2px_rgba(30,20,10,.08)]">
              <span className="flex items-center gap-1">
                {COLORS.slice(0, 4).map((c) => (
                  <span
                    key={c.id}
                    className="h-3 w-3 rounded-full ring-1 ring-white"
                    style={{ background: c.hex }}
                  />
                ))}
              </span>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft">
                21 teintes · un composant
              </span>
            </div>

            <h1 className="mt-6 font-display text-[44px] font-extrabold leading-[0.97] tracking-[-0.048em] sm:text-[56px] lg:text-[64px]">
              Un dossier,
              <br />
              toutes les{" "}
              <span className="relative inline-block">
                couleurs.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 260 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 h-2.5 w-full text-accent/70 sm:-bottom-1.5"
                  fill="none"
                >
                  <path
                    d="M2 8C52 3 122 2 186 5c26 1 50 3 72 1"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-[470px] text-[15px] leading-[1.65] text-muted sm:text-[15.5px]">
              Une silhouette familière, des documents qui dépassent et une teinte pour chaque
              humeur. Le composant Folder Card, décliné en{" "}
              <span className="font-medium text-ink-soft">21 couleurs</span>, prêt à copier dans
              vos projets.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#composant"
                className="group inline-flex h-11 items-center gap-2.5 rounded-full bg-ink pl-5 pr-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#2b2b33]"
              >
                Personnaliser le dossier
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight size={13} strokeWidth={2.2} />
                </span>
              </a>
              <a
                href="#couleurs"
                className="group inline-flex h-11 items-center gap-2.5 rounded-full border border-line-strong bg-white/80 px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-white"
              >
                <span className="flex -space-x-1.5">
                  {[COLORS[0], COLORS[4], COLORS[9], COLORS[16]].map((c) => (
                    <span
                      key={c.id}
                      className="h-4 w-4 rounded-full ring-2 ring-white"
                      style={{ background: c.hex }}
                    />
                  ))}
                </span>
                Explorer les couleurs
                <ArrowUpRight
                  size={14}
                  className="text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
              {["React + CSS", "Zéro dépendance", "Contraste AA"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <Check size={10} strokeWidth={3.4} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* stage */}
          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="relative overflow-hidden rounded-[30px] border border-white/90 bg-surface p-2 shadow-[0_40px_90px_-46px_rgba(64,42,24,.42)]">
              <div className="stage-warm relative overflow-hidden rounded-[24px] px-4 pb-3 pt-3 sm:px-5">
                <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />

                <div className="relative flex items-center justify-between gap-2 pb-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/80 px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-soft shadow-sm">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </span>
                    Aperçu en direct
                  </span>
                  <span className="font-mono text-[9.5px] tracking-wide text-muted">
                    folder-card.tsx
                  </span>
                </div>

                <div className="relative flex min-h-[318px] items-center justify-center py-4 sm:min-h-[366px]">
                  <div
                    aria-hidden="true"
                    className="absolute h-[230px] w-[230px] rounded-full blur-3xl transition-colors duration-500"
                    style={{ background: `${color.hex}2e` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-8 bottom-6 h-10 rounded-[50%] bg-[#3b2416]/10 blur-xl"
                  />

                  <div className="relative w-[min(84%,300px)]">
                    <FolderCard
                      title={title}
                      count={count}
                      color={color}
                      radius={26}
                      className="animate-floaty [animation-duration:8s]"
                    />
                  </div>

                  {/* floating annotations */}
                  <div className="absolute -left-1 top-6 hidden -rotate-[4deg] items-center gap-2 rounded-xl border border-white bg-white/90 py-2 pl-2 pr-3 shadow-[0_10px_24px_-14px_rgba(40,30,20,.5)] backdrop-blur sm:flex">
                    <span className="flex -space-x-1">
                      {COLORS.slice(0, 4).map((c) => (
                        <span
                          key={c.id}
                          className="h-4 w-4 rounded-full ring-2 ring-white"
                          style={{ background: c.hex }}
                        />
                      ))}
                    </span>
                    <span className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-ink-soft">
                      21 teintes
                    </span>
                  </div>

                  <div className="absolute -right-1 top-20 hidden rotate-[3deg] items-center gap-1.5 rounded-lg bg-ink px-2.5 py-1.5 shadow-[0_10px_24px_-14px_rgba(40,30,20,.6)] sm:flex">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-white">
                      Contraste AA
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-0 hidden items-center gap-2 rounded-xl border border-white bg-white/90 px-2.5 py-2 shadow-[0_10px_24px_-14px_rgba(40,30,20,.5)] backdrop-blur sm:flex">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/10 text-accent">
                      <FolderClosed size={13} strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-medium text-ink">
                      {count} fichiers
                      <span className="ml-1 font-mono text-[9px] uppercase tracking-wider text-muted">
                        partagés
                      </span>
                    </span>
                  </div>
                </div>

                <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-white bg-white/80 px-3 py-2.5 backdrop-blur">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-6 w-6 rounded-full ring-2 ring-white shadow-sm"
                      style={{ background: color.hex }}
                    />
                    <div className="leading-tight">
                      <p className="text-[11.5px] font-semibold text-ink">{color.name}</p>
                      <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted">
                        {color.hex}
                      </p>
                    </div>
                  </div>
                  <a
                    href="#couleurs"
                    className="group flex items-center gap-1 text-[11px] font-medium text-ink-soft transition-colors hover:text-ink"
                  >
                    Voir les 21
                    <ArrowUpRight
                      size={12}
                      className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* palette ribbon */}
        <div className="animate-fade-up mt-12 flex items-center gap-4 border-t border-line pt-5 [animation-delay:200ms] sm:mt-14">
          <span className="hidden shrink-0 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted sm:block">
            La palette
          </span>
          <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-1">
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c)}
                title={`${c.name} · ${c.hex}`}
                aria-label={`Choisir ${c.name}`}
                className="group relative h-5 w-5 shrink-0 rounded-full transition-transform duration-200 hover:-translate-y-1 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2"
                style={{ background: c.hex }}
              >
                {color.id === c.id && (
                  <span className="absolute inset-0 rounded-full ring-2 ring-ink ring-offset-2 ring-offset-paper" />
                )}
              </button>
            ))}
          </div>
          <a
            href="#couleurs"
            className="hidden shrink-0 items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-ink md:flex"
          >
            Toutes les teintes <ArrowRight size={12} />
          </a>
        </div>
      </div>
    </section>
  );
}
