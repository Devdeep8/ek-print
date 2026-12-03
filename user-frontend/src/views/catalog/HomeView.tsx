"use client";

// src/views/catalog/HomeView.tsx
// Public storefront home — no login required. Categories and bestsellers
// load from the catalog API (catalog.service) with skeleton loading.
// FALLBACK: while the API is unreachable or unseeded we render the
// catalog.data.ts placeholder arrays (TEAM_AND_SPRINTS rule 3 — placeholder
// fallback allowed only while an API is not yet live, clearly marked).
import { useEffect, useState, type ComponentType, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BadgeCheck, Camera, CreditCard, FileText, IndianRupee, Megaphone,
  Package, Palette, ShieldCheck, SlidersHorizontal, Sparkles, Tags,
  Truck, Upload, Headphones, MousePointerClick,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import {
  CATEGORIES, FEATURED, artworkForSlug, formatPaise, gradientForSlug, type CategoryCard,
} from "@/lib/catalog.data";
import {
  catalogService, getMinPricePaise, type Category, type CategoryFamily, type Product,
} from "@/services/catalog.service";
import { siteContentService, type SiteBanner } from "@/services/site-content.service";

const BESTSELLER_COUNT = 8;
const CATEGORY_SKELETON_COUNT = 6;

const CATEGORY_ICONS: Record<CategoryCard["icon"], ComponentType<{ className?: string }>> = {
  FileText, Megaphone, CreditCard, Package, Tags, Sparkles, Camera,
};

// API categories carry no icon — map the §4 family to the same icon set.
const FAMILY_ICONS: Partial<Record<CategoryFamily, ComponentType<{ className?: string }>>> = {
  corporate_stationery: FileText,
  marketing_materials: Megaphone,
  corporate_identity: CreditCard,
  packaging: Package,
  labels_stickers: Tags,
  custom_printing: Sparkles,
  photo_personalization: Camera,
};

const familyIcon = (family: CategoryFamily): ComponentType<{ className?: string }> =>
  FAMILY_ICONS[family] ?? Sparkles;

/** Home shows top-level families only; child categories get landing pages in Sprint 2. */
function topLevelCategories(categories: Category[]): Category[] {
  return categories
    .filter((category) => category.parentId === null && category.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

type HomeCatalogState = {
  isLoading: boolean;
  /** null → API unavailable: render the placeholder fallback. */
  categories: Category[] | null;
  bestsellers: Product[] | null;
  banners: SiteBanner[];
}

function useHomeCatalog(): HomeCatalogState {
  const [state, setState] = useState<HomeCatalogState>({
    isLoading: true,
    categories: null,
    bestsellers: null,
    banners: [],
  });

  useEffect(() => {
    let cancelled = false;

    // allSettled: one failing request must not take the other section down.
    void Promise.allSettled([
      catalogService.getCategories(),
      catalogService.listProducts({ sort: "popular", limit: BESTSELLER_COUNT }),
      siteContentService.getBanners(),
    ]).then(([categoriesResult, productsResult, bannersResult]) => {
      if (cancelled) return;
      const categories = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
      const items = productsResult.status === "fulfilled" ? productsResult.value.items : [];
      setState({
        isLoading: false,
        // An empty (unseeded) API also falls back — the store stays browsable.
        categories: categories.length > 0 ? categories : null,
        bestsellers: items.length > 0 ? items : null,
        banners: bannersResult.status === "fulfilled" ? bannersResult.value : [],
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

function HeroSearch() {
  const { t } = useLanguage();
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");
  }

  const suggestions = [
    t("home.search.suggestion1"), t("home.search.suggestion2"), t("home.search.suggestion3"),
    t("home.search.suggestion4"), t("home.search.suggestion5"), t("home.search.suggestion6"),
  ];

  return (
    <div className="mx-auto mt-8 w-full max-w-2xl">
      <form onSubmit={submit} className="flex items-center gap-2 rounded-full border bg-card p-2 shadow-[var(--shadow-card)]">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("home.hero.searchPlaceholder")}
          aria-label={t("home.hero.searchPlaceholder")}
          className="h-10 min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-dark"
        >
          {t("home.hero.ctaSearch")}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {suggestions.map((s) => (
          <Link
            key={s}
            href={`/search?q=${encodeURIComponent(s)}`}
            className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            {s}
          </Link>
        ))}
      </div>
    </div>
  );
}

type CategoryTileProps = {
  name: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  note?: string;
};

function CategoryTile({ name, href, icon: Icon, note }: CategoryTileProps) {
  return (
    <Link
      href={href}
      className="group rounded-xl border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-[var(--shadow-card)]"
    >
      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-tint text-brand">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold leading-snug">{name}</p>
      {note ? <p className="mt-1 text-xs leading-snug text-muted-foreground">{note}</p> : null}
    </Link>
  );
}

type ProductTileProps = {
  name: string;
  href: string;
  slug: string;
  imageSrc: string | null;
  fromPricePaise: number | null;
  fromLabel: string;
  customizeLabel: string;
};

function ProductTile({ name, href, slug, imageSrc, fromPricePaise, fromLabel, customizeLabel }: ProductTileProps) {
  const productImage = imageSrc || artworkForSlug(slug);

  return (
    <Link
      href={href}
      className="group overflow-hidden rounded-xl border bg-card transition-all hover:shadow-[var(--shadow-card)]"
    >
      <div className="relative aspect-[4/3]">
        {productImage ? (
          <Image
            src={productImage}
            alt={name}
            fill
            sizes="(max-width: 767px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${gradientForSlug(slug)}`} aria-hidden="true" />
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-medium">{name}</p>
        <div className="mt-1 flex items-baseline justify-between">
          {fromPricePaise !== null && (
            <p className="text-sm font-bold text-brand">
              <span className="text-xs font-normal text-muted-foreground">{fromLabel} </span>
              {formatPaise(fromPricePaise)}
            </p>
          )}
          <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-brand">
            {customizeLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}

function CategorySkeletonCard() {
  return (
    <div className="rounded-xl border bg-card p-4" aria-hidden="true">
      <div className="size-10 animate-pulse rounded-lg bg-surface" />
      <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-surface" />
      <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-surface" />
    </div>
  );
}

function ProductSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card" aria-hidden="true">
      <div className="aspect-[4/3] animate-pulse bg-surface" />
      <div className="p-3">
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
        <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-surface" />
      </div>
    </div>
  );
}

export function HomeView() {
  const { t, lang } = useLanguage();
  const { isLoading, categories, bestsellers, banners } = useHomeCatalog();

  const steps = [
    { icon: MousePointerClick, label: t("home.how.step1") },
    { icon: SlidersHorizontal, label: t("home.how.step2") },
    { icon: Upload, label: t("home.how.step3") },
    { icon: CreditCard, label: t("home.how.step4") },
    { icon: Package, label: t("home.how.step5") },
  ];

  const why = [
    { icon: BadgeCheck, label: t("home.why.item1") },
    { icon: Palette, label: t("home.why.item2") },
    { icon: IndianRupee, label: t("home.why.item3") },
    { icon: ShieldCheck, label: t("home.why.item4") },
    { icon: Truck, label: t("home.why.item5") },
    { icon: Headphones, label: t("home.why.item6") },
  ];

  return (
    <main>
      {/* Hero */}
      <section className="border-b bg-gradient-to-b from-brand-tint to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <span className="inline-flex items-center rounded-full border bg-card px-3 py-1 text-xs font-medium text-brand">
            {t("common.tagline")}
          </span>
          <h1 className="font-display mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("home.hero.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            {t("home.hero.subtitle")}
          </p>
          <HeroSearch />
        </div>
      </section>

      {banners.length > 0 && (
        <section aria-label="Featured promotions" className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
          {banners.map((banner) => {
            const content = (
              <>
                <picture className="relative block aspect-[16/7] overflow-hidden bg-surface">
                  {banner.mobileImageUrl && (
                    <source media="(max-width: 640px)" srcSet={banner.mobileImageUrl} />
                  )}
                  <Image
                    src={banner.imageUrl}
                    alt={banner.title}
                    fill
                    sizes="(max-width: 767px) 100vw, 33vw"
                    className="object-cover"
                  />
                </picture>
                <div className="p-4">
                  <h2 className="font-display text-lg font-semibold">{banner.title}</h2>
                  {banner.content ? (
                    <div className="mt-2 text-sm leading-relaxed text-muted-foreground [&_a]:text-brand [&_a]:underline [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mt-2 [&_ul]:list-disc">
                      <div dangerouslySetInnerHTML={{ __html: banner.content }} />
                    </div>
                  ) : banner.subtitle ? (
                    <div
                      className="mt-2 text-sm leading-relaxed text-muted-foreground"
                      dangerouslySetInnerHTML={{ __html: banner.subtitle }}
                    />
                  ) : null}
                </div>
              </>
            );

            return banner.linkUrl ? (
              <Link
                key={banner.id}
                href={banner.linkUrl}
                className="overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-[var(--shadow-card)]"
              >
                {content}
              </Link>
            ) : (
              <article key={banner.id} className="overflow-hidden rounded-xl border bg-card">
                {content}
              </article>
            );
          })}
        </section>
      )}

      {/* Popular categories */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">{t("home.categories.title")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("home.categories.subtitle")}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {isLoading ? (
            Array.from({ length: CATEGORY_SKELETON_COUNT }, (_, i) => (
              <CategorySkeletonCard key={`category-skeleton-${i}`} />
            ))
          ) : categories ? (
            topLevelCategories(categories).map((category) => (
              <CategoryTile
                key={category.id}
                name={category.name}
                href={`/categories/${category.slug}`}
                icon={familyIcon(category.family)}
              />
            ))
          ) : (
            // PLACEHOLDER FALLBACK (rule 3) — API unreachable or unseeded.
            CATEGORIES.map((c) => (
              <CategoryTile
                key={c.slug}
                name={lang === "hi" ? c.nameHi : c.nameEn}
                note={lang === "hi" ? c.countHi : c.countEn}
                href={`/categories/${c.slug}`}
                icon={CATEGORY_ICONS[c.icon]}
              />
            ))
          )}
        </div>
      </section>

      {/* Bestsellers */}
      <section className="bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">{t("home.featured.title")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("home.featured.subtitle")}</p>
            </div>
            <Link href="/search" className="hidden text-sm font-medium text-brand hover:text-brand-dark sm:block">
              {t("home.featured.viewAll")}
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {isLoading ? (
              Array.from({ length: BESTSELLER_COUNT }, (_, i) => (
                <ProductSkeletonCard key={`product-skeleton-${i}`} />
              ))
            ) : bestsellers ? (
              bestsellers.map((product) => (
                <ProductTile
                  key={product.id}
                  name={product.name}
                  slug={product.slug}
                  imageSrc={product.baseImage}
                  fromPricePaise={getMinPricePaise(product)}
                  href={`/products/${product.slug}`}
                  fromLabel={t("home.featured.from")}
                  customizeLabel={t("home.featured.customize")}
                />
              ))
            ) : (
              // PLACEHOLDER FALLBACK (rule 3) — API unreachable or unseeded.
              // Placeholder prices are rupees; the tile contract is paise.
              FEATURED.map((p) => (
                <ProductTile
                  key={p.slug}
                  name={lang === "hi" ? p.nameHi : p.nameEn}
                  slug={p.slug}
                  imageSrc={null}
                  fromPricePaise={p.fromPrice * 100}
                  href={`/products/${p.slug}`}
                  fromLabel={t("home.featured.from")}
                  customizeLabel={t("home.featured.customize")}
                />
              ))
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-center text-2xl font-bold tracking-tight">{t("home.how.title")}</h2>
        <ol className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.label} className="flex flex-col items-center text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <s.icon className="mt-3 size-5 text-muted-foreground" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium leading-snug">{s.label}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Business band */}
      <section className="bg-forest text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{t("home.business.title")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">{t("home.business.subtitle")}</p>
            <Link
              href="/bulk-orders"
              className="mt-6 inline-flex h-10 items-center rounded-md bg-ek-orange px-5 text-sm font-semibold text-secondary-foreground transition-transform hover:translate-x-px hover:translate-y-px"
            >
              {t("home.business.cta")}
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              t("home.business.point1"), t("home.business.point2"), t("home.business.point3"),
              t("home.business.point4"), t("home.business.point5"), t("home.business.point6"),
            ].map((point) => (
              <li key={point} className="flex items-start gap-2 text-sm text-white/85">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-ek-orange" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Why EK Print */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-center text-2xl font-bold tracking-tight">{t("home.why.title")}</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {why.map((w) => (
            <div key={w.label} className="rounded-xl border bg-card p-4 text-center">
              <w.icon className="mx-auto size-5 text-brand" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium leading-snug">{w.label}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
