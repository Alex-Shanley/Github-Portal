import Link from "next/link";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6">
      <div className="max-w-sm text-center">
        <p className="font-mono text-sm text-muted">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">There&apos;s no page here</h1>
        <p className="mt-2 text-sm text-muted">The link may be old, or the project isn&apos;t in your portal.</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent"
        >
          Back to projects
        </Link>
      </div>
    </main>
  );
}
