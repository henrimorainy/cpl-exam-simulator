/**
 * Connexion et inscription.
 */

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { MdFlightTakeoff } from "react-icons/md";
import { Button, Card, Field } from "../components/ui";
import { ApiError } from "../lib/api";
import { useAuth } from "../store/auth";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const login = useAuth((s) => s.login);
  const register = useAuth((s) => s.register);

  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);
    try {
      if (isRegister) {
        await register(form);
      } else {
        await login(form.email, form.password);
      }
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.details) {
          setFieldErrors(Object.fromEntries(err.details.map((d) => [d.champ, d.message])));
        }
      } else {
        setError("Impossible de contacter le serveur.");
      }
    } finally {
      setBusy(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5 py-12">
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white shadow-soft">
            <MdFlightTakeoff size={28} />
          </div>
          <h1 className="text-2xl font-light tracking-tight text-ink">
            {isRegister ? "Créer un compte" : "Connexion"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {isRegister
              ? "Préparez l'examen théorique CPL en conditions réelles."
              : "Reprenez votre préparation là où vous l'avez laissée."}
          </p>
        </div>

        <Card className="md:p-7">
          <form onSubmit={onSubmit} className="space-y-4">
            {isRegister && (
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Prénom"
                  name="firstName"
                  autoComplete="given-name"
                  value={form.firstName}
                  onChange={set("firstName")}
                  error={fieldErrors.firstName}
                  required
                />
                <Field
                  label="Nom"
                  name="lastName"
                  autoComplete="family-name"
                  value={form.lastName}
                  onChange={set("lastName")}
                  error={fieldErrors.lastName}
                  required
                />
              </div>
            )}

            <Field
              label="Adresse e-mail"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="pilote@exemple.mg"
              value={form.email}
              onChange={set("email")}
              error={fieldErrors.email ?? fieldErrors[""]}
              required
            />

            <Field
              label="Mot de passe"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={form.password}
              onChange={set("password")}
              error={fieldErrors.password}
              hint={isRegister ? "8 caractères minimum." : undefined}
              required
            />

            {error && (
              <p className="rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" full disabled={busy}>
              {busy ? "Veuillez patienter…" : isRegister ? "Créer mon compte" : "Se connecter"}
            </Button>
          </form>
        </Card>

        <p className="mt-5 text-center text-sm text-muted">
          {isRegister ? "Vous avez déjà un compte ?" : "Pas encore de compte ?"}{" "}
          <button
            onClick={() => navigate(isRegister ? "/connexion" : "/inscription")}
            className="font-semibold text-navy hover:underline"
          >
            {isRegister ? "Se connecter" : "Créer un compte"}
          </button>
        </p>
      </div>
    </div>
  );
}
