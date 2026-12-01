import "dotenv/config";
import express from "express";
import cors from "cors";
import { HttpError } from "./lib/http";
import { authRouter } from "./routes/auth";
import { papersRouter, sessionsRouter } from "./routes/exams";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

/* ─────────────── Santé ─────────────── */

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/* ─────────────── Routes ─────────────── */

app.use("/api/auth", authRouter);
app.use("/api/papers", papersRouter);
app.use("/api/sessions", sessionsRouter);

/* ─────────────── 404 ─────────────── */

app.use((_req, res) => {
  res.status(404).json({ error: "Route introuvable." });
});

/* ─────────────── Erreurs ─────────────── */

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({
        error: error.message,
        ...(error.details ? { details: error.details } : {}),
      });
      return;
    }

    console.error("[ERREUR]", error);
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  console.log(`API sur http://localhost:${port}`);
  console.log(`  GET  /api/health`);
  console.log(`  POST /api/auth/register | /api/auth/login`);
  console.log(`  GET  /api/papers`);
  console.log(`  POST /api/sessions`);
});

export default app;
