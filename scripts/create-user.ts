import "dotenv/config";
import { randomUUID, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { drizzle } from "drizzle-orm/mysql2";
import { users } from "../drizzle/schema";

const scrypt = promisify(scryptCallback);
async function main() {
  const [emailArg, password, roleArg, ...nameParts] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  const name = nameParts.join(" ").trim() || (roleArg === "admin" ? "AgroIntel Administrator" : "AgroIntel Officer");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing in .env");
  if (!email || !password || !["admin", "officer"].includes(roleArg ?? "")) throw new Error('Usage: pnpm tsx scripts/create-user.ts <email> <password> <admin|officer> [full name]');
  if (password.length < 8) throw new Error("Password must contain at least 8 characters.");
  const salt = randomUUID().replaceAll("-", "");
  const derived = await scrypt(password, salt, 64) as Buffer;
  const passwordHash = `scrypt:${salt}:${derived.toString("hex")}`;
  const database = drizzle(process.env.DATABASE_URL);
  await database.insert(users).values({ openId: `local_${randomUUID()}`, name, email, passwordHash, role: roleArg as "admin" | "officer", loginMethod: "password", lastSignedIn: new Date() });
  console.log(`${roleArg} account created for ${email}. Keep the credentials private.`);
  process.exit(0);
}
main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
