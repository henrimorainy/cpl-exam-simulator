import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  Copy,
  Minus,
  MousePointer2,
  Plus,
  RotateCcw,
} from "lucide-react";
import FolderCard, { type FolderAction } from "./FolderCard";
import SectionHead from "./SectionHead";
import { COLORS, type FolderColor } from "../data/colors";
import { cn } from "../utils/cn";

export type FolderSize = "sm" | "md" | "lg";

const SIZE_WIDTHS: Record<FolderSize, number> = { sm: 184, md: 248, lg: 316 };

type PlaygroundProps = {
  title: string;
  setTitle: (v: string) => void;
  count: number;
  setCount: (v: number) => void;
  color: FolderColor;
  setColor: (c: FolderColor) => void;
  radius: number;
  setRadius: (v: number) => void;
  size: FolderSize;
  setSize: (v: FolderSize) => void;
  withMenu: boolean;
  setWithMenu: (v: boolean) => void;
  onCopy: (text: string, message: string) => void;
  onCopyComponent: () => void;
  onReset: () => void;
  notify: (message: string) => void;
};

export default function Playground({
  title,
  setTitle,
  count,
  setCount,
  color,
  setColor,
  radius,
  setRadius,
  size,
  setSize,
  withMenu,
  setWithMenu,
  onCopy,
  onCopyComponent,
  onReset,
  notify,
}: PlaygroundProps) {
  const titleRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyComponent();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleAction = (action: FolderAction) => {
    if (action === "rename") {
      titleRef.current?.focus();
      titleRef.current?.select();
      notify("Modifiez le titre dans les réglages.");
      return;
    }
    if (action === "share")
      onCopy(
        `https://folio.ui/d/${color.id}/${count}`,
        `Lien de « ${title || "Dossier"} » copié.`,
      );
    if (action === "duplicate") {
      setCount(Math.min(999, count + 1));
      notify(`« ${title || "Dossier"} » dupliqué · +1 élément.`);
    }
    if (action === "delete") {
      setCount(0);
      notify("Contenu supprimé — revenez en arrière avec Réinitialiser.");
    }
  };

  const pct = ((radius - 12) / (40 - 12)) * 100;

  return (
    <section id="composant" className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 md:py-24">
      <SectionHead
        eyebrow="01 — Playground"
        title="À vous de jouer."
        sub="Changez la teinte, le titre, la taille ou l'arrondi. Tout est en direct, sans rechargement — et le code se met à jour avec vous."
        right={
          <div className="flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11px] text-muted">
            <MousePointer2 size={12} className="text-ink" />
            Survolez, cliquez, personnalisez
          </div>
        }
      />

      <div className="mt-9 overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_36px_80px_-50px_rgba(50,36,20,.4)]">
        <div className="grid lg:grid-cols-[1.16fr_0.84fr]">
          {/* ---------------- preview ---------------- */}
          <div className="flex min-h-[440px] flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 bg-white/60 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-white text-ink">
                  <MousePointer2 size={11} />
                </span>
                <span className="text-[12px] font-semibold text-ink">Aperçu</span>
                <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-emerald-700">
                  Live
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-line bg-white p-0.5">
                  {(["sm", "md", "lg"] as FolderSize[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={cn(
                        "rounded-[6px] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors",
                        size === s
                          ? "bg-ink text-white"
                          : "text-muted hover:bg-ink/5 hover:text-ink",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="hidden font-mono text-[10px] text-muted sm:inline">
                  {SIZE_WIDTHS[size]} × {Math.round(SIZE_WIDTHS[size] / 1.515)} px
                </span>
              </div>
            </div>

            <div
              className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-12 transition-colors duration-500"
              style={{
                background: `radial-gradient(90% 90% at 50% 24%, ${color.soft} 0%, #f8f7f4 74%)`,
              }}
            >
              <div className="dot-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
              <span className="absolute left-4 top-4 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/30">
                {color.id} / {color.family.toLowerCase()}
              </span>
              <span className="absolute bottom-4 right-4 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/25">
                folio / folder
              </span>

              <div
                className="relative z-10 transition-[width] duration-300 ease-out"
                style={{ width: SIZE_WIDTHS[size], maxWidth: "100%" }}
              >
                <FolderCard
                  title={title || "Dossier"}
                  count={count}
                  color={color}
                  radius={radius}
                  withMenu={withMenu}
                  onAction={handleAction}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 bg-white/70 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-5 w-5 rounded-full ring-2 ring-white"
                  style={{ background: color.hex }}
                />
                <span className="text-[12px] font-semibold text-ink">{color.name}</span>
                <button
                  type="button"
                  onClick={() => onCopy(color.hex, `Couleur ${color.name} copiée.`)}
                  className="group flex items-center gap-1 rounded-md bg-ink/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted transition-colors hover:bg-ink/[0.08] hover:text-ink"
                  aria-label={`Copier la couleur ${color.hex}`}
                >
                  {color.hex}
                  <Copy size={9} className="opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </div>
              <span className="text-[10.5px] text-muted">
                {withMenu ? "Menu actif · cliquez sur les trois points" : "Menu masqué"}
              </span>
            </div>
          </div>

          {/* ---------------- controls ---------------- */}
          <div className="border-t border-line bg-[#fbfaf8] p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[15px] font-bold tracking-[-0.01em]">Réglages</h3>
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <RotateCcw size={11} /> Réinitialiser
              </button>
            </div>

            <div className="mt-5 border-t border-line/80 pt-5">
              <div className="flex items-center justify-between">
                <Label>Couleur</Label>
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-soft">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: color.hex }}
                  />
                  {color.name}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1.5" role="group" aria-label="Palette de couleurs">
                {COLORS.map((c) => {
                  const active = c.id === color.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor(c)}
                      title={`${c.name} · ${c.hex}`}
                      aria-label={c.name}
                      aria-pressed={active}
                      className={cn(
                        "relative flex aspect-square w-full items-center justify-center rounded-[8px] transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-1",
                        active && "ring-2 ring-ink ring-offset-2 ring-offset-[#fbfaf8]",
                      )}
                      style={{ background: c.hex }}
                    >
                      {active && (
                        <Check
                          size={11}
                          strokeWidth={3.2}
                          className={c.ink === "dark" ? "text-ink" : "text-white"}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 border-t border-line/80 pt-5">
              <div className="flex items-end justify-between gap-3">
                <label className="min-w-0 flex-1" htmlFor="folder-title">
                  <Label>Titre</Label>
                  <input
                    ref={titleRef}
                    id="folder-title"
                    className="field mt-2"
                    value={title}
                    maxLength={22}
                    placeholder="Shared"
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>
                <div>
                  <Label>Éléments</Label>
                  <div className="mt-2 flex h-[38px] items-center rounded-[11px] border border-line bg-white">
                    <button
                      type="button"
                      onClick={() => setCount(Math.max(0, count - 1))}
                      className="flex h-full w-8 items-center justify-center text-muted transition-colors hover:text-ink"
                      aria-label="Retirer un élément"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-7 text-center font-mono text-[12px] font-medium tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCount(Math.min(999, count + 1))}
                      className="flex h-full w-8 items-center justify-center text-muted transition-colors hover:text-ink"
                      aria-label="Ajouter un élément"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-line/80 pt-5">
              <div className="flex items-center justify-between gap-3">
                <Label>Taille</Label>
                <div className="flex rounded-lg border border-line bg-white p-0.5">
                  {([
                    ["sm", "S"],
                    ["md", "M"],
                    ["lg", "L"],
                  ] as [FolderSize, string][]).map(([s, label]) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={cn(
                        "h-7 w-8 rounded-[6px] text-[11px] font-semibold transition-colors",
                        size === s ? "bg-ink text-white" : "text-muted hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <Label>Arrondi</Label>
                  <span className="font-mono text-[10px] text-muted">{radius}px</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={40}
                  step={1}
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  aria-label="Arrondi des coins"
                  className="mt-3"
                  style={{ "--fill": `${pct}%` } as CSSProperties}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-[11px] border border-line bg-white px-3 py-2.5">
                <div>
                  <p className="text-[12px] font-medium text-ink">Menu contextuel</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">Les trois points du dossier</p>
                </div>
                <Switch checked={withMenu} onChange={setWithMenu} label="Afficher le menu contextuel" />
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-ink text-[12.5px] font-medium text-white transition-colors hover:bg-[#2b2b33]"
              >
                {copied ? <Check size={14} /> : <Copy size={13} />}
                {copied ? "JSX copié !" : "Copier le composant"}
              </button>
              <p className="text-center font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">
                React · sans dépendance
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
      {children}
    </span>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[22px] w-[38px] flex-none rounded-full transition-colors duration-200",
        checked ? "bg-ink" : "bg-[#ddd9d0]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-[3px] z-10 block h-4 w-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-[left] duration-200",
          checked ? "left-[19px]" : "left-[3px]",
        )}
      />
    </button>
  );
}
