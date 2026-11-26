"use client";
// Tiny Client Component: usePathname() only exists on the client.
// Keep "use client" at the leaves so the rest of the tree stays server-rendered.

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={`rounded-md px-2 py-1.5 text-sm ${
        active
          ? "bg-zinc-200 font-medium dark:bg-zinc-800"
          : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
      }`}
    >
      {children}
    </Link>
  );
}
