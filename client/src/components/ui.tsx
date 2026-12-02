/**
 * Composants d'interface partagés — style flat, coins 20 px, ombre douce.
 */

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { MdArrowBack } from "react-icons/md";

/* ─────────────── Mise en page ─────────────── */

/**
 * Largeur maximale du contenu des pages.
 *
 * C'est LE réglage à toucher pour élargir ou resserrer toute l'application :
 * une seule valeur, ici, sans rien changer ailleurs. `max-w-full` = pleine
 * largeur sans plafond.
 *
 *   "max-w-[900px]"   colonne étroite
 *   "max-w-[1100px]"  réglage actuel (dense, lisible)
 *   "max-w-[1280px]"  large
 *   "max-w-full"      aucun plafond
 *
 * Pourquoi 1100 : la colonne de droite fait 19 rem et le texte des cartes
 * reste lisible en dessous de ~75 caractères par ligne. Au-delà, l'œil perd
 * le début de ligne en revenant à la gauche.
 */
export const PAGE_WIDTH = "max-w-[1100px]";

export function Page({
  children,
  width = PAGE_WIDTH,
}: {
  children: ReactNode;
  width?: string;
}) {
  return (
    <div className={`mx-auto w-full ${width} px-5 py-8 md:px-8 md:py-10 xl:px-12`}>{children}</div>
  );
}

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-light tracking-tight text-ink md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted md:text-base">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/* ─────────────── Blocs ─────────────── */

export function Card({
  children,
  className = "",
  as = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li";
}) {
  const Tag = as;
  return (
    <Tag className={`rounded-card bg-white p-5 shadow-soft md:p-6 ${className}`}>{children}</Tag>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
      {children}
    </h2>
  );
}

/* ─────────────── Boutons ─────────────── */

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-turquoise text-white hover:brightness-[0.96] shadow-soft",
  secondary: "bg-white text-ink border border-line hover:bg-canvas shadow-soft",
  ghost: "text-muted hover:text-ink hover:bg-canvas",
  danger: "bg-coral text-white hover:brightness-[0.96] shadow-soft",
};

export function Button({
  variant = "primary",
  size = "md",
  full,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  full?: boolean;
}) {
  const sizes = {
    sm: "px-3.5 py-2 text-sm rounded-xl",
    md: "px-5 py-2.5 text-sm rounded-xl",
    lg: "px-7 py-3.5 text-base rounded-2xl",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-semibold transition
        disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]} ${sizes[size]}
        ${full ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* ─────────────── Champs ─────────────── */

export function Field({
  label,
  error,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
}) {
  const id = props.id ?? props.name ?? label;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink
          placeholder:text-muted/70 transition focus:border-turquoise focus:outline-none
          focus:ring-2 focus:ring-turquoise/25
          ${error ? "border-coral" : "border-line"}`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-coral">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/* ─────────────── Indicateurs ─────────────── */

const TONES = {
  turquoise: "bg-turquoise",
  sun: "bg-sun",
  orange: "bg-orange",
  coral: "bg-coral",
  navy: "bg-navy",
  sky: "bg-sky",
} as const;

export type Tone = keyof typeof TONES;

export function Progress({
  value,
  tone = "turquoise",
  height = "h-2",
}: {
  value: number;
  tone?: Tone;
  height?: string;
}) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-line ${height}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${TONES[tone]}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Badge({
  children,
  tone = "turquoise",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const soft: Record<Tone, string> = {
    turquoise: "bg-turquoise/12 text-[#2f9a9d]",
    sun: "bg-sun/18 text-[#a97a14]",
    orange: "bg-orange/14 text-[#b8621f]",
    coral: "bg-coral/12 text-[#c4453a]",
    navy: "bg-navy/10 text-navy",
    sky: "bg-sky/14 text-[#1f7fae]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${soft[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  unit,
  tone = "turquoise",
  icon,
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: Tone;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-card bg-white p-5 shadow-soft">
      {icon && (
        <div className={`mb-3 inline-flex rounded-xl p-2.5 text-white ${TONES[tone]}`}>{icon}</div>
      )}
      <div className="numeral text-4xl text-ink">
        {value}
        {unit && <span className="ml-1 text-lg font-normal text-muted">{unit}</span>}
      </div>
      <div className="mt-1 text-xs font-medium uppercase tracking-wider text-muted">{label}</div>
    </div>
  );
}

/* ─────────────── Divers ─────────────── */

export function BackLink({ onClick, children = "Retour" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
    >
      <MdArrowBack size={18} />
      {children}
    </button>
  );
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-turquoise border-t-transparent" />
      {label}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl rounded-card bg-white px-6 py-14 text-center shadow-soft">
      {icon && (
        <div className="mx-auto mb-4 inline-flex rounded-2xl bg-turquoise/10 p-4 text-turquoise">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
