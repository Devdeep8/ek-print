import Image from "next/image";
import Link from "next/link";
import { artworkForSlug, formatPaise, gradientForSlug } from "@/lib/catalog.data";
import { getMinPricePaise, type Product } from "@/services/catalog.service";

export function ProductCard({ product }: { product: Product }) {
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
        <div className="mt-1 flex items-baseline justify-between gap-2">
          {fromPricePaise !== null ? (
            <p className="text-sm font-bold text-brand">
              <span className="text-xs font-normal text-muted-foreground">from </span>
              {formatPaise(fromPricePaise)}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Price on request</p>
          )}
          <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-brand">
            Customize
          </span>
        </div>
      </div>
    </Link>
  );
}
