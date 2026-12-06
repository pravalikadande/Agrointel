AGROINTEL LOCAL AUTH PATCH

IMPORTANT: This is a set of replacement files for the existing project, not a complete project.

1. Your original project backup is already made. Keep it.
2. Copy the contents of this patch folder into your existing agrointel-v2 project folder.
3. Allow Windows to replace files when prompted.
4. Open LOCAL_AUTH_SETUP.md and follow the database migration + admin creation steps.
5. Do not overwrite your .env. Add/keep JWT_SECRET there; retain DATABASE_URL.
6. Run pnpm check, then pnpm dev.

Manus OAuth is replaced with local email/password login. Farmer registration is public. Officer/admin accounts are provisioned only by running scripts/create-user.ts from the project owner terminal.

The patch has NOT been run through a full TypeScript/build/test cycle here because the extracted ZIP has no node_modules installed. Run pnpm check in your Windows project and share the first error if any; do not proceed by guessing fixes.
