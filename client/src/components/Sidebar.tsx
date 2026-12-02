/**
 * Barre latérale de l'application.
 *
 * Deux zones :
 *   1. les menus de navigation, en haut ;
 *   2. le compte connecté, en pied de barre (nom, courriel, déconnexion).
 *
 * Composant purement présentationnel : il reçoit la liste des menus et le
 * compte à afficher. Aucune connaissance du routage ni de l'état global.
 */

import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { MdLogout } from "react-icons/md";

export interface SidebarItem {
  /** Chemin de destination (`/`, `/epreuves`…) */
  to: string;
  label: string;
  /** Icône react-icons, déjà dimensionnée par l'appelant */
  icon: ReactNode;
  /** N'activer la surbrillance que sur le chemin exact */
  end?: boolean;
  /** Compteur discret (nombre d'épreuves, de sessions…) */
  badge?: number | string;
}

export interface SidebarAccount {
  firstName: string;
  lastName: string;
  email: string;
}

interface SidebarProps {
  items: SidebarItem[];
  account: SidebarAccount | null;
  onLogout: () => void;
  /** Marque de l'application, en tête de barre */
  brand?: ReactNode;
  /** Pied de barre supplémentaire sous le compte (version, mention légale…) */
  footerNote?: ReactNode;
}

/** Initiales du compte, pour l'avatar. */
function initials(account: SidebarAccount): string {
  return `${account.firstName.charAt(0)}${account.lastName.charAt(0)}`.toUpperCase();
}

export function Sidebar({ items, account, onLogout, brand, footerNote }: SidebarProps) {
  return (
    <aside className="flex h-full w-full flex-col bg-white">
      {/* ── Marque ── */}
      <div className="flex h-20 shrink-0 items-center px-6">{brand}</div>

      {/* ── Menus ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Navigation principale">
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition",
                    isActive
                      ? "bg-canvas text-navy"
                      : "text-muted hover:bg-canvas/70 hover:text-ink",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={[
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition",
                        isActive ? "bg-navy text-white" : "bg-canvas text-muted group-hover:text-ink",
                      ].join(" ")}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && item.badge !== 0 && (
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-muted">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* ── Pied : compte connecté ── */}
      <div className="shrink-0 border-t border-line/70 p-3">
        {account ? (
          <div className="rounded-2xl bg-canvas p-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white"
                aria-hidden="true"
              >
                {initials(account)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight text-ink">
                  {account.firstName} {account.lastName}
                </p>
                <p className="truncate text-xs text-muted" title={account.email}>
                  {account.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-muted transition hover:text-coral"
            >
              <MdLogout size={16} aria-hidden="true" />
              Se déconnecter
            </button>
          </div>
        ) : (
          <div className="h-10" aria-hidden="true" />
        )}

        {footerNote && <div className="mt-3 px-1 text-[11px] leading-snug text-muted">{footerNote}</div>}
      </div>
    </aside>
  );
}
