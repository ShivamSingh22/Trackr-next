import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, memberships, workspaces } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

// GET /w -> redirect to the user's first workspace.
// A Route Handler (route.ts) is the App Router's version of an Express route:
// export GET/POST/... functions that take a Web Request and return a Response.
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));

  const [first] = await db
    .select({ slug: workspaces.slug })
    .from(memberships)
    .innerJoin(workspaces, eq(workspaces.id, memberships.workspaceId))
    .where(eq(memberships.userId, session.userId))
    .limit(1);

  return NextResponse.redirect(new URL(first ? `/w/${first.slug}/issues` : "/", request.url));
}
