# AGENTS.md

## Cursor Cloud specific instructions

### Overview

April Coffee POS — a full-stack Nuxt 3 Point of Sale app (Vue 3 frontend + Nitro API server) with Prisma ORM and SQLite. Single `package.json` at root, no monorepo.

### Services

| Service | Command | Port | Notes |
|---------|---------|------|-------|
| Nuxt Dev Server | `npm run dev` | 3000 | Full-stack: serves both frontend and API |
| Prisma Studio (optional) | `npm run prisma:studio` | 5555 | Database GUI |

### Key setup notes

- The `.env` file is gitignored and must contain `DATABASE_URL="file:./dev.db"`. If missing, create it before running any Prisma or dev commands.
- After `npm install`, run `npx prisma generate` then `npx prisma migrate dev` to create/update the SQLite database at `prisma/dev.db`.
- The `prisma/seed.ts` has a known bug with `upsert` using `undefined` for `id` on non-Coffee items. To seed, use `npx prisma migrate dev` (which applies migrations) and then insert items manually or fix the seed logic.
- `public/uploads/` directory must exist for image uploads to work (create with `mkdir -p public/uploads`).
- No ESLint, no test framework, no TypeScript config are set up in this project. Only `npm run build` can verify correctness.
- The `#app-manifest` pre-transform errors in dev server logs are harmless (dead code path guarded by `if (false)`).
- The `.nuxt/dist/server/server.mjs` file contains `#internal/nuxt/paths` imports — this is an intermediate build artifact consumed by Nuxt's Vite SSR pipeline, not directly by Node.js. Running it directly with `node` will fail. Use `npm run dev` or `npm run preview` instead.
- Standard dev commands are in `package.json` scripts — see `README.md` for full reference.
