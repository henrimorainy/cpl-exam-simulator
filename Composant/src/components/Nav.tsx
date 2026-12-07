import { useState } from "react";
import { ArrowUpRight, Copy, Menu, X } from "lucide-react";

function GithubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.55v-2.13c-3.2.7-3.88-1.36-3.88-1.36-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.26 5.69.41.36.78 1.06.78 2.14v3.17c0 .3.21.66.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
    </svg>
  );
}

const LINKS = [
  { label: "Composant", href: "#composant" },
  { label: "Couleurs", href: "#couleurs" },
  { label: "Intégration", href: "#integration" },
];

function Mark() {
  return (
    <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-[10px] bg-accent text-white shadow-[0_4px_10px_-2px_rgba(245,41,79,.5)]">
      <svg viewBox="0 0 300 198" className="h-[15px] w-[17px]" aria-hidden="true">
        <path
          d="M0 38C0 13 13 0 39 0H124C140 0 145 22 169 22H262C287 22 300 35 300 60V158C300 184 287 198 261 198H39C13 198 0 184 0 158V38Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export default function Nav({ onCopy }: { onCopy: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
        <a href="#accueil" className="flex items-center gap-2.5" aria-label="Folio UI, accueil">
          <Mark />
          <span className="font-display text-[19px] font-extrabold tracking-[-0.045em]">
            folio<span className="font-semibold text-muted">/ui</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-ink/[0.055] hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white/70 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-muted lg:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            v1.2
          </span>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white/70 text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
          >
            <GithubIcon size={16} />
          </a>
          <button
            type="button"
            onClick={onCopy}
            className="group hidden h-9 items-center gap-2 rounded-full bg-ink px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#2a2a32] sm:flex"
          >
            <Copy size={13} strokeWidth={2.1} />
            Copier le JSX
            <ArrowUpRight
              size={13}
              className="text-white/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={open}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white/70 text-ink md:hidden"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper px-5 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Navigation mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-lg px-2 py-3 text-sm font-medium text-ink-soft"
              >
                {link.label}
                <ArrowUpRight size={14} className="text-muted" />
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onCopy();
            }}
            className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-ink text-[13px] font-medium text-white"
          >
            <Copy size={14} /> Copier le JSX
          </button>
        </div>
      )}
    </header>
  );
}
