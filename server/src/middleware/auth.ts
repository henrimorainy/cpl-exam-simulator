/**
 * Middlewares d'authentification et d'autorisation.
 *
 *  • `requireAuth`  : jeton JWT valide obligatoire
 *  • `requireAdmin` : jeton valide + rôle ADMIN
 */

import type { NextFunction, Request, Response } from "express";
import { forbidden, unauthorized } from "../lib/http";
import { verifyToken } from "../lib/tokens";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(unauthorized("Jeton manquant. En-tête attendu : Authorization: Bearer <jeton>."));
    return;
  }

  const payload = verifyToken(header.slice("Bearer ".length).trim());
  if (!payload) {
    next(unauthorized("Jeton invalide ou expiré."));
    return;
  }

  req.auth = payload;
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  requireAuth(req, _res, (error?: unknown) => {
    if (error) return next(error);
    if (req.auth?.role !== "ADMIN") return next(forbidden("Réservé aux administrateurs."));
    next();
  });
}
