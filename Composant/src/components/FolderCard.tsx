import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Copy, Pencil, Share2, Trash } from "lucide-react";
import { cn } from "../utils/cn";
import type { FolderColor } from "../data/colors";

export type FolderAction = "rename" | "share" | "duplicate" | "delete";

type FolderCardProps = {
  title: string;
  count: number;
  color: FolderColor;
  radius?: number;
  withMenu?: boolean;
  className?: string;
  style?: CSSProperties;
  onAction?: (action: FolderAction) => void;
};

const SHEETS = [
  { lines: [86, 64, 78, 44], className: "paper-1", z: 2 },
  { lines: [78, 58, 72, 40], className: "paper-2", z: 3 },
  { lines: [90, 68, 82, 52], className: "paper-3", z: 2 },
];

export default function FolderCard({
  title,
  count,
  color,
  radius = 26,
  withMenu = false,
  className,
  style,
  onAction,
}: FolderCardProps) {
  const gid = useId().replace(/:/g, "");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const vars = {
    "--folder-hex": color.hex,
    "--folder-deep": color.deep,
    "--folder-ink": color.ink === "dark" ? "#241B0C" : "#ffffff",
    "--folder-ink-soft": color.ink === "dark" ? "rgba(36,27,12,.62)" : "rgba(255,255,255,.82)",
    "--folder-shadow": `${color.hex}4d`,
    "--folder-radius": `${radius}px`,
    ...style,
  } as CSSProperties;

  const trigger = (action: FolderAction) => {
    setOpen(false);
    onAction?.(action);
  };

  return (
    <div
      ref={wrapRef}
      className={cn("folder group/folder", className)}
      style={vars}
      aria-label={`Dossier ${title}, ${count} éléments`}
    >
      <div className="folder-back" aria-hidden="true">
        <svg viewBox="0 0 300 198" preserveAspectRatio="none" role="presentation">
          <defs>
            <linearGradient id={`g-${gid}`} x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0%" stopColor="var(--folder-hex)" />
              <stop offset="100%" stopColor="var(--folder-deep)" />
            </linearGradient>
          </defs>
          <path
            d="M0 38C0 13 13 0 39 0H124C140 0 145 22 169 22H262C287 22 300 35 300 60V158C300 184 287 198 261 198H39C13 198 0 184 0 158V38Z"
            fill={`url(#g-${gid})`}
          />
        </svg>
      </div>

      <div className="folder-papers" aria-hidden="true">
        {SHEETS.map((sheet, i) => (
          <div
            key={i}
            className={cn("paper", sheet.className)}
            style={{ zIndex: sheet.z }}
          >
            {sheet.lines.map((w, j) => (
              <span key={j} className="paper-line" style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>

      <div className="folder-front">
        <div className="folder-head">
          <h3 className="folder-title">{title}</h3>

          {withMenu ? (
            <button
              type="button"
              className="folder-dots folder-dots--button"
              aria-label="Options du dossier"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={(e) => {
                e.stopPropagation();
                setOpen((v) => !v);
              }}
            >
              <Dots />
            </button>
          ) : (
            <span className="folder-dots" aria-hidden="true">
              <Dots />
            </span>
          )}
        </div>

        <span className="folder-count">{count}</span>

        {open && (
          <div className="folder-menu" role="menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" role="menuitem" onClick={() => trigger("rename")}>
              <Pencil size={13} strokeWidth={2.2} /> Renommer
            </button>
            <button type="button" role="menuitem" onClick={() => trigger("share")}>
              <Share2 size={13} strokeWidth={2.2} /> Partager
            </button>
            <button type="button" role="menuitem" onClick={() => trigger("duplicate")}>
              <Copy size={13} strokeWidth={2.2} /> Dupliquer
            </button>
            <span className="folder-menu-sep" />
            <button
              type="button"
              role="menuitem"
              className="folder-menu-danger"
              onClick={() => trigger("delete")}
            >
              <Trash size={13} strokeWidth={2.2} /> Supprimer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Dots() {
  return (
    <span className="folder-dots-glyph">
      <i />
      <i />
      <i />
    </span>
  );
}
