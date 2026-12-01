/**
 * Authentification : inscription, connexion, profil.
 *
 *  POST /api/auth/register  { email, password, firstName, lastName }
 *  POST /api/auth/login     { email, password }
 *  GET  /api/auth/me        (jeton requis)
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, conflict, forbidden, parseBody, unauthorized } from "../lib/http";
import { hashPassword, verifyPassword } from "../lib/password";
import { issueToken } from "../lib/tokens";
import { requireAuth } from "../middleware/auth";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.email("Adresse e-mail invalide.").max(190),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(200),
  firstName: z.string().trim().min(1, "Le prénom est requis.").max(80),
  lastName: z.string().trim().min(1, "Le nom est requis.").max(80),
});

const loginSchema = z.object({
  email: z.email("Adresse e-mail invalide."),
  password: z.string().min(1, "Le mot de passe est requis."),
});

/** Représentation publique d'un utilisateur (jamais de hash). */
function publicUser(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const body = parseBody(registerSchema, req.body);
    const email = body.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw conflict("Un compte existe déjà avec cette adresse e-mail.");

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(body.password),
        firstName: body.firstName,
        lastName: body.lastName,
        role: "CANDIDATE",
      },
    });

    res.status(201).json({ token: issueToken(user), user: publicUser(user) });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = parseBody(loginSchema, req.body);
    const email = body.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({ where: { email } });
    // Message volontairement identique dans les deux cas d'échec
    const invalid = unauthorized("Adresse e-mail ou mot de passe incorrect.");
    if (!user) throw invalid;
    if (!user.isActive) throw forbidden("Ce compte est désactivé. Contactez l'administrateur.");
    if (!(await verifyPassword(body.password, user.passwordHash))) throw invalid;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    res.json({ token: issueToken(updated), user: publicUser(updated) });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.sub } });
    if (!user) throw unauthorized("Compte introuvable.");
    if (!user.isActive) throw forbidden("Ce compte est désactivé.");
    res.json({ user: publicUser(user) });
  })
);
