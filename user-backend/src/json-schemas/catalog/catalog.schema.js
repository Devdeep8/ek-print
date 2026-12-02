// src/json-schemas/catalog/catalog.schema.js
// Public catalog read endpoints — query/params only, no bodies.

const CATEGORY_FAMILIES = [
  'corporate_stationery',
  'marketing_materials',
  'corporate_identity',
  'packaging',
  'labels_stickers',
  'custom_printing',
  'photo_personalization'
];

const PRODUCT_SORTS = ['popular', 'price_asc', 'price_desc', 'newest'];

const SLUG_PATTERN = '^[a-z0-9]+(?:-[a-z0-9]+)*$';

export const categorySlugParamSchema = {
  type: 'object',
  required: ['slug'],
  additionalProperties: false,
  properties: {
    slug: { type: 'string', minLength: 1, maxLength: 160, pattern: SLUG_PATTERN }
  }
};

export const productSlugParamSchema = {
  type: 'object',
  required: ['slug'],
  additionalProperties: false,
  properties: {
    slug: { type: 'string', minLength: 1, maxLength: 160, pattern: SLUG_PATTERN }
  }
};

export const listProductsQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    category: { type: 'string', minLength: 1, maxLength: 160, pattern: SLUG_PATTERN },
    family: { type: 'string', enum: CATEGORY_FAMILIES },
    q: { type: 'string', minLength: 1, maxLength: 100 },
    // Integer paise — matches the money columns (never rupee floats)
    minPrice: { type: 'integer', minimum: 0 },
    maxPrice: { type: 'integer', minimum: 0 },
    sort: { type: 'string', enum: PRODUCT_SORTS, default: 'popular' },
    page: { type: 'integer', minimum: 1, default: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 48, default: 12 }
  }
};
