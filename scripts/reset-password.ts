import "dotenv/config";
import { randomUUID, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { drizzle } from "drizzle-orm/mysql2";
import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";

const scrypt = promisify(scryptCallback);

async function main() {
  const [emailArg, password] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing in .env");
  }

  if (!email || !password || password.length < 8) {
    throw new Error(
      "Usage: pnpm tsx scripts/reset-password.ts <email> <new-password>"
    );
  }

  const database = drizzle(process.env.DATABASE_URL);

  const existing = await database
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length === 0 || existing[0].role !== "officer") {
    throw new Error("Officer account not found.");
  }

  const salt = randomUUID().replaceAll("-", "");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const passwordHash = `scrypt:${salt}:${derived.toString("hex")}`;

  await database
    .update(users)
    .set({ passwordHash, loginMethod: "password" })
    .where(eq(users.email, email));

  console.log(`Password reset successful for ${email}.`);

  await database.$client.end();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});