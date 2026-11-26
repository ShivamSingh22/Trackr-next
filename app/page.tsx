import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/auth/session";

// Marketing page: almost entirely static. Only the CTA depends on the cookie,
// so only the CTA sits behind Suspense. Run `npm run build` and this route
// shows as ◐ (Partial Prerender).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-500 dark:border-zinc-800">
        Built with Next.js 16 · Cache Components · Server Actions
      </span>
      <h1 className="text-5xl font-bold tracking-tight">Issue tracking that stays out of your way.</h1>
      <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
        Trackr helps small teams plan, track and ship. Workspaces, projects, a kanban board and fast keyboard-first
        navigation.
      </p>
      <Suspense fallback={<div className="h-10 w-40" />}>
        <Cta />
      </Suspense>
    </main>
  );
}

async function Cta() {
  const session = await getSession();
  const btn = "rounded-md px-4 py-2 text-sm font-medium";
  if (session) {
    return (
      <Link href="/w" className={`${btn} bg-indigo-600 text-white hover:bg-indigo-500`}>
        Open app →
      </Link>
    );
  }
  return (
    <div className="flex gap-3">
      <Link href="/signup" className={`${btn} bg-indigo-600 text-white hover:bg-indigo-500`}>
        Get started
      </Link>
      <Link href="/login" className={`${btn} border border-zinc-300 dark:border-zinc-700`}>
        Log in
      </Link>
    </div>
  );
}
