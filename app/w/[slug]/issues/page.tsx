import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listIssues } from "@/lib/dal/issues";
import { IssueFiltersSchema } from "@/lib/validations";
import { PriorityBadge, StatusIcon } from "@/components/issue-meta";
import { IssueFilters } from "./issue-filters";

export const metadata: Metadata = { title: "Issues" };

// REFERENCE FEATURE (read path). Study this before building your own pages:
//  - static header  -> in the prerendered shell
//  - <IssueFilters> -> Client Component, writes filters to the URL
//  - <IssueList>    -> resolves params + searchParams inside Suspense, reads via the DAL (cached + tagged)
export default function IssuesPage({ params, searchParams }: PageProps<"/w/[slug]/issues">) {
  return (
    <div className="flex flex-col">
      <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-3 dark:border-zinc-800">
        <h1 className="text-sm font-semibold">Issues</h1>
        {/* TASK M1: link to /w/[slug]/issues/new (or open the modal in M5) */}
      </header>
      <Suspense fallback={<div className="h-12 border-b border-zinc-200 dark:border-zinc-800" />}>
        <IssueFilters />
      </Suspense>
      <Suspense fallback={<IssueListSkeleton />}>
        <IssueList params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function IssueList({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const filters = IssueFiltersSchema.parse(sp);
  const issues = await listIssues(slug, filters);

  if (issues.length === 0) {
    return <p className="px-6 py-16 text-center text-sm text-zinc-500">No issues match these filters.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-900">
      {issues.map((issue) => (
        <li key={issue.id}>
          <Link
            href={`/w/${slug}/issues/${issue.number}`}
            className="flex items-center gap-3 px-6 py-2.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
          >
            <PriorityBadge priority={issue.priority} />
            <span className="w-16 shrink-0 font-mono text-xs text-zinc-500">
              {issue.projectKey}-{issue.number}
            </span>
            <StatusIcon status={issue.status} />
            <span className="flex-1 truncate">{issue.title}</span>
            <span className="hidden w-28 truncate text-right text-xs text-zinc-500 sm:block">
              {issue.assigneeName ?? "Unassigned"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function IssueListSkeleton() {
  return (
    <div className="flex flex-col gap-px p-2">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
      ))}
    </div>
  );
}
