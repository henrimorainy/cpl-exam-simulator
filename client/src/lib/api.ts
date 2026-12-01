/**
 * Client HTTP de l'API.
 *
 * Le jeton est conservé dans le stockage local et injecté automatiquement.
 * Toutes les erreurs sont converties en `ApiError` avec un message lisible
 * provenant du serveur.
 */

const TOKEN_KEY = "cpl.token";

export interface FieldError {
  champ: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  details?: FieldError[];

  constructor(status: number, message: string, details?: FieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    // Jeton expiré ou invalide : on nettoie pour forcer la reconnexion
    if (response.status === 401) setToken(null);
    throw new ApiError(
      response.status,
      typeof payload.error === "string" ? payload.error : "Une erreur est survenue.",
      payload.details as { champ: string; message: string }[] | undefined
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
};
