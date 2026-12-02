import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ApiError } from "@/services/api.service";
import { catalogService, type Category, type Product } from "@/services/catalog.service";

type CategoryResult =
  | { kind: "ready"; category: Category; children: Category[]; products: Product[] }
  | { kind: "unavailable"; category: null };

async function loadCategory(slug: string): Promise<CategoryResult> {
  try {
    const category = await catalogService.getCategoryBySlug(slug);
    const { items } = await catalogService.listProducts({ category: slug, limit: 48 });
    return { kind: "ready", category, children: category.children ?? [], products: items };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    return { kind: "unavailable", category: null };
  }
}

export async function CategoryView({ slug }: { slug: string }) {
  const result = await loadCategory(slug);

  if (result.kind === "unavailable") {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Category unavailable</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          We couldn’t load this category right now. Please try again in a moment.
        </p>
        <Link href={`/categories/${slug}`} className="mt-5 inline-flex text-sm font-semibold text-brand hover:text-brand-dark">
          Try again
        </Link>
      </main>
    );
  }

  const { category, children, products } = result;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-brand">Home</Link>
        <span className="px-2">/</span>
        <span aria-current="page" className="text-foreground">{category.name}</span>
      </nav>

      <header className="border-b pb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Shop by category</p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
      </header>

      {children.length > 0 && (
        <nav aria-label="Subcategories" className="flex flex-wrap gap-2 py-5">
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/categories/${child.slug}`}
              className="rounded-full border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-brand hover:bg-brand-tint"
            >
              {child.name}
              {typeof child.productCount === "number" && (
                <span className="ml-2 text-xs text-muted-foreground">{child.productCount}</span>
              )}
            </Link>
          ))}
        </nav>
      )}

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 py-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <section className="my-8 rounded-xl border bg-surface px-6 py-12 text-center">
          <h2 className="font-display text-xl font-semibold">No products here yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            This category is ready for new products. Browse another category or check back soon.
          </p>
          <Link href="/#categories" className="mt-5 inline-flex text-sm font-semibold text-brand hover:text-brand-dark">
            Browse all categories
          </Link>
        </section>
      )}
    </main>
  );
}
