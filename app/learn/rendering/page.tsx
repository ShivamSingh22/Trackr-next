// WORKED EXAMPLE — Module 3: the Next.js 16 rendering model (Cache Components)
//
// One page, three kinds of content:
//   1. STATIC   — pure sync JSX. Prerendered at build time into the "static shell".
//   2. CACHED   — async work wrapped in "use cache". Computed once, reused for
//                 every visitor until its cacheLife expires. Also in the static shell.
//   3. DYNAMIC  — reads request data (cookies) or uncached IO. Can't be prerendered,
//                 so it MUST sit inside <Suspense>. The fallback goes in the shell,
//                 the real content streams in per request.
//
// Try this:
//   npm run build   -> look for "◐ /learn/rendering" (Partial Prerender) in the output
//   npm run start   -> reload a few times. The cached timestamp stays the same;
//                      the dynamic timestamp changes on every reload.
//   Then remove the <Suspense> around <RequestTime /> and run `npm run dev`:
//   the dev overlay shows a "blocking route" error. That error is the lesson.

import { Suspense } from "react";
import { cookies } from "next/headers";
import { cacheLife, cacheTag } from "next/cache";

// ---------- 2. CACHED ----------
async function getQuote() {
  "use cache";
  cacheLife("hours"); // revalidate hourly
  cacheTag("quote"); // lets a Server Action call updateTag("quote") later

  // Pretend this is a slow DB/API call
  await new Promise((r) => setTimeout(r, 500));
  return {
    text: "Make it work, make it right, make it fast.",
    fetchedAt: new Date().toISOString(),
  };
}

async function CachedQuote() {
  const quote = await getQuote();
  return (
    <section className="rounded border p-4">
      <h2 className="font-semibold">2. Cached (&quot;use cache&quot;)</h2>
      <p className="italic">&ldquo;{quote.text}&rdquo;</p>
      <p className="text-sm text-gray-500">computed at {quote.fetchedAt}</p>
    </section>
  );
}

// ---------- 3. DYNAMIC ----------
async function RequestTime() {
  // Reading a cookie makes this request-specific
  const visited = (await cookies()).get("visited")?.value ?? "no cookie";
  await new Promise((r) => setTimeout(r, 1000)); // slow, so you can watch it stream
  return (
    <section className="rounded border p-4">
      <h2 className="font-semibold">3. Dynamic (streamed)</h2>
      <p>cookie &quot;visited&quot;: {visited}</p>
      <p className="text-sm text-gray-500">rendered at {new Date().toISOString()}</p>
    </section>
  );
}

// ---------- PAGE ----------
export default function RenderingPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-8">
      {/* 1. STATIC */}
      <section className="rounded border p-4">
        <h1 className="text-xl font-bold">1. Static</h1>
        <p>This text is in the prerendered HTML. No server work per request.</p>
      </section>

      <CachedQuote />

      <Suspense
        fallback={<section className="rounded border p-4">Loading request data…</section>}
      >
        <RequestTime />
      </Suspense>
    </main>
  );
}
