import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, decrypt, encrypt } from "./jwt";

// Stateless session: a signed JWT in an httpOnly cookie.
// Interview talking point: stateless (JWT cookie) vs database sessions.
// Stateless = no DB hit to read the session, but you can't revoke one token
// before it expires. A `sessions` table fixes that, at the cost of a lookup.

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function createSession(userId: string) {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const token = await encrypt({ userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JS can't read it (XSS can't steal it)
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // sent on top-level navigations, blocks most CSRF
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Reads + verifies the cookie. Returns null when logged out. */
export async function getSession() {
  return decrypt((await cookies()).get(SESSION_COOKIE)?.value);
}
