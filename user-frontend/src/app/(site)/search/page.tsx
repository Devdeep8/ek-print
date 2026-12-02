// src/app/(site)/search/page.tsx
// Server-rendered search results against the catalog API
// (GET /api/v1/products?q=… via catalog.service). Copy is English-only like
// the rest of this page — no i18n keys exist for search and the JSONs are
// off-limits this sprint. On API failure the pre-API placeholder message is
// shown (TEAM_AND_SPRINTS rule 3) — the page never crashes.
import Link from "next/link";
import Image from "next/image";
import { catalogService, getMinPricePaise, type Product } from "@/services/catalog.service";
import { artworkForSlug, formatPaise, gradientForSlug } from "@/lib/catalog.data";

const SEARCH_PAGE_LIMIT = 24;

type SearchOutcome =
  | { kind: "idle" } // no query submitted
  | { kind: "unavailable" } // API unreachable — placeholder copy
  | { kind: "empty"; query: string }
  | { kind: "results"; query: string; products: Product[] };

async function runSearch(query: string): Promise<SearchOutcome> {
  try {
    const { items } = await catalogService.listProducts({ q: query, limit: SEARCH_PAGE_LIMIT });
    return items.length > 0
      ? { kind: "results", query, products: items }
      : { kind: "empty", query };
  } catch {
    return { kind: "unavailable" };
  }
}

// Mirrors HomeView's ProductTile, server-rendered (no client JS). Extract a
// shared component once a shared location is in scope — Sprint 2 PDP work.
function SearchResultCard({ product }: { product: Product }) {
  const fromPricePaise = getMinPricePaise(product);
  const imageSrc = product.baseImage || artworkForSlug(product.slug);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group overflow-hidden rounded-xl border bg-card transition-all hover:shadow-[var(--shadow-card)]"
    >
      <div className="relative aspect-[4/3]">
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(max-width: 767px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${gradientForSlug(product.slug)}`}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-medium">{product.name}</p>
        {fromPricePaise !== null && (
          <p className="mt-1 text-sm font-bold text-brand">
            <span className="text-xs font-normal text-muted-foreground">from </span>
            {formatPaise(fromPricePaise)}
          </p>
        )}
      </div>
    </Link>
  );
}

function BrowseCategoriesLink() {
  return (
    <Link
      href="/#categories"
      className="mt-6 inline-flex h-9 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-muted"
    >
      Browse categories
    </Link>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const outcome: SearchOutcome = query ? await runSearch(query) : { kind: "idle" };

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">
        {query ? `“${query}”` : "Search"}
      </h1>

      {outcome.kind === "idle" && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter a search term to find printing products — or browse categories instead.
          </p>
          <BrowseCategoriesLink />
        </>
      )}

      {outcome.kind === "unavailable" && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Live product search arrives with the catalog launch. Browse categories instead.
          </p>
          <BrowseCategoriesLink />
        </>
      )}

      {outcome.kind === "empty" && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            No products matched “{outcome.query}”. Try a different spelling, or browse categories.
          </p>
          <BrowseCategoriesLink />
        </>
      )}

      {outcome.kind === "results" && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            {outcome.products.length} {outcome.products.length === 1 ? "product" : "products"}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {outcome.products.map((product) => (
              <SearchResultCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
