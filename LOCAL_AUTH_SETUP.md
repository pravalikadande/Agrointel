# AgroIntel local authentication setup

This patch replaces Manus OAuth with local email/password authentication. Farmer self-registration is enabled. Officer and administrator accounts must be provisioned by the project owner; a user cannot select or promote themselves to those roles.

## 1. Environment

Keep your existing `DATABASE_URL`. Add a strong random `JWT_SECRET` (at least 32 characters) to `.env`:

```env
JWT_SECRET="replace-with-a-long-random-secret-of-at-least-32-characters"
```

Do not commit `.env` or share its password/secret.

## 2. Database migration

Run this SQL once in MySQL Workbench against the `agrointel` database:

```sql
USE agrointel;
ALTER TABLE users ADD COLUMN passwordHash VARCHAR(255) NULL;
CREATE UNIQUE INDEX users_email_unique ON users(email);
```

If `passwordHash` already exists, skip that ALTER statement. If the unique-index command reports duplicate emails, inspect and resolve duplicates before retrying. The migration file is also included at `drizzle/migrations/0002_local_auth.sql`.

## 3. Create the first administrator

From the project root:

```powershell
pnpm tsx scripts/create-user.ts admin@example.com "Use-A-Strong-Password" admin "AgroIntel Administrator"
```

Create an officer account the same way, using `officer` as the third argument. Only the project owner should run this command. There is no public officer/admin registration.

## 4. Run

```powershell
pnpm check
pnpm dev
```

Open `http://localhost:3000`. Farmers can register. Admin and officer accounts log in from their respective portal cards.

## Notes

- Existing OAuth-created users have no local password. Create a separate local account for them or implement a controlled password-reset process before using those accounts locally.
- `passwordHash` uses Node.js scrypt with a per-user random salt. The raw password is never stored.
- This patch does not replace the project's existing AI, map, file-storage, or external API integrations. Those may still require their own provider configuration.
- For production deployment, use HTTPS, a strong private JWT secret, backups, rate limiting, and an audited account-provisioning process.
