/**
 * Petits utilitaires HTTP partagés par les routes.
 */

import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

/** Erreur applicative portant un code HTTP. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, message, details);
export const unauthorized = (message = "Authentification requise.") => new HttpError(401, message);
export const forbidden = (message = "Accès refusé.") => new HttpError(403, message);
export const notFound = (message = "Ressource introuvable.") => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);

/**
 * Valide `req.body` (ou une autre source) avec un schéma Zod.
 * Lève une HttpError 400 lisible en cas d'échec.
 */
export function parseBody<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw badRequest(
      "Données invalides.",
      result.error.issues.map((issue) => ({
        champ: issue.path.join(".") || "(racine)",
        message: issue.message,
      }))
    );
  }
  return result.data;
}

/** Enveloppe un handler async pour propager les erreurs au middleware d'erreur. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res, next).catch(next);
  };
}
