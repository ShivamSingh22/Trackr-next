import type { IssueStatus } from "@/lib/db/schema";

export const STATUS_LABEL: Record<IssueStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};

const STATUS_COLOR: Record<IssueStatus, string> = {
  backlog: "border-zinc-400",
  todo: "border-zinc-500 dark:border-zinc-300",
  in_progress: "border-amber-500 border-r-transparent",
  done: "border-indigo-500 bg-indigo-500",
  canceled: "border-zinc-400 bg-zinc-400",
};

export function StatusIcon({ status }: { status: IssueStatus }) {
  return (
    <span
      title={STATUS_LABEL[status]}
      className={`inline-block size-3.5 shrink-0 rounded-full border-2 ${STATUS_COLOR[status]}`}
    />
  );
}

export const PRIORITY_LABEL = ["No priority", "Urgent", "High", "Medium", "Low"] as const;

export function PriorityBadge({ priority }: { priority: number }) {
  if (priority === 0) return <span className="w-14 text-xs text-zinc-400">—</span>;
  const color = priority === 1 ? "text-red-600" : priority === 2 ? "text-orange-500" : "text-zinc-500";
  return <span className={`w-14 text-xs font-medium ${color}`}>{PRIORITY_LABEL[priority]}</span>;
}
