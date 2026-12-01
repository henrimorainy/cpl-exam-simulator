/**
 * Jetons de session (JWT HS256) signés avec `JWT_SECRET`.
 *
 * Implémentation sans dépendance : un JWT HS256 tient en ~40 lignes et évite
 * d'ajouter une bibliothèque pour un unique algorithme.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export interface TokenPayload {
  sub: string; // id utilisateur
  role: "CANDIDATE" | "ADMIN";
  iat: number;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 16) {
    throw new Error(
      "JWT_SECRET manquant ou trop court (16 caractères minimum). " +
        "Ajoutez-le dans server/.env — voir .env.example."
    );
  }
  return value;
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

/** Émet un jeton pour un utilisateur. */
export function issueToken(
  user: { id: string; role: string },
  ttlSeconds = DEFAULT_TTL_SECONDS
): string {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role === "ADMIN" ? "ADMIN" : "CANDIDATE",
    iat: now,
    exp: now + ttlSeconds,
  };
  const body = base64url(JSON.stringify(payload));
  return `${header}.${body}.${sign(`${header}.${body}`)}`;
}

/** Vérifie un jeton ; renvoie null s'il est invalide ou expiré. */
export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;

  const expected = Buffer.from(sign(`${header}.${body}`));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) return null;
    if (typeof payload.sub !== "string") return null;
    return payload;
  } catch {
    return null;
  }
}
