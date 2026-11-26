"use server";
// Every export in a "use server" file becomes a Server Action: a POST endpoint
// Next generates for you. Treat each one like a public API route: validate
// input, authorize, and never trust anything from the client.

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db, memberships, projects, users, workspaces } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/auth/session";
import { LoginSchema, SignupSchema, type FormState } from "@/lib/validations";

/** Only allow same-site relative paths, so ?next= can't be an open redirect. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function slugify(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 20);
  return `${base || "workspace"}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = SignupSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, fields: { name: raw.name, email: raw.email } };
  }
  const { name, email, password } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, email), columns: { id: true } });
  if (existing) {
    return { errors: { email: ["An account with this email already exists"] }, fields: { name, email } };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const slug = slugify(name);

  // Transaction: user + workspace + membership + first project all succeed or none do
  const userId = await db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({ name, email, passwordHash }).returning({ id: users.id });
    const [ws] = await tx
      .insert(workspaces)
      .values({ slug, name: `${name.split(" ")[0]}'s Workspace` })
      .returning({ id: workspaces.id });
    await tx.insert(memberships).values({ userId: user.id, workspaceId: ws.id, role: "owner" });
    await tx.insert(projects).values({ workspaceId: ws.id, key: "GEN", name: "General" });
    return user.id;
  });

  await createSession(userId);
  redirect(`/w/${slug}/issues`); // redirect() throws, so it must be outside try/catch
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = LoginSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, fields: { email: raw.email } };
  }
  const { email, password } = parsed.data;

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  // Same message for "no user" and "wrong password", so attackers can't enumerate emails
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { message: "Invalid email or password", fields: { email } };
  }

  await createSession(user.id);

  const next = safeNext(formData.get("next"));
  if (next) redirect(next);

  redirect("/w"); // app/w/route.ts picks the first workspace
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
