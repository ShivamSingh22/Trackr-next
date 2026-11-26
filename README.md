# Trackr

A fast, keyboard-first issue tracker for small teams, in the spirit of Linear. Built with **Next.js 16** (App Router, Cache Components, Partial Prerendering), **React 19**, **Drizzle ORM** and **libSQL/SQLite**.

> Status: in active development. See [docs/ROADMAP.md](docs/ROADMAP.md) for milestones.

## Features

- [x] Email/password auth with signed, httpOnly JWT session cookies
- [x] Multi-tenant workspaces with role-based membership (owner / member)
- [x] Issue list with URL-driven filters, search and sorting
- [ ] Create, edit and triage issues with optimistic UI
- [ ] Issue detail pages with comments
- [ ] Kanban board with drag-and-drop status changes
- [ ] Issue preview modal (intercepting + parallel routes) that also works as a full page on refresh
- [ ] Activity log, public REST API, signed webhooks
- [ ] Workspace invitations and member management
- [ ] Dynamic OG images, E2E tests, CI, deployed to production

## Architecture

```
app/
  (auth)/            route group: /login, /signup + Server Actions
  w/route.ts         GET /w -> redirect to the user's first workspace
  w/[slug]/          workspace shell (sidebar layout, error + not-found boundaries)
    issues/          issue list (reference implementation of the read path)
lib/
  db/                Drizzle schema, client, seed
  auth/              JWT helpers (edge-safe) + cookie session
  dal/               Data Access Layer: every read is authorized here
  validations.ts     zod schemas shared by forms, actions and searchParams
proxy.ts             optimistic auth redirects (formerly middleware.ts)
```

### Key decisions

| Decision | Why |
| --- | --- |
| **Cache Components** (`"use cache"`, `cacheLife`, `cacheTag`) | Static shell + streamed dynamic parts on every page. Reads are cached per workspace and invalidated with `updateTag` after mutations. |
| **Data Access Layer** in `lib/dal` | Authorization lives next to data access, not in the proxy. Cached internals aren't exported, so callers can't pass someone else's id. Non-members get a 404 so slugs can't be probed. |
| **`proxy.ts` is optimistic only** | It redirects logged-out users early, but it isn't the security boundary. Server Actions are POST endpoints and authorize themselves. |
| **`params` / `searchParams` resolved inside `<Suspense>`** | Awaiting request data at the top of a layout would make the whole segment dynamic. Pushing it down keeps the layout in the prerendered shell. |
| **Filters in the URL** | Shareable links, working back button, no client fetching. The server re-renders with new `searchParams`. |
| **Stateless JWT sessions** | No DB hit per request. Trade-off: a token can't be revoked before it expires (a sessions table is the upgrade path). |
| **libSQL** | A local SQLite file in dev, hosted Turso in prod, with no code change. |

## Getting started

```bash
npm install
cp .env.example .env.local        # then set SESSION_SECRET (openssl rand -base64 32)
npm run db:migrate
npm run db:seed                   # demo login: alice@example.com / password123
npm run dev
```

| Script | |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run db:generate` | Create a migration after editing `lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Reset the database with demo data |
| `npm run db:studio` | Browse the database in Drizzle Studio |
