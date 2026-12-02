"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Check, PackageCheck, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { artworkForSlug, formatPaise, gradientForSlug } from "@/lib/catalog.data";
import { designService, type DesignProject } from "@/services/design.service";
import type { Option, OptionGroup, ProductDetail, Variant } from "@/services/catalog.service";
import { useAuthStore } from "@/store/auth.store";

type ArtworkChoice = "upload" | "design_assistance";

const GST_RATE = 0.18;

function getVariantTiers(variant: Variant) {
  return [...(variant.priceTiers ?? variant.tiers ?? [])].sort((a, b) => a.minQty - b.minQty);
}

function getInitialSelections(product: ProductDetail, variantId?: string): Record<string, string> {
  const firstVariant = product.variants.find((variant) => variant.id === variantId && variant.isActive)
    ?? product.variants.find((variant) => variant.isActive);
  return Object.fromEntries(
    product.optionGroups
      .filter((group) => group.inputType === "select" && (group.options?.length ?? 0) > 0)
      .map((group) => [
        group.code,
        firstVariant?.optionComboJson[group.code] ?? group.options?.[0]?.code ?? "",
      ]),
  );
}

function getDefaultArtworkMethod(product: ProductDetail): ArtworkChoice {
  const methods = product.artworkMethods ?? [];
  if (methods.length === 0 || methods.includes("upload")) return "upload";
  return "design_assistance";
}

function getMatchingVariant(
  variants: Variant[],
  groups: OptionGroup[],
  selections: Record<string, string>,
): Variant | null {
  const selectableGroups = groups.filter(
    (group) => group.inputType === "select" && (group.options?.length ?? 0) > 0,
  );
  const activeVariants = variants.filter((variant) => variant.isActive);

  if (selectableGroups.length === 0) return activeVariants[0] ?? null;

  return activeVariants.find((variant) =>
    selectableGroups.every(
      (group) => variant.optionComboJson[group.code] === selections[group.code],
    ),
  ) ?? null;
}

function OptionSelector({
  group,
  selected,
  onSelect,
}: {
  group: OptionGroup;
  selected: string;
  onSelect: (option: Option) => void;
}) {
  const options = group.options ?? [];
  if (options.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">No options are currently available.</p>;
  }

  return (
    <div role="radiogroup" aria-label={group.label} className="mt-3 flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = selected === option.code;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(option)}
            className={`min-h-10 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
              isSelected
                ? "border-forest bg-brand-tint font-semibold text-forest"
                : "border-border bg-card hover:border-brand"
            }`}
          >
            <span className="flex items-center gap-2">
              {isSelected && <Check className="size-4" aria-hidden="true" />}
              {option.label}
              {option.priceDeltaPaise !== 0 && (
                <span className="text-xs text-muted-foreground">
                  {option.priceDeltaPaise > 0 ? "+" : ""}
                  {formatPaise(option.priceDeltaPaise)}/piece
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DeliveryEstimate({ product }: { product: ProductDetail }) {
  const [pincode, setPincode] = useState("");
  const isValid = /^\d{6}$/.test(pincode);

  return (
    <section className="rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <Truck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Delivery estimate</h2>
          <label htmlFor="pincode" className="mt-2 block text-xs text-muted-foreground">
            Enter your 6-digit pincode
          </label>
          <Input
            id="pincode"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            pattern="[0-9]{6}"
            value={pincode}
            onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="e.g. 110001"
            className="mt-1 max-w-48"
          />
          {isValid ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground" aria-live="polite">
              Production usually takes {product.leadTimeDaysMin}–{product.leadTimeDaysMax} business days.
              Pincode serviceability and transit time will be confirmed at checkout.
            </p>
          ) : pincode.length > 0 ? (
            <p className="mt-2 text-xs text-danger" aria-live="polite">Enter a valid 6-digit pincode.</p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              Production: {product.leadTimeDaysMin}–{product.leadTimeDaysMax} business days.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ArtworkMethodChooser({
  product,
  selected,
  onChange,
  variant,
  quantity,
}: {
  product: ProductDetail;
  selected: ArtworkChoice;
  onChange: (choice: ArtworkChoice) => void;
  variant: Variant | null;
  quantity: number;
}) {
  const methods = product.artworkMethods?.length
    ? new Set(product.artworkMethods)
    : new Set<ArtworkChoice>(["upload", "design_assistance"]);

  return (
    <section>
      <h2 className="font-display text-lg font-semibold">Artwork method</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {methods.has("upload") && (
          <button
            type="button"
            onClick={() => {
              onChange("upload");
            }}
            aria-pressed={selected === "upload"}
            className={`rounded-lg border p-3 text-left text-sm transition-colors ${
              selected === "upload" ? "border-forest bg-brand-tint" : "bg-card hover:border-brand"
            }`}
          >
            <span className="font-semibold">Upload artwork</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              Print-ready files can be added in the ordering flow.
            </span>
          </button>
        )}
        {methods.has("design_assistance") && (
          <button
            type="button"
            onClick={() => {
              onChange("design_assistance");
            }}
            aria-pressed={selected === "design_assistance"}
            className={`rounded-lg border p-3 text-left text-sm transition-colors ${
              selected === "design_assistance" ? "border-forest bg-brand-tint" : "bg-card hover:border-brand"
            }`}
          >
            <span className="font-semibold">Design assistance</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              Our team will help prepare your artwork.
            </span>
          </button>
        )}
        <Link
          href={`/products/${product.slug}/design${variant ? `?variantId=${encodeURIComponent(variant.id)}&quantity=${quantity}` : ""}`}
          className="rounded-lg border border-brand/30 bg-brand-tint p-3 text-left text-sm transition-colors hover:border-brand"
        >
          <span className="font-semibold">Create your design</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            Build your artwork in the online editor.
          </span>
        </Link>
      </div>
      {selected === "upload" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Artwork upload is not connected in this browsing slice; your file will be attached during ordering.
        </p>
      )}
    </section>
  );
}

export function ProductConfigurator({
  product,
  selection,
}: {
  product: ProductDetail;
  selection?: { variantId?: string; designId?: string; quantity?: string };
}) {
  const router = useRouter();
  const auth = useAuthStore();
  const initialQuantity = Number.parseInt(selection?.quantity ?? "", 10);
  const [selections, setSelections] = useState(() => getInitialSelections(product, selection?.variantId));
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(() => Number.isSafeInteger(initialQuantity) && initialQuantity > 0 ? Math.min(initialQuantity, 100_000) : 1);
  const [artworkMethod, setArtworkMethod] = useState<ArtworkChoice>(() => getDefaultArtworkMethod(product));
  const [designResolution, setDesignResolution] = useState<{ id: string; project: DesignProject | null; message: string | null } | null>(null);

  const variant = useMemo(
    () => getMatchingVariant(product.variants, product.optionGroups, selections),
    [product.optionGroups, product.variants, selections],
  );
  const resolvedDesign = selection?.designId && designResolution?.id === selection.designId ? designResolution : null;
  const variantMismatch = Boolean(resolvedDesign?.project?.documentJson.variantId && resolvedDesign.project.documentJson.variantId !== variant?.id);
  const attachedDesign = variantMismatch ? null : resolvedDesign?.project ?? null;
  const designStatus = !selection?.designId
    ? null
    : !auth.hydrated
      ? "Checking saved design…"
      : !auth.authenticated
        ? "Sign in to confirm this saved design belongs to your account."
      : resolvedDesign?.message ?? (variantMismatch
        ? "This design was created for different product options. Reopen it with the matching variant."
        : "Checking saved design…");

  useEffect(() => {
    if (!selection?.designId || !auth.hydrated || !auth.authenticated) return;
    let cancelled = false;
    designService.get(selection.designId).then((design) => {
      if (cancelled) return;
      if (design.productId !== product.id || design.documentJson.productSlug !== product.slug) {
        setDesignResolution({ id: selection.designId!, project: null, message: "This design does not match this product." });
        return;
      }
      setDesignResolution({ id: selection.designId!, project: design, message: null });
    }).catch((error: unknown) => {
      if (!cancelled) {
        setDesignResolution({ id: selection.designId!, project: null, message: error instanceof Error ? error.message : "This design could not be loaded." });
      }
    });
    return () => { cancelled = true; };
  }, [auth.authenticated, auth.hydrated, product.id, product.slug, selection?.designId]);
  const tiers = variant ? getVariantTiers(variant) : [];
  const optionDeltaPaise = product.optionGroups.reduce((total, group) => {
    const option = group.options?.find((item) => item.code === selections[group.code]);
    return total + (option?.priceDeltaPaise ?? 0);
  }, 0);
  const unitBasePaise = variant
    ? tiers.filter((tier) => tier.minQty <= quantity).at(-1)?.pricePaise ?? variant.pricePaise
    : 0;
  const baseSubtotalPaise = unitBasePaise * quantity;
  const customizationPaise = optionDeltaPaise * quantity;
  const subtotalPaise = baseSubtotalPaise + customizationPaise;
  const gstPaise = Math.round(subtotalPaise * GST_RATE);
  const totalPaise = subtotalPaise + gstPaise;
  const needsCustomQuote = product.optionGroups.some(
    (group) => group.inputType !== "select" && customValues[group.code]?.trim(),
  );
  const tierQuantities = Array.from(new Set([1, ...tiers.map((tier) => tier.minQty)])).sort((a, b) => a - b);
  const gallery = product.imagesJson?.filter(Boolean) ?? [];
  const heroImage = gallery[0] ?? product.baseImage ?? artworkForSlug(product.slug);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-brand">Home</Link>
        {product.category && (
          <>
            <span className="px-2">/</span>
            <Link href={`/categories/${product.category.slug}`} className="hover:text-brand">
              {product.category.name}
            </Link>
          </>
        )}
        <span className="px-2">/</span>
        <span aria-current="page" className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:gap-12">
        <section>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-surface">
            {heroImage ? (
              <Image
                src={heroImage}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 55vw"
                className="object-cover"
              />
            ) : (
              <div
                className={`absolute inset-0 bg-gradient-to-br ${gradientForSlug(product.slug)}`}
                aria-hidden="true"
              />
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {gallery.slice(1, 5).map((image, index) => (
                <div key={`${image}-${index}`} className="relative aspect-square overflow-hidden rounded-lg border bg-surface">
                  <Image src={image} alt={`${product.name} view ${index + 2}`} fill sizes="20vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}
          <div className="mt-5">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>
            {product.ratingCount > 0 && (
              <p className="mt-2 text-sm text-muted-foreground">
                ★ {product.ratingAvg.toFixed(1)} <span className="px-1">·</span> {product.ratingCount} reviews
              </p>
            )}
            {product.description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}
            {variant?.stockStatus && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-tint px-3 py-1 text-xs font-medium text-forest">
                <PackageCheck className="size-4" aria-hidden="true" />
                {variant.stockStatus === "in_stock" ? "In stock" : "Made to order"}
              </p>
            )}
          </div>
        </section>

        <section className="space-y-7">
          {product.optionGroups.length > 0 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold">Customize your product</h2>
              {product.optionGroups.map((group) => (
                <fieldset key={group.id} className="border-b pb-5 last:border-0">
                  <legend className="text-sm font-semibold">
                    {group.label}
                    {group.isRequired && <span className="ml-1 text-danger" aria-label="required">*</span>}
                  </legend>
                  {group.inputType === "select" ? (
                    <OptionSelector
                      group={group}
                      selected={selections[group.code] ?? ""}
                      onSelect={(option) => setSelections((current) => ({ ...current, [group.code]: option.code }))}
                    />
                  ) : (
                    <div className="mt-3">
                      <label htmlFor={`custom-${group.code}`} className="sr-only">{group.label}</label>
                      <div className="flex max-w-sm items-center gap-2">
                        <Input
                          id={`custom-${group.code}`}
                          type={group.inputType}
                          min={group.inputType === "number" ? "1" : undefined}
                          value={customValues[group.code] ?? ""}
                          onChange={(event) =>
                            setCustomValues((current) => ({ ...current, [group.code]: event.target.value }))
                          }
                          placeholder={`Enter ${group.label.toLowerCase()}`}
                        />
                        {group.inputUnit && <span className="text-sm text-muted-foreground">{group.inputUnit}</span>}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Custom dimensions need a quote; they are not included in the live estimate.
                      </p>
                    </div>
                  )}
                </fieldset>
              ))}
            </div>
          )}

          <section aria-labelledby="quantity-heading">
            <h2 id="quantity-heading" className="font-display text-lg font-semibold">Quantity &amp; bulk pricing</h2>
            <div className="mt-3 overflow-hidden rounded-lg border">
              <div className="grid grid-cols-[1fr_auto_auto] gap-3 bg-surface px-3 py-2 text-xs font-semibold text-muted-foreground">
                <span>Order quantity</span><span>Per piece</span><span>Total</span>
              </div>
              {variant ? (
                tierQuantities.map((tierQuantity) => {
                  const unitPrice =
                    (tiers.filter((tier) => tier.minQty <= tierQuantity).at(-1)?.pricePaise ?? variant.pricePaise) +
                    optionDeltaPaise;
                  return (
                    <button
                      key={tierQuantity}
                      type="button"
                      onClick={() => setQuantity(tierQuantity)}
                      aria-pressed={quantity === tierQuantity}
                      className={`grid w-full grid-cols-[1fr_auto_auto] gap-3 border-t px-3 py-3 text-left text-sm transition-colors ${
                        quantity === tierQuantity ? "bg-brand-tint" : "bg-card hover:bg-surface"
                      }`}
                    >
                      <span>{tierQuantity === 1 ? "1 piece" : `${tierQuantity.toLocaleString("en-IN")} pieces`}</span>
                      <span>{formatPaise(unitPrice)}</span>
                      <span className="font-semibold">{formatPaise(unitPrice * tierQuantity)}</span>
                    </button>
                  );
                })
              ) : (
                <p className="border-t px-3 py-3 text-sm text-muted-foreground">
                  Choose an available combination to see quantity pricing.
                </p>
              )}
            </div>
            <label htmlFor="quantity" className="mt-3 block text-xs font-medium text-muted-foreground">
              Or enter another quantity
            </label>
            <Input
              id="quantity"
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(Math.max(1, Number.parseInt(event.target.value, 10) || 1))}
              className="mt-1 max-w-40"
            />
            {!variant && (
              <p className="mt-2 text-sm text-danger" role="status">
                {product.variants.some((item) => item.isActive)
                  ? "This option combination is not available. Choose another set of options."
                  : "Pricing is not configured for this product yet."}
              </p>
            )}
          </section>

          {selection?.designId && (
            <section aria-live="polite" className="rounded-xl border border-brand/30 bg-brand-tint p-4">
              {attachedDesign ? (
                <>
                  <p className="text-sm font-semibold text-forest">Design selected: {attachedDesign.name}</p>
                  <p className="mt-1 text-xs text-forest/80">Saved artwork is linked to this product configuration.</p>
                  <Link href={`/products/${product.slug}/design?designId=${encodeURIComponent(attachedDesign.id)}${variant ? `&variantId=${encodeURIComponent(variant.id)}` : ""}&quantity=${quantity}`} className="mt-3 inline-flex text-sm font-semibold text-brand hover:text-brand-dark">Open design</Link>
                  <button type="button" onClick={() => {
                    const params = new URLSearchParams();
                    if (variant) params.set("variantId", variant.id);
                    params.set("quantity", String(quantity));
                    router.replace(`/products/${product.slug}?${params.toString()}`, { scroll: false });
                  }} className="ml-4 text-sm text-muted-foreground underline">Remove</button>
                </>
              ) : (
                <p className="text-sm text-forest">{designStatus ?? "Checking saved design…"}</p>
              )}
            </section>
          )}
          <ArtworkMethodChooser product={product} selected={artworkMethod} onChange={setArtworkMethod} variant={variant} quantity={quantity} />
          <DeliveryEstimate product={product} />

          <section aria-labelledby="price-heading" className="rounded-xl border bg-surface p-4 sm:p-5">
            <h2 id="price-heading" className="font-display text-lg font-semibold">Estimated price</h2>
            {variant ? (
              <>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Product · {quantity.toLocaleString("en-IN")} pieces</dt>
                    <dd className="font-medium tabular-nums">{formatPaise(baseSubtotalPaise)}</dd>
                  </div>
                  {customizationPaise !== 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Selected options</dt>
                      <dd className="font-medium tabular-nums">{formatPaise(customizationPaise)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Estimated GST (18%)</dt>
                    <dd className="font-medium tabular-nums">{formatPaise(gstPaise)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t pt-3">
                    <dt className="font-semibold">Estimated total</dt>
                    <dd className="text-lg font-bold tabular-nums text-brand">{formatPaise(totalPaise)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 text-xs">
                    <dt className="text-muted-foreground">Shipping</dt>
                    <dd className="text-muted-foreground">Calculated at checkout</dd>
                  </div>
                </dl>
                {needsCustomQuote && (
                  <p className="mt-3 rounded-md bg-ek-orange-soft p-3 text-xs leading-relaxed">
                    Custom input dimensions are not priced in this estimate. Contact us for a confirmed quote.
                  </p>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Prices are estimated from current catalog rates. Shipping and final taxes are confirmed at checkout.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Select an available option combination to see its estimated price.
              </p>
            )}
            <button
              type="button"
              disabled
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-md border-2 border-forest bg-brand px-5 text-sm font-semibold text-white opacity-70 shadow-[var(--shadow-press)]"
            >
              Add to cart — coming soon
            </button>
          </section>
        </section>
      </div>
    </main>
  );
}
