"use client";
// Filters live in the URL (?status=todo&priority=1&q=login), not in useState.
// Why: shareable/bookmarkable links, back button works, and the Server Component
// re-renders with the new searchParams. No client data fetching needed.

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ISSUE_STATUSES } from "@/lib/db/schema";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/components/issue-meta";

export function IssueFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(searchParams.get("q") ?? "");

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    // Transition: keep showing the current list while the new one renders
    startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }));
  }

  // Debounce the search box so we don't navigate on every keystroke
  useEffect(() => {
    if (q === (searchParams.get("q") ?? "")) return;
    const t = setTimeout(() => setParam("q", q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const select =
    "rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950";

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-6 py-2 dark:border-zinc-800">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search issues…"
        className={`${select} w-48`}
      />
      <select value={searchParams.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)} className={select}>
        <option value="">All statuses</option>
        {ISSUE_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      <select value={searchParams.get("priority") ?? ""} onChange={(e) => setParam("priority", e.target.value)} className={select}>
        <option value="">All priorities</option>
        {PRIORITY_LABEL.map((label, i) => (
          <option key={label} value={i}>
            {label}
          </option>
        ))}
      </select>
      <select value={searchParams.get("sort") ?? ""} onChange={(e) => setParam("sort", e.target.value)} className={select}>
        <option value="">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="priority">Priority</option>
      </select>
      {isPending && <span className="text-xs text-zinc-400">Updating…</span>}
    </div>
  );
}
