// src/services/catalog/getCategoryBySlug.service.js
import { BaseHandler } from '@src/libs/base.handler.js';
import { AppError } from '@src/errors/app.error.js';
import Errors from '@src/errors/errorCodes.js';

export class GetCategoryBySlugService extends BaseHandler {
  /**
   * One active category by slug with its active children and product counts.
   * Missing or deactivated categories are a 404 — no partial listings.
   */
  async run () {
    const { Category, Product, sequelize } = this.context.models;
    const { slug } = this.args;

    const category = await Category.findOne({
      where: { slug, isActive: true }
    });

    if (!category) {
      throw new AppError(Errors.CATEGORY_NOT_FOUND, {
        traceId: this.traceId,
        message: `Category not found: ${slug}`
      });
    }

    const children = await Category.findAll({
      where: { parentId: category.id, isActive: true },
      order: [['sortOrder', 'ASC'], ['name', 'ASC']]
    });

    // Product counts per category in one grouped query (categoryId -> count)
    const countRows = await Product.findAll({
      where: { isActive: true },
      attributes: [
        'categoryId',
        [sequelize.fn('COUNT', sequelize.col('Product.id')), 'count']
      ],
      group: ['Product.category_id']
    });
    const countByCategory = new Map(
      countRows.map((row) => [row.categoryId, Number(row.get('count') || 0)])
    );

    return {
      ...category.toJSON(),
      productCount: countByCategory.get(category.id) || 0,
      children: children.map((child) => ({
        ...child.toJSON(),
        productCount: countByCategory.get(child.id) || 0
      }))
    };
  }
}
