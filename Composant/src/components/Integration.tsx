import { useState } from "react";
import { Braces, Check, Copy, Layers, Sparkles, Terminal } from "lucide-react";
import SectionHead from "./SectionHead";
import type { FolderColor } from "../data/colors";
import { buildReactSnippet, CSS_SNIPPET } from "../utils/snippet";
import { cn } from "../utils/cn";

type Tab = "react" | "css" | "props";

type Seg = [string, string?];

const C = {
  kw: "#FF93B0",
  tag: "#8ED3FF",
  str: "#A9E7A1",
  prop: "#FFD08A",
  num: "#D9B8FF",
  punc: "#9C9CA8",
  base: "#ECECF1",
  com: "#71717F",
};

const PROPS_ROWS = [
  ["title", "string", '"Shared"', "Le libellé affiché sur le dossier."],
  ["count", "number", "12", "Le compteur d'éléments en dessous."],
  ["color", "FolderColor", "requis", "Teinte principale et ombre portée."],
  ["radius", "number", "26", "L'arrondi des coins, en pixels."],
  ["withMenu", "boolean", "false", "Affiche le menu des trois points."],
  ["className", "string", "—", "Classes CSS supplémentaires."],
];

export default function Integration({
  title,
  count,
  color,
  radius,
  withMenu,
  onCopy,
}: {
  title: string;
  count: number;
  color: FolderColor;
  radius: number;
  withMenu: boolean;
  onCopy: (text: string, message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("react");

  const plain = buildReactSnippet(title, count, color, radius, withMenu);
  const safeTitle = title.replace(/\\/g, "\\\\").replace(/"/g, '\\"').slice(0, 28) || "Dossier";

  const reactLines: Seg[][] = [
    [["import ", C.kw], ["FolderCard", C.tag], [" from ", C.kw], ['"folio/ui"', C.str], [";", C.punc]],
    [],
    [["export default function ", C.kw], ["SharedFolder", C.tag], ["() {", C.base]],
    [["  return (", C.base]],
    [["    <", C.punc], ["FolderCard", C.tag]],
    [["      ", C.base], ["title", C.prop], ["=", C.punc], ['"', C.punc], [safeTitle, C.str], ['"', C.punc]],
    [["      ", C.base], ["count", C.prop], ["=", C.punc], ["{", C.punc], [String(count), C.num], ["}", C.punc]],
    [["      ", C.base], ["color", C.prop], ["=", C.punc], ['"', C.punc], [color.hex, C.str], ['"', C.punc]],
    [["      ", C.base], ["radius", C.prop], ["=", C.punc], ["{", C.punc], [String(radius), C.num], ["}", C.punc]],
    [["      ", C.base], ["withMenu", C.prop], ...(withMenu ? [] : [["=", C.punc], ["{", C.punc], ["false", C.kw], ["}", C.punc]] as Seg[])],
    [["    />", C.punc]],
    [["  );", C.base]],
    [["}", C.base]],
  ];

  const copyCurrent = () => {
    if (tab === "css") onCopy(CSS_SNIPPET, "Le CSS du composant est copié.");
    else if (tab === "props") onCopy(PROPS_ROWS.map((r) => r.join(" · ")).join("\n"), "Les props sont copiées.");
    else onCopy(plain, "Le composant JSX est copié.");
  };

  return (
    <section id="integration" className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 md:py-24">
      <SectionHead
        eyebrow="03 — Intégration"
        title="Un dossier, trois lignes de code."
        sub="Copiez, collez, colorez. Le composant suit la largeur de son conteneur : 160 px ou 480 px, la silhouette et la typographie restent nettes."
        right={
          <div className="flex items-center gap-2 self-start rounded-full border border-line bg-white/70 px-3 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.13em] text-muted md:self-auto">
            <Terminal size={11} className="text-ink" /> prêt pour la prod
          </div>
        }
      />

      <div className="mt-9 overflow-hidden rounded-[28px] bg-[#15151b] text-white shadow-[0_40px_90px_-50px_rgba(24,18,30,.7)]">
        <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
          <div className="relative overflow-hidden p-6 sm:p-8 md:p-10">
            <div className="dot-grid-light pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative">
              <p className="flex items-center gap-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#FF93B0]">
                <span className="h-px w-5 bg-[#FF93B0]/60" />
                100 % composant
              </p>
              <h3 className="mt-4 font-display text-[26px] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-[30px]">
                Copiez. Collez.
                <br />
                Colorez.
              </h3>
              <p className="mt-3 max-w-[330px] text-[13px] leading-relaxed text-white/50">
                Pas de librairie graphique, pas de SVG externe. Juste du React, du CSS et un zeste
                de `container queries`.
              </p>

              <ul className="mt-6 space-y-3.5">
                {[
                  { icon: <Braces size={13} />, title: "Props typées", text: "TypeScript inclus, aucune configuration." },
                  { icon: <Sparkles size={13} />, title: "Silhouette maison", text: "Dossiers et documents dessinés en CSS." },
                  { icon: <Layers size={13} />, title: "Responsive par nature", text: "La typographie suit la largeur (cqw)." },
                ].map((f) => (
                  <li key={f.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-md border border-white/10 bg-white/[0.06] text-[#FF93B0]">
                      {f.icon}
                    </span>
                    <div>
                      <p className="text-[12.5px] font-medium text-white">{f.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/40">{f.text}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/35">Installation</p>
                <button
                  type="button"
                  onClick={() => onCopy("npm i folio-ui", "La commande d'installation est copiée.")}
                  className="group mt-2 flex w-full max-w-[330px] items-center justify-between gap-3 rounded-[11px] border border-white/10 bg-black/30 px-3.5 py-2.5 text-left transition-colors hover:border-white/20 hover:bg-black/40"
                >
                  <span className="flex items-center gap-2 font-mono text-[11.5px] text-white/80">
                    <span className="text-[#FF93B0]">$</span> npm i folio-ui
                  </span>
                  <Copy size={12} className="text-white/40 transition-colors group-hover:text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* code window */}
          <div className="flex min-w-0 flex-col border-t border-white/10 bg-[#101014] lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-2.5">
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                {([
                  ["react", "React"],
                  ["css", "CSS"],
                  ["props", "Props"],
                ] as [Tab, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    aria-pressed={tab === id}
                    className={cn(
                      "flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-mono text-[10.5px] transition-colors",
                      tab === id
                        ? "bg-white/[0.09] text-white"
                        : "text-white/40 hover:bg-white/[0.05] hover:text-white/75",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden font-mono text-[9.5px] text-white/30 sm:inline">
                  {tab === "react" ? "FolderCard.tsx" : tab === "css" ? "folder.css" : "props.md"}
                </span>
                <button
                  type="button"
                  onClick={copyCurrent}
                  className="flex h-7 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 text-[10.5px] text-white/70 transition-colors hover:bg-white/[0.09] hover:text-white"
                >
                  <Copy size={11} /> Copier
                </button>
              </div>
            </div>

            <div className="min-h-[352px] flex-1">
              {tab === "react" && (
                <pre className="code-scroll overflow-auto p-4 font-mono text-[11.5px] leading-[1.95] sm:p-5 sm:text-[12px]">
                  <code>
                    {reactLines.map((line, i) => (
                      <div key={i} className="flex gap-4">
                        <span className="w-4 flex-none select-none text-right text-white/20">
                          {i + 1}
                        </span>
                        <span className="min-w-0 whitespace-pre">
                          {line.length === 0 ? (
                            <span>&nbsp;</span>
                          ) : (
                            line.map((seg, j) => (
                              <span key={j} style={{ color: seg[1] ?? C.base }}>
                                {seg[0]}
                              </span>
                            ))
                          )}
                        </span>
                      </div>
                    ))}
                  </code>
                </pre>
              )}

              {tab === "css" && (
                <pre className="code-scroll overflow-auto p-4 font-mono text-[11.5px] leading-[1.95] sm:p-5 sm:text-[12px]">
                  <code>
                    {CSS_SNIPPET.split("\n").map((line, i) => {
                      const isComment = line.trim().startsWith("/*") || line.trim().startsWith("*");
                      const colonIndex = line.indexOf(":");
                      const isProp =
                        !isComment &&
                        colonIndex > -1 &&
                        !line.trim().startsWith("background") &&
                        !line.trim().startsWith("font") &&
                        !line.trim().startsWith("border") &&
                        !line.trim().startsWith("transition");
                      return (
                        <div key={i} className="flex gap-4">
                          <span className="w-4 flex-none select-none text-right text-white/20">
                            {i + 1}
                          </span>
                          <span className="whitespace-pre">
                            {isComment ? (
                              <span style={{ color: C.com }}>{line}</span>
                            ) : isProp ? (
                              <>
                                <span style={{ color: C.tag }}>
                                  {line.slice(0, colonIndex)}
                                </span>
                                <span style={{ color: C.punc }}>:</span>
                                <span style={{ color: C.str }}>{line.slice(colonIndex + 1)}</span>
                              </>
                            ) : (
                              <span style={{ color: "#D6D6DE" }}>{line}</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </code>
                </pre>
              )}

              {tab === "props" && (
                <div className="p-4 sm:p-5">
                  <div className="hidden grid-cols-[0.7fr_0.8fr_0.7fr_1.4fr] gap-3 border-b border-white/10 pb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-white/30 sm:grid">
                    <span>Prop</span>
                    <span>Type</span>
                    <span>Défaut</span>
                    <span>Description</span>
                  </div>
                  <ul>
                    {PROPS_ROWS.map(([name, type, def, desc]) => (
                      <li
                        key={name}
                        className="grid grid-cols-2 gap-1.5 border-b border-white/[0.06] py-2.5 sm:grid-cols-[0.7fr_0.8fr_0.7fr_1.4fr] sm:gap-3"
                      >
                        <span className="font-mono text-[11px] text-[#FFD08A]">{name}</span>
                        <span className="text-right font-mono text-[10.5px] text-[#D9B8FF] sm:text-left">
                          {type}
                        </span>
                        <span className="font-mono text-[10.5px] text-[#A9E7A1]">
                          {def === "requis" ? <span className="text-[#FF93B0]">{def}</span> : def}
                        </span>
                        <span className="col-span-2 text-[10.5px] leading-relaxed text-white/40 sm:col-span-1">
                          {desc}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-white/30">
                    <Check size={10} className="text-emerald-400" /> Accessible par défaut · aria et
                    focus visibles
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-white/25">
              <span>UTF-8 · TypeScript</span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> MIT
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
