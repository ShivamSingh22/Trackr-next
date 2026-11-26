import "server-only";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, memberships, workspaces } from "@/lib/db";
import { getCurrentUser } from "./auth";

export type WorkspaceContext = {
  id: string;
  slug: string;
  name: string;
  role: "owner" | "member";
};

/**
 * Authorization check for every /w/[slug] page and action.
 * Returns 404 (not 403) for non-members, so you can't probe which slugs exist.
 */
export async function getWorkspace(slug: string): Promise<WorkspaceContext> {
  const user = await getCurrentUser();
  const ws = await findMembership(user.id, slug);
  if (!ws) notFound();
  return ws;
}

export async function listMyWorkspaces() {
  const user = await getCurrentUser();
  return findWorkspacesForUser(user.id);
}

// ---- cached internals: NOT exported, so nobody can pass someone else's userId ----

async function findMembership(userId: string, slug: string): Promise<WorkspaceContext | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`memberships:${userId}`);
  const [row] = await db
    .select({
      id: workspaces.id,
      slug: workspaces.slug,
      name: workspaces.name,
      role: memberships.role,
    })
    .from(workspaces)
    .innerJoin(memberships, eq(memberships.workspaceId, workspaces.id))
    .where(and(eq(workspaces.slug, slug), eq(memberships.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function findWorkspacesForUser(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`memberships:${userId}`);
  return db
    .select({ id: workspaces.id, slug: workspaces.slug, name: workspaces.name })
    .from(workspaces)
    .innerJoin(memberships, eq(memberships.workspaceId, workspaces.id))
    .where(eq(memberships.userId, userId));
}
