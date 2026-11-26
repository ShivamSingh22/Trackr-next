import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal/auth";
import { getWorkspace } from "@/lib/dal/workspaces";
import { logout } from "@/app/(auth)/actions";
import { NavLink } from "@/components/nav-link";

// Notice: this layout does NOT `await params` at the top.
// With Cache Components, params are request data. Awaiting them here would make
// the whole segment (including {children}) wait. Instead we hand the promise to
// small components inside <Suspense>, so the sidebar frame is in the static shell.
export default function WorkspaceLayout({ children, params }: LayoutProps<"/w/[slug]">) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 shrink-0 flex-col gap-1 border-r border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
        <Link href="/" className="mb-3 px-2 text-lg font-bold tracking-tight">
          Trackr
        </Link>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800" />}>
          <WorkspaceNav params={params} />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-10 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800" />}>
            <UserMenu />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

async function WorkspaceNav({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ws = await getWorkspace(slug); // 404s if you're not a member
  const base = `/w/${ws.slug}`;
  return (
    <nav className="flex flex-col gap-0.5">
      <p className="mb-1 truncate px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{ws.name}</p>
      <NavLink href={`${base}/issues`}>Issues</NavLink>
      {/* TASK M4: add the Board link once /board exists */}
    </nav>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-zinc-500">{user.email}</p>
      </div>
      <form action={logout}>
        <button className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">Log out</button>
      </form>
    </div>
  );
}
