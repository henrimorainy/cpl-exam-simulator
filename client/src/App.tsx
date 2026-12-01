/**
 * Routes de l'application et garde d'authentification.
 */

import { useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import { AuthPage } from "./pages/Auth";
import { DashboardPage } from "./pages/Dashboard";
import { ExamPage } from "./pages/Exam";
import { HistoryPage } from "./pages/History";
import { PapersPage } from "./pages/Papers";
import { ResultsPage } from "./pages/Results";
import { useAuth } from "./store/auth";

/** Pages accessibles une fois connecté, avec l'en-tête de navigation. */
function Shell({ children }: { children: ReactNode }) {
  return <Layout>{children}</Layout>;
}

/** Redirige vers la connexion si aucun utilisateur n'est authentifié. */
function Protected({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  const loading = useAuth((s) => s.loading);
  const location = useLocation();

  if (loading) return <Spinner label="Ouverture de votre session…" />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Pages publiques : renvoie un utilisateur déjà connecté vers l'accueil. */
function PublicOnly({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  const loading = useAuth((s) => s.loading);

  if (loading) return <Spinner label="Chargement…" />;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const hydrate = useAuth((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <Routes>
      <Route
        path="/connexion"
        element={
          <PublicOnly>
            <AuthPage mode="login" />
          </PublicOnly>
        }
      />
      <Route
        path="/inscription"
        element={
          <PublicOnly>
            <AuthPage mode="register" />
          </PublicOnly>
        }
      />

      <Route
        path="/"
        element={
          <Protected>
            <Shell>
              <DashboardPage />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/epreuves"
        element={
          <Protected>
            <Shell>
              <PapersPage />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/historique"
        element={
          <Protected>
            <Shell>
              <HistoryPage />
            </Shell>
          </Protected>
        }
      />
      <Route
        path="/examen/:id"
        element={
          <Protected>
            <ExamPage />
          </Protected>
        }
      />
      <Route
        path="/resultats/:id"
        element={
          <Protected>
            <Shell>
              <ResultsPage />
            </Shell>
          </Protected>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
