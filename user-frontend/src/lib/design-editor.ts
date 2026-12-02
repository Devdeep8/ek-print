import type { ProductDetail } from "@/services/catalog.service";
import type { DesignDocument, DesignSurface } from "@/services/design.service";

export const EDITOR_DENSITY = 4; // SVG/canvas pixels per millimetre; SVG export resets physical units.

export type PrintSpec = {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  surfaceLabels: string[];
};

const positive = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;

export function getPrintSpec(product: ProductDetail): PrintSpec {
  const json = product.specJson && typeof product.specJson === "object"
    ? product.specJson as Record<string, unknown>
    : {};
  const stored = json.editor && typeof json.editor === "object"
    ? json.editor as Record<string, unknown>
    : {};
  const slug = product.slug.toLowerCase();
  let fallback = { trimWidthMm: 148, trimHeightMm: 210, bleedMm: 3, safeMarginMm: 5, surfaceLabels: ["Front"] };
  if (slug.includes("visiting-card")) fallback = { trimWidthMm: 90, trimHeightMm: 54, bleedMm: 3, safeMarginMm: 4, surfaceLabels: ["Front", "Back"] };
  else if (slug.includes("letterhead")) fallback = { trimWidthMm: 210, trimHeightMm: 297, bleedMm: 3, safeMarginMm: 6, surfaceLabels: ["Front"] };
  else if (slug.includes("brochure")) fallback = { trimWidthMm: 297, trimHeightMm: 210, bleedMm: 3, safeMarginMm: 5, surfaceLabels: ["Outside", "Inside"] };
  else if (slug.includes("id-card")) fallback = { trimWidthMm: 86, trimHeightMm: 54, bleedMm: 3, safeMarginMm: 4, surfaceLabels: ["Front", "Back"] };
  else if (slug.includes("poster")) fallback = { trimWidthMm: 420, trimHeightMm: 594, bleedMm: 3, safeMarginMm: 8, surfaceLabels: ["Front"] };
  else if (slug.includes("calendar")) fallback = { trimWidthMm: 210, trimHeightMm: 148, bleedMm: 3, safeMarginMm: 5, surfaceLabels: ["Cover", ...Array.from({ length: 12 }, (_, index) => `Month ${index + 1}`)] };
  else if (slug.includes("bag")) fallback = { trimWidthMm: 180, trimHeightMm: 230, bleedMm: 5, safeMarginMm: 8, surfaceLabels: ["Front", "Back"] };
  else if (slug.includes("box")) fallback = { trimWidthMm: 150, trimHeightMm: 100, bleedMm: 3, safeMarginMm: 6, surfaceLabels: ["Front"] };
  else if (slug.includes("label")) fallback = { trimWidthMm: 90, trimHeightMm: 55, bleedMm: 3, safeMarginMm: 4, surfaceLabels: ["Front"] };

  const surfaces = Array.isArray(stored.surfaces) && stored.surfaces.every((item) => typeof item === "string")
    ? stored.surfaces as string[]
    : fallback.surfaceLabels;
  return {
    trimWidthMm: positive(stored.trimWidthMm, fallback.trimWidthMm),
    trimHeightMm: positive(stored.trimHeightMm, fallback.trimHeightMm),
    bleedMm: typeof stored.bleedMm === "number" && stored.bleedMm >= 0 ? stored.bleedMm : fallback.bleedMm,
    safeMarginMm: typeof stored.safeMarginMm === "number" && stored.safeMarginMm >= 0 ? stored.safeMarginMm : fallback.safeMarginMm,
    surfaceLabels: surfaces.length > 0 ? surfaces : fallback.surfaceLabels,
  };
}

export function createStarterDocument(product: ProductDetail, variantId: string | null): DesignDocument {
  const spec = getPrintSpec(product);
  const widthPx = Math.round((spec.trimWidthMm + spec.bleedMm * 2) * EDITOR_DENSITY);
  const heightPx = Math.round((spec.trimHeightMm + spec.bleedMm * 2) * EDITOR_DENSITY);
  const surfaces: DesignSurface[] = spec.surfaceLabels.map((label, index) => ({
    id: `surface-${index + 1}`,
    label,
    canvas: {
      version: "7.4.0",
      width: widthPx,
      height: heightPx,
      background: "#ffffff",
      objects: [],
    },
  }));
  return {
    version: 1,
    productSlug: product.slug,
    variantId,
    surfaces,
    updatedAt: new Date().toISOString(),
    printSpec: {
      trimWidthMm: spec.trimWidthMm,
      trimHeightMm: spec.trimHeightMm,
      bleedMm: spec.bleedMm,
      safeMarginMm: spec.safeMarginMm,
    },
  };
}

export function canvasDimensions(spec: PrintSpec) {
  const widthMm = spec.trimWidthMm + spec.bleedMm * 2;
  const heightMm = spec.trimHeightMm + spec.bleedMm * 2;
  return {
    widthMm,
    heightMm,
    widthPx: Math.round(widthMm * EDITOR_DENSITY),
    heightPx: Math.round(heightMm * EDITOR_DENSITY),
    trimX: spec.bleedMm * EDITOR_DENSITY,
    trimY: spec.bleedMm * EDITOR_DENSITY,
    trimWidthPx: Math.round(spec.trimWidthMm * EDITOR_DENSITY),
    trimHeightPx: Math.round(spec.trimHeightMm * EDITOR_DENSITY),
    safeInsetPx: (spec.bleedMm + spec.safeMarginMm) * EDITOR_DENSITY,
  };
}
