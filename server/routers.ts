import {
  randomUUID,
  randomBytes,
  createHash,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

import { promisify } from "node:util";
import nodemailer from "nodemailer";

import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { agroIntelRouter } from "./routers/agrointel";

const scrypt = promisify(scryptCallback);

// ================= PASSWORD HASHING =================

async function hashPassword(password: string) {
  const salt = randomUUID().replaceAll("-", "");

  const derived = (await scrypt(password, salt, 64)) as Buffer;

  return `scrypt:${salt}:${derived.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split(":");

  if (scheme !== "scrypt" || !salt || !hash) {
    return false;
  }

  const actual = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");

  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(320)
  .transform((value) => value.toLowerCase());

// ================= EMAIL CONFIGURATION =================

const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT || 587) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ================= APP ROUTER =================

export const appRouter = router({
  system: systemRouter,

  auth: router({
    // ================= CURRENT USER =================

    me: publicProcedure.query(({ ctx }) => ctx.user),

    // ================= REGISTRATION =================

    register: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2).max(160),
          email: emailSchema,
          password: z.string().min(8).max(128),
          role: z.enum(["farmer", "officer"]),
          officerInviteCode: z.string().optional(),
          preferredLanguage: z.string().max(12).optional(),
          mobileNumber: z.string().max(32).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (
          input.role === "officer" &&
          (
            !process.env.OFFICER_INVITE_CODE ||
            input.officerInviteCode !== process.env.OFFICER_INVITE_CODE
          )
        ) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Officer registration requires a valid invitation code.",
          });
        }

        if (await db.getUserByEmail(input.email)) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "An account with this email already exists.",
          });
        }

        const user = await db.createLocalUser({
          openId: `local_${randomUUID()}`,
          name: input.name,
          email: input.email,
          passwordHash: await hashPassword(input.password),
          role: input.role,
        });

        if (!user) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Could not create account.",
          });
        }

        if (input.preferredLanguage || input.mobileNumber) {
          await db.upsertProfile({
            userId: user.id,
            preferredLanguage: input.preferredLanguage || "en",
            mobileNumber: input.mobileNumber,
          });
        }

        const { passwordHash: _hash, ...safeUser } = user;

return safeUser;

        
      }),

    // ================= LOGIN =================

    login: publicProcedure
      .input(
        z.object({
          email: emailSchema,
          password: z.string().min(1).max(128),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserByEmail(input.email);

        if (
          !user?.passwordHash ||
          !(await verifyPassword(input.password, user.passwordHash))
        ) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Invalid email or password.",
          });
        }

        await db.updateLastSignedIn(user.id);

        const token = await sdk.createSessionToken(user);

        ctx.res.cookie(COOKIE_NAME, token, {
          ...getSessionCookieOptions(ctx.req),
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        const { passwordHash: _hash, ...safeUser } = user;

        return safeUser;
      }),

    // ================= FORGOT PASSWORD =================

    requestPasswordReset: publicProcedure
      .input(
        z.object({
          email: emailSchema,
        })
      )
      .mutation(async ({ input }) => {
        const genericMessage =
          "If an account exists with this email, a password reset link will be sent.";

        const user = await db.getUserByEmail(input.email);

        // Do not reveal whether an email exists.
        if (!user || !user.passwordHash || !user.email) {
          return {
            success: true,
            message: genericMessage,
          };
        }

        // Generate a secure random token.
        const token = randomBytes(32).toString("hex");

        // Store only the SHA-256 hash in the database.
        const tokenHash = createHash("sha256")
          .update(token)
          .digest("hex");

        // Link expires in 30 minutes.
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

        await db.createPasswordResetToken({
          userId: user.id,
          tokenHash,
          expiresAt,
        });

        const baseUrl = (
          process.env.APP_BASE_URL || "http://localhost:3000"
        ).replace(/\/+$/, "");

        const resetLink =
          `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

        const safeName = String(user.name || "User").replace(
          /[&<>"']/g,
          (character) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[character]!
        );

        await mailTransporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: user.email,
          subject: "AgroIntel - Password Reset",

          text: `Hello ${user.name || "User"},

We received a request to reset your AgroIntel password.

Open the following link to create a new password:

${resetLink}

This link expires in 30 minutes.

If you did not request this, you can ignore this email.`,

          html: `
            <div style="font-family:Arial,sans-serif;max-width:550px;margin:auto;padding:25px;">
              <h2 style="color:#123F30;">AgroIntel Password Reset</h2>

              <p>Hello ${safeName},</p>

              <p>
                We received a request to reset your AgroIntel password.
              </p>

              <a
                href="${resetLink}"
                style="
                  display:inline-block;
                  background:#123F30;
                  color:white;
                  padding:13px 22px;
                  text-decoration:none;
                  border-radius:8px;
                "
              >
                Reset Password
              </a>

              <p>This link expires in 30 minutes.</p>

              <p>
                If you did not request this, you can ignore this email.
              </p>
            </div>
          `,
        });

        return {
          success: true,
          message: genericMessage,
        };
      }),

    // ================= RESET PASSWORD =================

    resetPassword: publicProcedure
      .input(
        z.object({
          token: z.string().min(1),
          newPassword: z.string().min(8).max(128),
        })
      )
      .mutation(async ({ input }) => {
        const tokenHash = createHash("sha256")
          .update(input.token)
          .digest("hex");

        const resetRecord =
          await db.getPasswordResetToken(tokenHash);

        if (
          !resetRecord ||
          resetRecord.usedAt ||
          new Date(resetRecord.expiresAt).getTime() <= Date.now()
        ) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "This password reset link is invalid or expired.",
          });
        }

        const user = await db.getUserById(resetRecord.userId);

        if (!user) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "This password reset link is invalid or expired.",
          });
        }

        const newHash = await hashPassword(input.newPassword);

        await db.updateUserPassword(user.id, newHash);

        await db.markPasswordResetTokenUsed(resetRecord.id);

        return {
          success: true,
          message: "Password updated successfully. Please log in.",
        };
      }),

    // ================= LOGOUT =================

    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(COOKIE_NAME, {
        ...getSessionCookieOptions(ctx.req),
        maxAge: -1,
      });

      return { success: true } as const;
    }),
  }),

  agroIntel: agroIntelRouter,
});

export type AppRouter = typeof appRouter;