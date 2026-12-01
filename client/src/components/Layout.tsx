/**
 * Coquille de l'application : en-tête avec navigation.
 */

import type { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { MdFlightTakeoff, MdLogout } from "react-icons/md";
import { useAuth } from "../store/auth";

const LINKS = [
  { to: "/", label: "Accueil", end: true },
  { to: "/epreuves", label: "Épreuves", end: false },
  { to: "/historique", label: "Historique", end: false },
];

export function Layout({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-5 md:px-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 text-navy"
            aria-label="Accueil"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
              <MdFlightTakeoff size={20} />
            </span>
            <span className="hidden text-base font-semibold tracking-tight sm:block">
              CPL Simulator
            </span>
          </button>

          <nav className="flex flex-1 items-center gap-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive ? "bg-canvas text-ink" : "text-muted hover:text-ink"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold leading-tight text-ink">
                {user ? `${user.firstName} ${user.lastName}` : ""}
              </div>
              <div className="text-xs text-muted">{user?.email}</div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate("/connexion");
              }}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="rounded-xl p-2.5 text-muted transition hover:bg-canvas hover:text-ink"
            >
              <MdLogout size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line/70 py-6">
        <div className="mx-auto w-full max-w-6xl px-5 text-xs text-muted md:px-8">
          Simulateur d'examen théorique CPL — les résultats ne constituent pas une attestation officielle.
        </div>
      </footer>
    </div>
  );
}
