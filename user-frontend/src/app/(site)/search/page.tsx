// src/app/(site)/search/page.tsx
// Placeholder search results page — the live catalog search arrives with the
// Phase 1 catalog API. Echoes the query so hero search links never 404.
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">
        {q ? `"${q}"` : "Search"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Live product search arrives with the catalog launch. Browse categories instead.
      </p>
      <Link
        href="/#categories"
        className="mt-6 inline-flex h-9 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-muted"
      >
        Browse categories
      </Link>
    </main>
  );
}
