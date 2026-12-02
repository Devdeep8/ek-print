// src/services/catalog/getProductBySlug.service.js
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';
import { resolveLowestUnitPrice } from '@src/services/catalog/pricing.util.js';

export class GetProductBySlugService extends BaseHandler {
  /**
   * Full product payload for the PDP configurator: product + category +
   * optionGroups (sorted) → options (sorted) → active variants with their
   * price tiers (sorted by minQty). 404 when missing or deactivated.
   */
  async run () {
    const { Product, Category, OptionGroup, Option, Variant, PriceTier } = this.context.models;
    const { slug } = this.args;

    const product = await Product.findOne({
      where: { slug, isActive: true },
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug', 'family', 'imageUrl'] },
        {
          model: OptionGroup,
          as: 'optionGroups',
          required: false,
          include: [{
            model: Option,
            as: 'options',
            required: false
          }]
        },
        {
          model: Variant,
          as: 'variants',
          required: false,
          where: { isActive: true },
          include: [{
            model: PriceTier,
            as: 'priceTiers',
            required: false
          }]
        }
      ],
      order: [
        [{ model: OptionGroup, as: 'optionGroups' }, 'sortOrder', 'ASC'],
        [{ model: OptionGroup, as: 'optionGroups' }, { model: Option, as: 'options' }, 'sortOrder', 'ASC'],
        [{ model: Variant, as: 'variants' }, 'pricePaise', 'ASC'],
        [{ model: Variant, as: 'variants' }, { model: PriceTier, as: 'priceTiers' }, 'minQty', 'ASC']
      ]
    });

    if (!product) {
      throw new AppError(Errors.PRODUCT_NOT_FOUND, {
        traceId: this.traceId,
        message: `Product not found: ${slug}`
      });
    }

    const plain = product.toJSON();
    const variants = Array.isArray(plain.variants) ? plain.variants : [];

    return {
      ...plain,
      priceFromPaise: variants.length > 0
        ? Math.min(...variants.map((variant) => resolveLowestUnitPrice(variant)))
        : null
    };
  }
}
