import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/services/api.service";
import { catalogService } from "@/services/catalog.service";
import { ProductConfigurator } from "@/views/catalog/ProductConfigurator";

type ProductResult =
  | { kind: "ready"; product: Awaited<ReturnType<typeof catalogService.getProductBySlug>> }
  | { kind: "unavailable" };

async function loadProduct(slug: string): Promise<ProductResult> {
  try {
    return { kind: "ready", product: await catalogService.getProductBySlug(slug) };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    return { kind: "unavailable" };
  }
}

export async function ProductView({
  slug,
  selection,
}: {
  slug: string;
  selection?: { variantId?: string; designId?: string; quantity?: string };
}) {
  const result = await loadProduct(slug);

  if (result.kind === "unavailable") {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Product unavailable</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          We couldn’t load this product right now. Please try again in a moment.
        </p>
        <Link href={`/products/${slug}`} className="mt-5 inline-flex text-sm font-semibold text-brand hover:text-brand-dark">
          Try again
        </Link>
      </main>
    );
  }

  return <ProductConfigurator product={result.product} selection={selection} />;
}
