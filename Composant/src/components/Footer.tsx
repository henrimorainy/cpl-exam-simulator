import { ArrowRight, ArrowUp, Copy } from "lucide-react";
import FolderCard from "./FolderCard";
import { COLORS } from "../data/colors";

const STACK = [COLORS[16], COLORS[5], COLORS[13]];

export default function Footer({ onCopy }: { onCopy: () => void }) {
  return (
    <footer>
      <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-6 sm:px-8 md:pb-12">
        <div className="relative overflow-hidden rounded-[30px] bg-accent px-6 py-12 text-white sm:px-10 md:px-14 md:py-16">
          <div className="dot-grid-light pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#8d0d28]/30 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-center">
            <div className="max-w-[520px]">
              <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-white/60">
                Faites parler vos dossiers
              </p>
              <h2 className="mt-3 font-display text-[32px] font-extrabold leading-[1.02] tracking-[-0.042em] sm:text-[42px]">
                Une couleur pour
                <br />
                chaque idée.
              </h2>
              <p className="mt-4 max-w-[400px] text-[13.5px] leading-relaxed text-white/70">
                Prenez le composant, gardez la silhouette, changez tout le reste. Le dossier est
                déjà à vous.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onCopy}
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-white pl-5 pr-4 text-[13px] font-semibold text-ink transition-colors hover:bg-[#fff4f2]"
                >
                  <Copy size={14} strokeWidth={2.1} />
                  Copier le composant
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </button>
                <a
                  href="#couleurs"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 bg-white/5 px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
                >
                  Voir les 21 couleurs
                </a>
              </div>
            </div>

            <div className="relative hidden h-[210px] w-[330px] shrink-0 lg:block" aria-hidden="true">
              {STACK.map((c, i) => (
                <div
                  key={c.id}
                  className="absolute top-1/2 w-[142px]"
                  style={{
                    left: `${i * 82}px`,
                    transform: `translateY(-50%) rotate(${(i - 1) * 8}deg)`,
                    zIndex: i === 1 ? 3 : i === 0 ? 1 : 2,
                  }}
                >
                  <FolderCard title={["Design", "Shared", "Clients"][i]} count={[24, 12, 8][i]} color={c} radius={18} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
              <svg viewBox="0 0 300 198" className="h-[13px] w-[15px]" aria-hidden="true">
                <path
                  d="M0 38C0 13 13 0 39 0H124C140 0 145 22 169 22H262C287 22 300 35 300 60V158C300 184 287 198 261 198H39C13 198 0 184 0 158V38Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <div>
              <p className="font-display text-[14px] font-extrabold tracking-[-0.03em]">
                folio<span className="font-semibold text-muted">/ui</span>
              </p>
              <p className="text-[10.5px] text-muted">Le détail qui change tout.</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-muted" aria-label="Pied de page">
            <a href="#composant" className="link-underline hover:text-ink">Composant</a>
            <a href="#couleurs" className="link-underline hover:text-ink">Palette</a>
            <a href="#integration" className="link-underline hover:text-ink">Intégration</a>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="link-underline hover:text-ink">GitHub</a>
            <a href="#accueil" className="flex items-center gap-1 rounded-full border border-line bg-white/70 px-2.5 py-1 text-[10.5px] font-medium text-ink-soft transition-colors hover:bg-white">
              Haut de page <ArrowUp size={11} />
            </a>
          </nav>
        </div>

        <div className="mt-5 flex flex-col gap-1.5 text-[10px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Folio UI — Construit à la main avec React, Vite et Tailwind.</p>
          <p className="font-mono uppercase tracking-[0.12em]">
            21 teintes · 0 dépendance · fait avec soin
          </p>
        </div>
      </div>
    </footer>
  );
}
