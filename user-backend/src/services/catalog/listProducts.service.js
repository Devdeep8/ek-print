// src/services/catalog/listProducts.service.js
import { Op } from 'sequelize';
import { BaseHandler } from '@src/libs/base.handler.js';
import { resolveLowestUnitPrice } from '@src/services/catalog/pricing.util.js';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;

// Cheapest active variant price per product — correlated subquery so filter
// and sort work without joining variants into the paginated query.
const MIN_VARIANT_PRICE = (productIdColumn) => (
  `(SELECT MIN(v.price_paise) FROM variants v WHERE v.product_id = ${productIdColumn} AND v.is_active = true)`
);

export class ListProductsService extends BaseHandler {
  /**
   * Paginated product listing for the storefront.
   * Filters: category (slug, includes its children), family, q (ILIKE
   * name/description), minPrice/maxPrice (paise, against the cheapest active
   * variant). Sort: popular | price_asc | price_desc | newest. Prices in the
   * response are per-unit paise ("priceFromPaise" = cheapest possible unit).
   */
  async run () {
    const { Product, Category, Variant, PriceTier } = this.context.models;
    const {
      category,
      family,
      q,
      minPrice,
      maxPrice,
      sort = 'popular',
      page = 1,
      limit = DEFAULT_LIMIT
    } = this.args;

    const safeLimit = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const where = { isActive: true };

    // Category slug (with children) and/or family resolve to category ids
    const categoryIds = await this.resolveCategoryIds(Category, { category, family });
    if (categoryIds !== null) {
      if (categoryIds.length === 0) {
        return this.emptyResult(safePage, safeLimit);
      }
      where.categoryId = { [Op.in]: categoryIds };
    }

    if (q) {
      const pattern = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: pattern } },
        { description: { [Op.iLike]: pattern } }
      ];
    }

    const minVariantPrice = MIN_VARIANT_PRICE('"Product"."id"');
    if (Number.isFinite(minPrice)) {
      where[Op.and] = [
        ...(where[Op.and] || []),
        sequelizeLiteral(this.context, `${minVariantPrice} >= ${Math.max(Math.trunc(minPrice), 0)}`)
      ];
    }
    if (Number.isFinite(maxPrice)) {
      where[Op.and] = [
        ...(where[Op.and] || []),
        sequelizeLiteral(this.context, `${minVariantPrice} <= ${Math.max(Math.trunc(maxPrice), 0)}`)
      ];
    }

    const order = {
      popular: [['isFeatured', 'DESC'], ['ratingCount', 'DESC'], ['createdAt', 'ASC']],
      newest: [['createdAt', 'DESC']],
      price_asc: [[sequelizeLiteral(this.context, minVariantPrice), 'ASC']],
      price_desc: [[sequelizeLiteral(this.context, minVariantPrice), 'DESC']]
    }[sort] || [['isFeatured', 'DESC'], ['ratingCount', 'DESC'], ['createdAt', 'ASC']];

    // Two-step fetch: paginate on the product table alone (no join row
    // multiplication), then hydrate the page with variants + tiers.
    const { rows: idRows, count } = await Product.findAndCountAll({
      where,
      attributes: ['id'],
      order,
      limit: safeLimit,
      offset,
      distinct: true
    });

    if (count === 0 || idRows.length === 0) {
      return this.pageResult([], count, safePage, safeLimit);
    }

    const products = await Product.findAll({
      where: { id: { [Op.in]: idRows.map((row) => row.id) } },
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug', 'family'] },
        {
          model: Variant,
          as: 'variants',
          required: false,
          where: { isActive: true },
          attributes: ['id', 'sku', 'pricePaise', 'compareAtPaise', 'stockStatus'],
          include: [{
            model: PriceTier,
            as: 'priceTiers',
            attributes: ['minQty', 'pricePaise']
          }]
        }
      ]
    });

    // Preserve the paginated ordering from step 1
    const byId = new Map(products.map((product) => [product.id, product]));
    const items = idRows
      .map((row) => byId.get(row.id))
      .filter(Boolean)
      .map((product) => this.toListingItem(product));

    return this.pageResult(items, count, safePage, safeLimit);
  }

  /**
   * Category filter resolution. Returns null when neither category nor family
   * is given (no filter), otherwise the eligible category ids — the category
   * slug plus its children, optionally narrowed by family.
   */
  async resolveCategoryIds (Category, { category, family }) {
    if (!category && !family) return null;

    const where = { isActive: true };
    if (category) where.slug = category;
    if (family) where.family = family;

    const matches = await Category.findAll({ where });

    if (!category) {
      return matches.map((row) => row.id);
    }

    // Category slug given: include its children (tree is 2 levels max).
    // When family is also present it already narrowed `matches` via where.
    const roots = matches;
    const children = await Category.findAll({
      where: { isActive: true, parentId: { [Op.in]: roots.map((row) => row.id) } }
    });

    return [...roots.map((row) => row.id), ...children.map((row) => row.id)];
  }

  toListingItem (product) {
    const plain = product.toJSON();
    const variants = Array.isArray(plain.variants) ? plain.variants : [];

    const priceFromPaise = variants.length > 0
      ? Math.min(...variants.map((variant) => resolveLowestUnitPrice(variant)))
      : null;

    return {
      id: plain.id,
      name: plain.name,
      slug: plain.slug,
      description: plain.description,
      baseImage: plain.baseImage,
      category: plain.category || null,
      isFeatured: plain.isFeatured,
      ratingAvg: plain.ratingAvg,
      ratingCount: plain.ratingCount,
      leadTimeDaysMin: plain.leadTimeDaysMin,
      leadTimeDaysMax: plain.leadTimeDaysMax,
      artworkMethods: plain.artworkMethods,
      priceFromPaise,
      variantCount: variants.length
    };
  }

  pageResult (items, total, page, limit) {
    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        hasMore: page * limit < total
      }
    };
  }

  emptyResult (page, limit) {
    return this.pageResult([], 0, page, limit);
  }
}

// Literal helper — pulls the sequelize instance from the request context
function sequelizeLiteral (context, sql) {
  return context.models.sequelize.literal(sql);
}
