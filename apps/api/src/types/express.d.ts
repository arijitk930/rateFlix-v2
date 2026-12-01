import type { AccessTokenClaims } from "../lib/tokens";

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth / optionalAuth when a valid access token is present. */
      auth?: AccessTokenClaims;
    }
  }
}

export {};
