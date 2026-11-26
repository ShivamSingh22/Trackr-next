# Trackr build roadmap

You build these milestones yourself. Each one is a small, real feature that drills the Next.js concepts interviewers ask about.

**How to work through a milestone**

1. Read the "Concepts" and "Read first" docs. Paths are relative to `node_modules/next/dist/docs/01-app/`. These docs match the exact Next.js version installed, so they're more reliable than blog posts, which are often for Next 13–15.
2. Create a branch: `git checkout -b m1-create-issue`.
3. Build it. Use the reference code (listed below) as your pattern library.
4. Check it: `npm run typecheck && npm run lint && npm run build`. The build output tells you whether each route is `○` static, `◐` partially prerendered, or `ƒ` dynamic. Know why each route shows what it shows.
5. Ask Claude to review the branch, fix the findings, then merge.
6. Answer the milestone's interview questions **out loud**, in your own words, without looking.

**Reference code (already built, study these first)**

| File | What it teaches |
| --- | --- |
| `app/learn/rendering/page.tsx` | Static vs cached vs streamed content on one page |
| `app/(auth)/actions.ts` | Server Actions: validation, errors, `redirect`, transactions, open-redirect guard |
| `app/(auth)/auth-form.tsx` | `useActionState`, pending state, progressive enhancement |
| `lib/dal/*.ts` | Data Access Layer, `"use cache"`, `"use cache: private"`, `cacheTag`, authorization |
| `app/w/[slug]/layout.tsx` | Pushing `params` down into `<Suspense>`, Server vs Client split |
| `app/w/[slug]/issues/*` | `searchParams` → zod → cached query; URL state with `useTransition` |
| `proxy.ts` | Proxy (formerly middleware): optimistic redirects, matcher |
| `app/w/route.ts` | Route Handler |

---

## M1 · Create issue

**Goal:** `/w/[slug]/issues/new` page with a form: title, description, project, status, priority, assignee. After submitting, redirect to the issue list and the new issue shows up at the top.

**Concepts:** Server Actions, `useActionState`, zod validation, `updateTag` vs `revalidateTag`, atomic DB updates, re-authorizing inside actions.

**Read first:** `01-getting-started/07-mutating-data.md`, `02-guides/forms.md`, `03-api-reference/04-functions/updateTag.md`, `02-guides/data-security.md`

**Acceptance criteria**
- [ ] `CreateIssueSchema` in `lib/validations.ts` (title 1–200 chars, priority 0–4, status from `ISSUE_STATUSES`, etc.)
- [ ] Action in `app/w/[slug]/issues/actions.ts`. It must call `getWorkspace(slug)` itself. Never trust a `workspaceId` sent from the form.
- [ ] Issue number comes from `workspaces.issueCounter`, incremented **atomically** inside a transaction (`set({ issueCounter: sql\`${workspaces.issueCounter} + 1\` }).returning()`). Ask yourself: what happens if two people create an issue at the same millisecond and you do read-then-write instead?
- [ ] Verify the chosen `projectId` and `assigneeId` actually belong to this workspace
- [ ] After insert: `updateTag(issuesTag(ws.id))` then `redirect(...)`
- [ ] Project and assignee dropdowns are populated server-side (add `listProjects` / `listMembers` to the DAL, cached and tagged)
- [ ] A "New issue" button in the issues header
- [ ] Field errors show under inputs; values survive a failed submit

**Interview questions this prepares you for**
- What is a Server Action under the hood? (A POST to the page URL with an action ID header. Next generates the endpoint.)
- Why must every Server Action authorize itself even if the page that renders the form is protected?
- `updateTag` vs `revalidateTag` vs `revalidatePath` vs `refresh`: when do you use each?
- Why must `redirect()` not be inside `try/catch`?

---

## M2 · Issue detail + inline editing

**Goal:** `/w/[slug]/issues/[number]` shows the full issue. Status, priority and assignee are editable dropdowns that update instantly (optimistic) and persist via Server Actions.

**Concepts:** dynamic segments, `generateMetadata`, `notFound()`, `useOptimistic`, binding arguments to actions, `prefetch`.

**Read first:** `03-api-reference/03-file-conventions/dynamic-routes.md` (section *With Cache Components*), `03-api-reference/04-functions/generate-metadata.md`, `03-api-reference/04-functions/not-found.md`, `02-guides/server-actions.md`

**Acceptance criteria**
- [ ] `getIssue(slug, number)` in the DAL; non-numeric or missing number → `notFound()`
- [ ] Page title is `WEB-12 · Fix login bug · Trackr` via `generateMetadata`
- [ ] `updateIssue` action that only accepts the fields it expects (whitelist; don't spread `formData` into the update)
- [ ] Use `action.bind(null, issueId)` to pass the id instead of a hidden input. Know why both are visible to the client anyway.
- [ ] Dropdowns use `useOptimistic`, so the UI changes before the server responds and rolls back on error
- [ ] Invalidate the right tags: the list **and** this issue (consider an `issue:${id}` tag)
- [ ] Rows in the list link here with `prefetch` and feel instant in `npm run build && npm start` (prefetching is off in dev)

**Interview questions**
- How does `useOptimistic` differ from just setting local state?
- In Next 16, why are `params` a Promise? What happens if you await them at the top of a layout?
- How would you make the 100 most-viewed issues prerendered at build time? (`generateStaticParams`)

---

## M3 · Comments

**Goal:** comment thread on the issue page. Add a comment, delete your own.

**Concepts:** nested Suspense, independent streaming, resource-level authorization, `useFormStatus`, resetting forms.

**Read first:** `02-guides/streaming.md`, `01-getting-started/10-error-handling.md`

**Acceptance criteria**
- [ ] The comment list is in its own `<Suspense>`, so the issue body shows first and comments stream in
- [ ] Add-comment form clears on success; submit button uses `useFormStatus` for pending state
- [ ] Optimistic new comment with a "sending…" look
- [ ] Delete only works for the comment author (enforced in the action, not just by hiding the button). Try it by calling the action with someone else's comment id.
- [ ] Simulate a failure (`throw` in the list) and confirm `error.tsx` / `catchError` handles it without killing the whole page

**Interview questions**
- How does streaming actually work over HTTP? What's in the initial HTML vs later chunks?
- Hiding a delete button is not authorization. Where should the check go and why?
- `error.tsx` vs `global-error.tsx` vs `not-found.tsx`: what does each catch?

---

## M4 · Kanban board

**Goal:** `/w/[slug]/board` with one column per status. Drag a card to change status.

**Concepts:** where the Server/Client boundary goes, serializable props, passing Server Components as children into Client Components, optimistic reordering.

**Read first:** `01-getting-started/05-server-and-client-components.md`, `02-guides/server-and-client-boundary.md`, `02-guides/preserving-ui-state.md`

**Acceptance criteria**
- [ ] Data fetched in a Server Component, passed to a `"use client"` board as plain serializable props
- [ ] Drag-and-drop with the native HTML5 drag API (or `@dnd-kit` if you prefer; be ready to justify the bundle cost)
- [ ] Optimistic move plus a Server Action; a failure snaps the card back with a toast
- [ ] Reuse the filters component from the list page (status filter hidden here)
- [ ] Board link added in the sidebar (`TASK M4` comment in `app/w/[slug]/layout.tsx`)
- [ ] Check bundle size: `npx next build` then compare First Load JS of board vs list. Explain the difference.

**Interview questions**
- What can and can't be passed from a Server Component to a Client Component as props?
- Can a Client Component import a Server Component? How do you render one inside the other anyway?
- What does `"use client"` actually mark: one component, or a module boundary?

---

## M5 · Issue modal (parallel + intercepting routes)

**Goal:** clicking an issue in the list or board opens it in a modal over the list. The URL changes to `/w/acme/issues/12`. Refreshing or sharing that URL shows the full page from M2.

**Concepts:** parallel routes (`@modal`), intercepting routes (`(.)`), `default.tsx`, `router.back()`.

**Read first:** `03-api-reference/03-file-conventions/parallel-routes.md` (modal example), `03-api-reference/03-file-conventions/intercepting-routes.md`, `03-api-reference/03-file-conventions/default.md`

**Acceptance criteria**
- [ ] `app/w/[slug]/@modal/(.)issues/[number]/page.tsx` + `@modal/default.tsx` returning `null`
- [ ] Layout renders `{modal}` next to `{children}`
- [ ] Esc / backdrop click closes via `router.back()`
- [ ] Hard refresh on the URL renders the full page, not the modal
- [ ] No duplicated issue UI: modal and page share one `<IssueDetail>` component

**Interview questions**
- Walk me through what happens on soft navigation vs hard navigation to an intercepted route.
- Why do parallel routes need `default.tsx`?

---

## M6 · Activity log, REST API, webhooks

**Goal:** an activity feed per issue ("Alice changed status Todo → Done"), a read-only public API, and an inbound webhook.

**Concepts:** schema migrations, Route Handlers, API-key auth, HMAC signature verification, `after()`, CORS, rate limiting.

**Read first:** `01-getting-started/15-route-handlers.md`, `03-api-reference/04-functions/after.md`, `02-guides/backend-for-frontend.md`, `03-api-reference/03-file-conventions/proxy.md` (CORS section)

**Acceptance criteria**
- [ ] New `activity` table → `npm run db:generate` → `npm run db:migrate`. Commit the migration.
- [ ] Every mutation from M1–M4 writes an activity row. Use `after()` so logging doesn't delay the response.
- [ ] `GET /api/v1/issues` authenticated with an `Authorization: Bearer <key>` workspace API key (store only a **hash** of the key)
- [ ] Paginated with a cursor, not offset. Explain why.
- [ ] `POST /api/webhooks/github`: verify the `X-Hub-Signature-256` HMAC with `crypto.timingSafeEqual`; closing a PR containing `WEB-12` moves that issue to Done
- [ ] Basic rate limit on the public API (in-memory is fine; know why it breaks with multiple instances)

**Interview questions**
- Route Handler vs Server Action: when do you use which?
- Why `timingSafeEqual` instead of `===`?
- What runs in `after()` and when? What's the serverless catch?
- You're coming from Express/NestJS. What's the equivalent of middleware, guards, DTO validation, and interceptors here?

---

## M7 · Members & invitations

**Goal:** owners invite people by link, see members, remove members, change roles. Users can belong to multiple workspaces and switch between them.

**Concepts:** role-based authorization, cache invalidation across users, workspace switcher, expiring tokens.

**Acceptance criteria**
- [ ] `invitations` table (token hash, workspaceId, role, expiresAt, acceptedAt)
- [ ] `/invite/[token]` page: logged-out users are sent through login and come back (`?next=` already works)
- [ ] Only owners can invite, remove, or change roles. Enforce it in a reusable `requireRole(ws, "owner")` DAL helper.
- [ ] The last owner can't leave or be demoted
- [ ] After a membership change call `updateTag(\`memberships:${userId}\`)` for the **affected** user, not just the current one. Think about why.
- [ ] Workspace switcher in the sidebar (uses `listMyWorkspaces`)

**Interview questions**
- How did you structure multi-tenancy? How do you guarantee tenant A never sees tenant B's data?
- A removed member still has a valid JWT. What can they still do, and how would you fix it?

---

## M8 · Production polish

**Goal:** it looks and behaves like a real product, and it's deployed.

**Read first:** `01-getting-started/14-metadata-and-og-images.md`, `02-guides/instant-navigation.md`, `02-guides/production-checklist.md`, `02-guides/self-hosting.md`, `02-guides/environment-variables.md`

**Acceptance criteria**
- [ ] `opengraph-image.tsx` for issue pages (shared link shows `WEB-12` + title)
- [ ] `sitemap.ts` + `robots.ts` for public pages only
- [ ] `export const instant = true` on the issues and board segments; fix every warning the dev overlay shows
- [ ] `loading.tsx` vs inline `<Suspense>`: use each at least once and know the difference
- [ ] Keyboard shortcuts: `c` = new issue, `j/k` = move selection, `/` = focus search
- [ ] Dark mode without a flash of the wrong theme (`02-guides/preventing-flash-before-hydration.md`)
- [ ] Error tracking hooked into `instrumentation.ts` / `onRequestError`
- [ ] Deploy: Vercel + Turso (managed), **or** Docker with `output: "standalone"` on any VPS. Doing the Docker path is the stronger interview story.
- [ ] Lighthouse ≥ 90 on the landing page; note your before/after numbers for the resume

---

## M9 · Tests & CI

**Read first:** `02-guides/testing/vitest.md`, `02-guides/testing/playwright.md`

**Acceptance criteria**
- [ ] Vitest: unit tests for zod schemas and pure helpers (`safeNext`, slugify)
- [ ] Playwright E2E: sign up → create issue → change status → see it on the board → log out
- [ ] E2E: user B can't open user A's workspace (gets 404)
- [ ] GitHub Actions: typecheck, lint, unit tests, build, E2E against `next start`
- [ ] Explain why async Server Components are tested with E2E rather than unit tests

---

## Stretch (pick one, they make great "tell me about a hard problem" stories)

- **Real-time updates:** Server-Sent Events from a Route Handler so other users' changes appear live
- **Full-text search:** SQLite FTS5 virtual table, highlighted matches
- **Undo:** soft deletes + a toast with Undo within 5s
- **Remote cache:** switch hot reads to `"use cache: remote"` and explain durability vs. in-memory
- **AI triage:** suggest priority and labels from the issue text, streamed into the form
