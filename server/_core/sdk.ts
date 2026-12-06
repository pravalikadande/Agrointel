import { COOKIE_NAME } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { jwtVerify, SignJWT } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";

const secret = () => {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must be set to a random value of at least 32 characters");
  return new TextEncoder().encode(value);
};

class LocalAuth {
  async createSessionToken(user: User) {
    return new SignJWT({ uid: user.id, role: user.role })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(user.id))
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(secret());
  }

  async authenticateRequest(req: Request): Promise<User | null> {
    const token = parseCookieHeader(req.headers.cookie ?? "")[COOKIE_NAME];
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
      const id = Number(payload.uid);
      if (!Number.isInteger(id) || id <= 0) return null;
      const user = await db.getUserById(id);
      return user ? { ...user, passwordHash: null } : null;
    } catch { return null; }
  }
}

export const sdk = new LocalAuth();
