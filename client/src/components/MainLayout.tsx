/**
 * Coquille de l'application connectée.
 *
 * Une seule colonne de contenu, sans en-tête ni pied de page : la sidebar
 * porte la navigation et le compte, le contenu est injecté par le routeur.
 *
 *   ┌──────────────┬─────────────────────────────────────────┐
 *   │  Sidebar     │  MainLayout (page courante)             │
 *   │  · menus     │                                         │
 *   │  · compte    │                                         │
 *   └──────────────┴─────────────────────────────────────────┘
 *
 * Le composant ne décide pas de ce qu'il affiche : il reçoit `children`.
 * Il peut être utilisé seul (dans un `<Route element=…>`) ou autour d'une
 * page, les deux formes passent par le même rendu.
 */

import { useState, type ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { MdDashboard, MdHistory, MdLibraryBooks, MdFlightTakeoff, MdClose, MdMenu } from "react-icons/md";
import { Sidebar, type SidebarAccount, type SidebarItem } from "./Sidebar";
import { useAuth } from "../store/auth";

/** Menus de l'application. */
const NAV_ITEMS: SidebarItem[] = [
  { to: "/", label: "Tableau de bord", icon: <MdDashboard size={20} />, end: true },
  { to: "/epreuves", label: "Épreuves", icon: <MdLibraryBooks size={20} /> },
  { to: "/historique", label: "Historique", icon: <MdHistory size={20} /> },
];

/** Marque affichée en tête de barre. */
function Brand() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate("/")}
      className="flex items-center gap-2.5 text-navy"
      aria-label="Tableau de bord"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-navy text-white">
        <MdFlightTakeoff size={22} aria-hidden="true" />
      </span>
      <span className="text-base font-semibold tracking-tight">CPL Simulator</span>
    </button>
  );
}

interface MainLayoutProps {
  /** Contenu de la page. Facultatif si le composant sert de route parente. */
  children?: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const account: SidebarAccount | null = user
    ? { firstName: user.firstName, lastName: user.lastName, email: user.email }
    : null;

  function handleLogout() {
    logout();
    navigate("/connexion");
  }

  const sidebar = (
    <Sidebar
      items={NAV_ITEMS}
      account={account}
      onLogout={handleLogout}
      brand={<Brand />}
      footerNote="Simulateur d'examen théorique CPL"
    />
  );

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* ── Sidebar fixe, écrans larges ── */}
      <div className="hidden w-72 shrink-0 border-r border-line/70 md:block">{sidebar}</div>

      {/* ── Sidebar en tiroir, écrans étroits ── */}
      {drawerOpen && (
        <>
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-40 bg-ink/30 md:hidden"
          />
          <div className="fixed inset-y-0 left-0 z-50 w-72 shadow-soft md:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Fermer le menu"
              className="absolute right-3 top-5 z-10 rounded-xl p-2 text-muted transition hover:bg-canvas hover:text-ink"
            >
              <MdClose size={20} />
            </button>
            {sidebar}
          </div>
        </>
      )}

      {/* ── Contenu ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bouton d'ouverture du tiroir, uniquement sur écrans étroits */}
        <div className="flex h-16 shrink-0 items-center gap-3 px-4 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Ouvrir le menu"
            className="rounded-xl bg-white p-2.5 text-ink shadow-soft"
          >
            <MdMenu size={20} />
          </button>
          <span className="text-sm font-semibold text-ink">CPL Simulator</span>
        </div>

        <main
          key={location.pathname}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
