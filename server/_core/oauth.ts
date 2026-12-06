// Manus OAuth has been retired. Local email/password authentication is exposed
// through the tRPC auth router; this file intentionally registers no OAuth route.
import type { Express } from "express";
export function registerOAuthRoutes(_app: Express) { /* no external OAuth routes */ }
