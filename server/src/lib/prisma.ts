/**
 * Instance Prisma Client partagée par toute l'API.
 *
 * Une seule connexion réutilisée entre les requêtes ; en développement,
 * `tsx watch` recharge le module et la connexion est recréée.
 *
 * NB : le client Prisma doit avoir été généré au préalable
 *      (`npm run prisma:generate`, fait automatiquement par
 *      `prisma migrate dev`).
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "production" ? ["error"] : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
