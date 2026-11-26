import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { login } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in" };

const fields = [
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="mb-4 text-lg font-semibold">Log in</h1>
      {/* searchParams is request data, so it resolves inside Suspense.
          The heading + link around it stay in the static shell. */}
      <Suspense fallback={<AuthForm action={login} fields={fields} submitLabel="Log in" />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
      <p className="mt-4 text-center text-sm text-zinc-500">
        No account?{" "}
        <Link href="/signup" className="text-indigo-600 hover:underline">
          Sign up
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-zinc-400">Demo: alice@example.com / password123</p>
    </>
  );
}

async function LoginForm({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  return (
    <AuthForm
      action={login}
      fields={fields}
      submitLabel="Log in"
      next={typeof next === "string" ? next : undefined}
    />
  );
}
