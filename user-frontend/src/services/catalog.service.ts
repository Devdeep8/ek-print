// src/services/catalog.service.ts
// Typed client for the public catalog API (SYSTEM_DESIGN_BACKEND §5):
//   GET /api/v1/categories, /api/v1/categories/:slug
//   GET /api/v1/products?category=&family=&q=&minPrice=&maxPrice=&sort=&page=&limit=
//   GET /api/v1/products/:slug (optionGroups → options → variants → tiers)
// Money is integer paise everywhere (§4) — convert with formatPaise for display.
import { apiRequest } from "./api.service";

/** Category families per SYSTEM_DESIGN_BACKEND §4 (categories.family). */
export type CategoryFamily =
  | "corporate_stationery"
  | "marketing_materials"
  | "corporate_identity"
  | "packaging"
  | "labels_stickers"
  | "custom_printing"
  | "photo_personalization";

/** Sort keys for GET /products. §5 names the param, not the values — agreed set, see report. */
export type ProductSort = "popular" | "newest" | "price_asc" | "price_desc" | "rating";

export type ArtworkMethod = "upload" | "design_assistance" | "design_online";

export interface ProductEditorSetup {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  surfaces: string[];
  supportedObjects: Array<"text" | "image" | "shape">;
  variantSizes?: Record<string, { trimWidthMm: number; trimHeightMm: number }>;
  packagingPanel?: string;
}

export type ProductSpecJson = Record<string, unknown> & { editor?: ProductEditorSetup };

export interface Category {
  id: string;
  name: string;
  slug: string;
  family: CategoryFamily;
  parentId: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
  children?: Category[];
}

export interface Option {
  id: string;
  optionGroupId: string;
  code: string;
  label: string;
  /** Added to the variant base price when chosen — integer paise. */
  priceDeltaPaise: number;
  sortOrder: number;
}

export interface OptionGroup {
  id: string;
  productId: string;
  code: string;
  label: string;
  inputType: "select" | "text" | "number";
  inputUnit: "mm" | "cm" | "in" | null;
  isRequired: boolean;
  sortOrder: number;
  /** Present on product detail responses (getProductBySlug). */
  options?: Option[];
}

export interface PriceTier {
  id: string;
  variantId: string;
  minQty: number;
  pricePaise: number;
}

export interface Variant {
  id: string;
  productId: string;
  sku: string;
  optionComboJson: Record<string, string>;
  pricePaise: number;
  compareAtPaise: number | null;
  weightGrams: number;
  isActive: boolean;
  stockStatus: "in_stock" | "made_to_order";
  /** Bulk price tiers — present on product detail responses. */
  tiers?: PriceTier[];
  /** Backend response field name for the same tiers. */
  priceTiers?: PriceTier[];
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  baseImage: string | null;
  isActive: boolean;
  isFeatured: boolean;
  ratingAvg: number;
  ratingCount: number;
  leadTimeDaysMin: number;
  leadTimeDaysMax: number;
  /** §4 columns below may be projected away by list endpoints. */
  description?: string;
  specJson?: ProductSpecJson | null;
  imagesJson?: string[];
  artworkMethods?: ArtworkMethod[];
  /**
   * Server-computed lowest active-variant price (paise). §5 does not fix the
   * list-item shape — when absent, getMinPricePaise() derives it from
   * embedded variants.
   */
  minPricePaise?: number | null;
  /** Backend response field name for the same list-page minimum. */
  priceFromPaise?: number | null;
  categoryName?: string;
  categorySlug?: string;
  category?: Pick<Category, "id" | "name" | "slug" | "family" | "imageUrl"> | null;
  /** Embedded on product detail; some list responses include it for price display. */
  variants?: Variant[];
}

/** GET /api/v1/products/:slug — optionGroups → options → variants → tiers. */
export type ProductDetail = Product & {
  optionGroups: OptionGroup[];
  variants: Variant[];
  priceFromPaise?: number | null;
};

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ProductListParams {
  category?: string;
  family?: CategoryFamily;
  q?: string;
  /** Integer paise per §4 — §5 does not state the unit; see report. */
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page?: number;
  limit?: number;
}

const CATEGORIES_PATH = "/api/v1/categories";
const PRODUCTS_PATH = "/api/v1/products";

function buildProductQuery(params: ProductListParams): string {
  const search = new URLSearchParams();
  const entries: [string, string | number | undefined][] = [
    ["category", params.category],
    ["family", params.family],
    ["q", params.q],
    ["minPrice", params.minPrice],
    ["maxPrice", params.maxPrice],
    ["sort", params.sort],
    ["page", params.page],
    ["limit", params.limit],
  ];
  for (const [key, value] of entries) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/**
 * The backend may answer with a bare array plus pagination in the envelope's
 * top-level meta (which apiRequest drops). Normalize both shapes so every
 * caller sees PaginatedResponse.
 */
function toPaged<T>(payload: PaginatedResponse<T> | T[]): PaginatedResponse<T> {
  if (Array.isArray(payload)) {
    return { items: payload, meta: { total: payload.length, page: 1, limit: payload.length } };
  }
  return payload;
}

function flattenCategoryTree(categories: Category[]): Category[] {
  return categories.flatMap((category) => [
    { ...category, children: undefined },
    ...flattenCategoryTree(category.children ?? []),
  ]);
}

export const catalogService = {
  /** GET /api/v1/categories — public, active categories. */
  getCategories: async (): Promise<Category[]> => {
    const data = await apiRequest<
      Category[] | PaginatedResponse<Category> | { categories: Category[] }
    >(CATEGORIES_PATH);
    if (Array.isArray(data)) return data;
    if ("categories" in data) return flattenCategoryTree(data.categories);
    return data.items;
  },

  /** GET /api/v1/categories/:slug */
  getCategoryBySlug: (slug: string): Promise<Category> =>
    apiRequest<Category>(`${CATEGORIES_PATH}/${encodeURIComponent(slug)}`),

  /** GET /api/v1/products — filter / sort / paginate. */
  listProducts: async (params: ProductListParams = {}): Promise<PaginatedResponse<Product>> =>
    toPaged(await apiRequest<PaginatedResponse<Product> | Product[]>(`${PRODUCTS_PATH}${buildProductQuery(params)}`)),

  /** GET /api/v1/products/:slug — full detail for the PDP configurator. */
  getProductBySlug: (slug: string): Promise<ProductDetail> =>
    apiRequest<ProductDetail>(`${PRODUCTS_PATH}/${encodeURIComponent(slug)}`),
};

/** Lowest active-variant price in paise; null when the product has no priced variant yet. */
export function getMinPricePaise(product: Product): number | null {
  if (typeof product.minPricePaise === "number") {
    return product.minPricePaise;
  }
  if (typeof product.priceFromPaise === "number") {
    return product.priceFromPaise;
  }
  const prices = (product.variants ?? [])
    .filter((variant) => variant.isActive)
    .map((variant) => variant.pricePaise);
  return prices.length > 0 ? Math.min(...prices) : null;
}
