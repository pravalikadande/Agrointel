# AgroIntel — Local Setup Guide

## 1. Install prerequisites

Install Node.js 20 LTS or newer from https://nodejs.org/.

Install pnpm:

```bash
corepack enable
corepack prepare pnpm@10.4.1 --activate
```

On Windows PowerShell, run the same commands as Administrator if Corepack needs permission.

## 2. Extract the project

Extract `AgroIntel-source.zip` to a folder such as `C:\Projects\agrointel-v2` on Windows or `~/Projects/agrointel-v2` on macOS/Linux. Open a terminal in that folder.

## 3. Install dependencies

```bash
pnpm install
```

## 4. Create local environment configuration

Create a file named `.env` in the project root. Do not commit it or share it publicly. Add the following keys and fill them with credentials from your authorized project/provider:

```env
DATABASE_URL=
JWT_SECRET=
VITE_APP_ID=
OAUTH_SERVER_URL=
VITE_OAUTH_PORTAL_URL=
BUILT_IN_FORGE_API_URL=
BUILT_IN_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_URL=
VITE_FRONTEND_FORGE_API_KEY=
VITE_APP_TITLE=AgroIntel
```

The ZIP intentionally does not contain the private Manus project configuration. Copying the old `.project-config.json` or its values into a public repository is unsafe because it contains credentials.

## 5. Prepare the database

Confirm that `DATABASE_URL` points to a MySQL/TiDB database that you are authorized to use. Then run:

```bash
pnpm db:push
```

This generates the Drizzle migration and applies the schema.

## 6. Start the development website

```bash
pnpm dev
```

Open the URL shown in the terminal, normally:

```text
http://localhost:3000
```

Keep this terminal open while using the site. Press `Ctrl+C` to stop it.

## 7. Validate the project

```bash
pnpm check
pnpm test
pnpm build
```

## 8. Run the production build locally

```bash
pnpm build
pnpm start
```

Then open `http://localhost:3000`.

## 9. Daily development workflow

```bash
cd path/to/agrointel-v2
pnpm install
pnpm dev
```

After changes:

```bash
pnpm check
pnpm test
```

## 10. Important security rules

- Never upload `.env`, database passwords, OAuth secrets, API keys, or `.project-config.json` to GitHub.
- Use separate development and production databases.
- Rotate credentials immediately if they are exposed.
- Do not use real Aadhaar numbers or sensitive farmer identity data during testing.
- Restrict production database and storage access to the server; do not put private keys in browser code.

## 11. What requires provider configuration

The website code is included, but authentication, protected database access, storage, OAuth callbacks, and built-in API integrations require valid provider credentials. Without those values, the UI can be inspected but login and live database workflows will not function.
