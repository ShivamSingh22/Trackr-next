# Next.js interview prep

Answers are short on purpose. Learn to say them in your own words, then point to the place in Trackr where you did it. "Here's how I handled that in my project" beats a textbook definition every time.

## 1. Version timeline (interviewers check if you know what changed)

| Version | What changed that people ask about |
| --- | --- |
| 13 (2022) | App Router (`app/`), React Server Components, layouts, `loading.tsx` / `error.tsx`, `next/font` |
| 14 (2023) | Server Actions stable, Partial Prerendering preview |
| 15 (2024) | React 19. `params`, `searchParams`, `cookies()`, `headers()` became **async**. `fetch` and GET Route Handlers **no longer cached by default**. `next/form`, `after()`. |
| 16 (2025) | Turbopack default for dev + build. `middleware.ts` → **`proxy.ts`** (Node runtime). **Cache Components**: `"use cache"` (+ `: private` / `: remote`), `cacheLife`, `cacheTag`, `updateTag`, `refresh()`. Sync access to request APIs removed. `next lint` → ESLint CLI. AMP removed. React 19.2 (View Transitions, Activity). Typed `PageProps` / `LayoutProps` via `next typegen`. |
| 16.x minors | Partial Prefetching, `instant` segment config for validating instant navigations, `catchError`, `io()`, `error.tsx` gets `retry()`. Check `node_modules/next/dist/docs` for what your exact version has. |

If asked about the **Pages Router**: `getStaticProps` (build-time), `getServerSideProps` (per request), `getStaticPaths` + ISR via `revalidate`, `_app` / `_document`, API routes in `pages/api`. You should know these exist and how they map to the App Router. Many companies still have Pages Router code.

| Pages Router | App Router equivalent |
| --- | --- |
| `getServerSideProps` | async Server Component reading request data inside `<Suspense>` |
| `getStaticProps` + `revalidate` | `"use cache"` + `cacheLife` |
| `getStaticPaths` | `generateStaticParams` |
| `pages/api/*` | `app/**/route.ts` Route Handlers (or Server Actions for mutations) |
| `_app.tsx` / `_document.tsx` | root `app/layout.tsx` |
| `next/head` | `metadata` export / `generateMetadata` |
| `useRouter` from `next/router` | `useRouter`, `usePathname`, `useSearchParams` from `next/navigation` |

## 2. Core concepts

**Server Components vs Client Components?**
Server Components (the default) render only on the server, can be `async`, can talk to the DB directly, and ship zero JS. Client Components (`"use client"`) also SSR to HTML, then hydrate and can use state, effects, event handlers, and browser APIs. `"use client"` marks a *module boundary*: everything that file imports becomes client code. Keep it at the leaves. *Trackr: `NavLink` is client only because it needs `usePathname`; the layout around it is server.*

**What can cross from Server to Client?**
Serializable props: primitives, plain objects, arrays, Dates, Maps/Sets, Promises (unwrap with `use()`), JSX, and Server Actions. Not plain functions or class instances. A Client Component can't *import* a Server Component, but it can receive one as `children`.

**SSR vs RSC: aren't they the same?**
No. SSR is producing HTML on the server for first paint. RSC is a component model where some components *only* run on the server and send a serialized tree (the RSC payload) that React merges on the client. Client Components get SSR'd *and* hydrated; Server Components never hydrate.

**What's hydration, and what causes hydration errors?**
React attaching event handlers to server-rendered HTML. Errors happen when the client's first render differs from the server HTML: `Date.now()`, `Math.random()`, `window` checks, locale formatting, or invalid HTML nesting.

**Explain the rendering model in Next 16 (Cache Components / PPR).**
Every route gets a **static shell**, prerendered at build time. Anything that needs request data (`cookies`, `headers`, `params` without `generateStaticParams`, `searchParams`, uncached IO) must sit inside `<Suspense>`. Its fallback goes in the shell, and the real content streams in per request. Anything wrapped in `"use cache"` can join the shell. So one page can be static, cached and dynamic at the same time. *Trackr: the landing page shows as `◐`: static hero, cookie-dependent CTA streamed.*

**`"use cache"` vs `"use cache: private"` vs `"use cache: remote"`?**
- `use cache`: cached on the server (in memory by default), shared across users. Can't read cookies or headers; pass values in as arguments. Arguments become the cache key.
- `use cache: private`: *can* read cookies and headers; cached only in the browser, per user. It mainly exists so authenticated content can be prefetched.
- `use cache: remote`: durable, shared cache backend (e.g. Redis) that survives serverless cold starts.

*Trackr: `getCurrentUser` uses `private`; `queryIssues` uses plain `use cache` keyed by workspace id + filters.*

**How do you invalidate cached data?**
- `cacheLife('hours')`: time-based (stale / revalidate / expire)
- `updateTag(tag)`: Server Actions only; expires immediately, so the user reads their own write
- `revalidateTag(tag, 'max')`: stale-while-revalidate; also works in Route Handlers (e.g. a CMS webhook)
- `revalidatePath(path)`: invalidate by route
- `refresh()`: refresh the client router from a Server Action without invalidating tagged data

**What are Server Actions really?**
Async functions marked `"use server"`. Next gives each one an ID and exposes it as a POST endpoint on the page. Forms can call them without JS (progressive enhancement). Treat each one as a **public API endpoint**: validate input, authenticate, authorize. Closure variables and `.bind()` arguments are serialized to the client (encrypted, but still don't put secrets there).

**Server Action vs Route Handler?**
Server Actions are for mutations triggered from your own UI: typed, no fetch boilerplate, integrated with caching and redirects. Route Handlers are for anything else that calls you over HTTP: webhooks, public or mobile APIs, file downloads, SSE streams, OAuth callbacks.

**What does `proxy.ts` (formerly middleware) do, and what shouldn't you do in it?**
Runs before matched requests: redirects, rewrites, headers, A/B tests, optimistic auth checks. Not for slow DB calls, and **not as your only auth check**. In March 2025 a bug (CVE-2025-29927) let attackers skip middleware entirely with a crafted header. *Trackr: the proxy redirects logged-out users early, but the real check is in `lib/dal`.*

**Where should authorization live?**
In a Data Access Layer that every page, action and route goes through. Check close to the data, return narrow DTOs (never the raw row with `passwordHash`), and import `server-only` so it can never be bundled to the client.

**How does streaming work?**
The server sends the HTML shell immediately with Suspense fallbacks, keeps the HTTP response open (chunked transfer), and as each boundary resolves sends its HTML plus a tiny inline script that swaps it into place. The RSC payload streams the same way for client navigations.

**`loading.tsx` vs `<Suspense>`?**
`loading.tsx` is a convention that wraps the *whole page* of that segment in Suspense. Inline `<Suspense>` lets you stream individual parts, which is usually better because more of the page stays in the shell.

**Why is `searchParams` / `params` a Promise?**
So Next can start prerendering without them and only block the parts that actually read them. Awaiting them at the top of a layout makes everything below it request-time. Pass the promise down and await it inside Suspense. *Trackr: `app/w/[slug]/layout.tsx`.*

**Parallel and intercepting routes?**
Parallel routes (`@slot` folders) render multiple pages in one layout at the same time (dashboards, modals). Intercepting routes (`(.)folder`) show a different UI for a route during client navigation, e.g. a modal, while a hard load of the same URL shows the full page. *Trackr M5.*

**Route groups?**
`(folder)` organizes routes and shares layouts without affecting the URL. *Trackr: `(auth)`.*

**`next/image` and `next/font`: what do they solve?**
Image: lazy loading, responsive `srcset`, modern formats, and required width/height (or `fill`) to prevent layout shift. Font: self-hosts Google fonts at build time (no request to Google, no layout shift via `size-adjust`).

**How do you handle env vars?**
Only `NEXT_PUBLIC_*` vars are inlined into client bundles at **build time**. Everything else is server-only. Secrets never get the prefix. Changing a `NEXT_PUBLIC_` value requires a rebuild.

**How would you deploy without Vercel?**
`output: "standalone"` → copy `.next/standalone`, `.next/static`, `public` into a small Node image → `node server.js` behind a reverse proxy. Things to think about: shared cache across instances (`cacheHandlers`), image optimization (`sharp`), and long-lived processes (`after()` works fine there).

## 3. Your backend background is an advantage, so map it

| You know (Express / NestJS) | Next.js equivalent |
| --- | --- |
| Express middleware / Nest guards | `proxy.ts` for coarse checks; DAL `getWorkspace()` / `requireRole()` for real authz |
| DTO + `class-validator` / `ValidationPipe` | zod schemas parsed at the top of every action and route |
| Controllers | Route Handlers (`route.ts`) and Server Actions |
| Services / repositories | `lib/dal/*` |
| Interceptors / logging | `after()`, `instrumentation.ts`, `onRequestError` |
| Redis response caching | `"use cache"` + `cacheTag` (+ `use cache: remote` for Redis-backed) |
| Exception filters | `error.tsx`, `catchError`, `notFound()`, `forbidden()` |

## 4. Gotchas to describe when asked "what problems did you hit?"

These come up naturally while you build Trackr, so you'll have real stories:

1. **"Blocking route" error** after adding `cookies()` to a layout. Fix: push the read into a component inside `<Suspense>`.
2. **`redirect()` inside `try/catch` silently did nothing.** It works by throwing a special error. Call it after the try block, or rethrow with `unstable_rethrow`.
3. **Stale list after a mutation.** Forgot to tag the query, or tagged with a different string than the one passed to `updateTag`. Fix: tag helper functions (`issuesTag(id)`).
4. **Hydration mismatch** from formatting dates with the server's locale/timezone vs the browser's.
5. **Form fields cleared after a validation error** (React 19 resets forms after an action). Fix: echo `fields` back from the action and use `defaultValue`.
6. **Accidentally shipping server code to the client**: a Client Component imported a util that imported the DB. Fix: `import "server-only"` makes the build fail loudly.
7. **Race condition on issue numbers** with read-then-write. Fix: atomic increment in a transaction.
8. **Prefetching feels slow in dev**: prefetch only runs in production builds. Test with `npm run build && npm start`.

## 5. Talking about your experience

You have about 2.5 years of React, Node, Express and NestJS. That's genuine and directly relevant, because Next.js is React plus a server framework. Lead with it:

> "I've been building with React and Node/NestJS for about two and a half years. I've been working with Next.js on top of that, most recently on Trackr, a multi-tenant issue tracker on Next 16 using Cache Components, Server Actions and a data-access-layer pattern for authorization. Happy to walk through how I structured it."

A practical warning about inflating it: interviewers who want "2 years of Next.js" will drill into exactly the material above. If you've actually built M1–M9, you'll be able to answer at that depth, and that's what they're testing. Claiming a specific Next.js production role you didn't have is the thing that falls apart, at background or reference checks or the first time someone asks "what was your team's deployment setup?" Frame it as *years of React/Node with Next.js on top*, and let the project do the convincing.

**Resume bullet ideas** (fill in real numbers after M8):
- Built Trackr, a multi-tenant issue tracker on Next.js 16 (App Router, React 19, Cache Components), with partial prerendering that serves a static shell for every route and streams user-specific data
- Designed a Data Access Layer with role-based authorization and tag-based cache invalidation (`use cache` / `updateTag`), keeping workspace data isolated per tenant
- Implemented optimistic UI for issue triage and a drag-and-drop kanban board with Server Actions and `useOptimistic`
- Exposed a cursor-paginated REST API with hashed API keys and HMAC-verified GitHub webhooks
- Shipped with Playwright E2E tests and GitHub Actions CI; Lighthouse performance X → Y
