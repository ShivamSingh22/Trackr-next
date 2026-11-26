import "server-only";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, users } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

export type CurrentUser = { id: string; name: string; email: string };

/**
 * Data Access Layer entry point for "who is this?".
 *
 * - Redirects to /login when there is no valid session, so callers never get null.
 * - "use cache: private" lets this read cookies() and still get a cache lifetime.
 *   The result is cached in the browser only (never on the server), which lets
 *   Next prefetch authenticated pages. A plain "use cache" can't read cookies.
 * - Returns a narrow object. Never pass the raw DB row (passwordHash!) to the UI.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  "use cache: private";
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
    columns: { id: true, name: true, email: true },
  });
  if (!user) redirect("/login");
  return user;
}
