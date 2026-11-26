import Link from "next/link";

// Rendered when getWorkspace() calls notFound(): bad slug OR you're not a member.
export default function WorkspaceNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-24 text-center">
      <h2 className="text-lg font-semibold">Not found</h2>
      <p className="text-sm text-zinc-500">This page doesn&apos;t exist, or you don&apos;t have access to it.</p>
      <Link href="/" className="text-sm text-indigo-600 hover:underline">
        Go home
      </Link>
    </div>
  );
}
