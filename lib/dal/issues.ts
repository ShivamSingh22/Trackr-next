import "server-only";
import { and, asc, desc, eq, like, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, issues, projects, users, type IssueStatus } from "@/lib/db";
import { getWorkspace } from "./workspaces";

export type IssueFilters = {
  status?: IssueStatus;
  priority?: number;
  q?: string;
  sort?: "newest" | "oldest" | "priority";
};

/** Cache tag for everything issue-related in one workspace. Mutations call updateTag(issuesTag(id)). */
export const issuesTag = (workspaceId: string) => `issues:${workspaceId}`;

/** Public entry: authorizes first, then reads through the cache. */
export async function listIssues(slug: string, filters: IssueFilters) {
  const ws = await getWorkspace(slug);
  return queryIssues(ws.id, filters);
}

// The filters object is part of the cache key: each distinct filter combo is its own entry.
async function queryIssues(workspaceId: string, filters: IssueFilters) {
  "use cache";
  cacheLife("minutes");
  cacheTag(issuesTag(workspaceId));

  const where: SQL[] = [eq(issues.workspaceId, workspaceId)];
  if (filters.status) where.push(eq(issues.status, filters.status));
  if (filters.priority !== undefined) where.push(eq(issues.priority, filters.priority));
  if (filters.q) where.push(like(issues.title, `%${filters.q}%`));

  const orderBy =
    filters.sort === "oldest"
      ? asc(issues.createdAt)
      : filters.sort === "priority"
        ? asc(issues.priority)
        : desc(issues.number);

  // One query with joins (no N+1): project key + assignee name come back with each row
  return db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      status: issues.status,
      priority: issues.priority,
      createdAt: issues.createdAt,
      projectKey: projects.key,
      assigneeName: users.name,
    })
    .from(issues)
    .innerJoin(projects, eq(projects.id, issues.projectId))
    .leftJoin(users, eq(users.id, issues.assigneeId))
    .where(and(...where))
    .orderBy(orderBy)
    .limit(100);
}

export type IssueListItem = Awaited<ReturnType<typeof queryIssues>>[number];
