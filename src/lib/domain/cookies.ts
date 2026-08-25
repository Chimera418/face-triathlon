/**
 * Cookie names only — deliberately free of any imports.
 *
 * Middleware runs in the Edge runtime, which has no `node:crypto`, so it must
 * be able to read this constant without pulling in `session.ts`.
 */
export const SESSION_COOKIE = "trialathon_admin";
