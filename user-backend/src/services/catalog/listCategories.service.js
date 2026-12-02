// src/services/catalog/listCategories.service.js
import { BaseHandler } from '@src/libs/base.handler.js';

export class ListCategoriesService extends BaseHandler {
  /**
   * Active category tree (2 levels max) for the storefront navigation:
   * roots ordered by sortOrder, each carrying its active children and an
   * active-product count per category.
   */
  async run () {
    const { Category, Product, sequelize } = this.context.models;

    const rows = await Category.findAll({
      where: { isActive: true },
      attributes: {
        include: [
          [sequelize.fn('COUNT', sequelize.col('products.id')), 'productCount']
        ]
      },
      include: [{
        model: Product,
        as: 'products',
        attributes: [],
        required: false,
        where: { isActive: true }
      }],
      group: ['Category.id'],
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC']
      ],
      subQuery: false
    });

    const byParent = new Map();
    const categories = rows.map((row) => {
      const plain = row.toJSON();
      plain.productCount = Number(plain.productCount || 0);
      return plain;
    });

    categories.forEach((category) => {
      const key = category.parentId || null;
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key).push(category);
    });

    const roots = byParent.get(null) || [];
    roots.forEach((root) => {
      root.children = byParent.get(root.id) || [];
    });

    return { categories: roots };
  }
}
