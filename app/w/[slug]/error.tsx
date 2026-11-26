"use client"; // error boundaries must be Client Components

import { useEffect } from "react";

// Catches errors thrown while rendering anything under /w/[slug] (but NOT the
// layout in the same folder; for that, put error.tsx one level up).
export default function WorkspaceError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error); // TASK M8: send to your error tracker (Sentry etc.)
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-3 px-6 py-24 text-center">
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      {/* In production, server error messages are replaced with a generic one; digest links to the server log */}
      <p className="text-sm text-zinc-500">{error.digest ? `Error ID: ${error.digest}` : error.message}</p>
      <button onClick={() => retry()} className="rounded-md border px-3 py-1.5 text-sm">
        Try again
      </button>
    </div>
  );
}
