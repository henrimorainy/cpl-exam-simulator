import type { TokenPayload } from "../lib/tokens";

declare global {
  namespace Express {
    interface Request {
      /** Renseigné par le middleware `requireAuth` */
      auth?: TokenPayload;
    }
  }
}

export {};
