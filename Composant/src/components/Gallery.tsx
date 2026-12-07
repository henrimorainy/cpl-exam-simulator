import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import FolderCard from "./FolderCard";
import SectionHead from "./SectionHead";
import { COLORS, FAMILIES, type Family, type FolderColor } from "../data/colors";
import { cn } from "../utils/cn";

type GalleryProps = {
  active: FolderColor;
  onPick: (color: FolderColor) => void;
  onCopy: (text: string, message: string) => void;
};

type Filter = "Toutes" | Family;

export default function Gallery({ active, onPick, onCopy }: GalleryProps) {
  const [filter, setFilter] = useState<Filter>("Toutes");

  const list = useMemo(
    () => (filter === "Toutes" ? COLORS : COLORS.filter((c) => c.family === filter)),
    [filter],
  );

  return (
    <section id="couleurs" className="border-y border-line/80 bg-[#f2f0eb]">
      <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 md:py-24">
        <SectionHead
          eyebrow="02 — La palette"
          title={
            <>
              Toutes les couleurs,
              <br className="hidden sm:block" /> sans exception.
            </>
          }
          sub="21 déclinaisons, de la cerise au graphite. Cliquez sur un dossier pour l'envoyer directement dans le playground."
          right={
            <div className="flex items-center gap-2 self-start rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11px] text-muted md:self-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {COLORS.length} teintes · {FAMILIES.length} familles
            </div>
          }
        />

        <div className="no-scrollbar mt-8 flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-white/70 p-1 sm:w-fit">
          {(["Toutes", ...FAMILIES] as Filter[]).map((f) => {
            const n = f === "Toutes" ? COLORS.length : COLORS.filter((c) => c.family === f).length;
            const isActive = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={isActive}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                  isActive ? "bg-ink text-white" : "text-ink-soft hover:bg-ink/[0.05] hover:text-ink",
                )}
              >
                {f}
                <span
                  className={cn(
                    "font-mono text-[9.5px]",
                    isActive ? "text-white/60" : "text-muted",
                  )}
                >
                  {String(n).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c, i) => {
            const isActive = active.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => onPick(c)}
                className={cn(
                  "group relative cursor-pointer rounded-[22px] border p-3.5 pt-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_44px_-30px_rgba(50,36,20,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2f0eb]",
                  isActive
                    ? "border-transparent shadow-[0_20px_40px_-30px_rgba(50,36,20,.55)]"
                    : "border-line/90 hover:border-line-strong",
                )}
                style={{
                  background: `linear-gradient(180deg, ${c.hex}14 0%, ${c.hex}09 46%, #ffffff 100%)`,
                  boxShadow: isActive ? `0 0 0 2px ${c.hex}` : undefined,
                }}
              >
                <div className="flex items-center justify-between px-1 pb-1">
                  <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink/35">
                    {String(i + 1).padStart(2, "0")} / {c.family}
                  </span>
                  {isActive ? (
                    <span className="flex items-center gap-1 rounded-full bg-ink px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider text-white">
                      <Check size={8} strokeWidth={3.4} /> Actif
                    </span>
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.hex }} />
                  )}
                </div>

                <div className="flex items-center justify-center py-4">
                  <div className="w-[158px] transition-transform duration-300 group-hover:scale-[1.025] sm:w-[172px]">
                    <FolderCard title="Shared" count={12} color={c} radius={20} />
                  </div>
                </div>

                <div className="relative flex items-center justify-between gap-2 rounded-xl border border-white bg-white/85 px-3 py-2.5 shadow-[0_2px_8px_-4px_rgba(40,30,20,.12)] backdrop-blur">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPick(c);
                    }}
                    aria-pressed={isActive}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-[12.5px] font-semibold text-ink">{c.name}</span>
                    <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-wider text-muted">
                      {c.hex}
                    </span>
                    <span className="sr-only">Appliquer cette couleur</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCopy(c.hex, `Couleur ${c.name} copiée.`);
                    }}
                    className="flex h-7 w-7 flex-none items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
                    aria-label={`Copier le code hexadécimal de ${c.name}`}
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.13em] text-muted">
          <span className="h-1 w-1 rounded-full bg-accent" />
          Chaque teinte embarque sa nuance claire, sa teinte principale et son ombre profonde.
        </p>
      </div>
    </section>
  );
}
