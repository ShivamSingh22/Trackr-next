import Link from "next/link";

// (auth) is a ROUTE GROUP: the parentheses keep it out of the URL (/login, not /auth/login)
// but let these pages share this centered layout.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <Link href="/" className="mb-8 text-2xl font-bold tracking-tight">
        Trackr
      </Link>
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {children}
      </div>
    </div>
  );
}
