'use strict';

const specs = {
  'visiting-cards': {
    trimWidthMm: 90, trimHeightMm: 54, bleedMm: 3, safeMarginMm: 3,
    variantSizes: { square: { trimWidthMm: 65, trimHeightMm: 65 } },
    surfaces: ['front', 'back'], supportedObjects: ['text', 'image', 'shape']
  },
  'premium-letterheads': {
    trimWidthMm: 210, trimHeightMm: 297, bleedMm: 3, safeMarginMm: 6,
    surfaces: ['front'], supportedObjects: ['text', 'image', 'shape']
  },
  'a5-promotional-flyers': {
    trimWidthMm: 148, trimHeightMm: 210, bleedMm: 3, safeMarginMm: 5,
    surfaces: ['front', 'back'], supportedObjects: ['text', 'image', 'shape']
  },
  'tri-fold-brochures': {
    trimWidthMm: 297, trimHeightMm: 210, bleedMm: 3, safeMarginMm: 5,
    surfaces: ['outside', 'inside'], supportedObjects: ['text', 'image', 'shape']
  },
  'pvc-id-cards': {
    trimWidthMm: 86, trimHeightMm: 54, bleedMm: 3, safeMarginMm: 4,
    surfaces: ['front', 'back'], supportedObjects: ['text', 'image', 'shape']
  },
  'paper-shopping-bags': {
    trimWidthMm: 180, trimHeightMm: 230, bleedMm: 5, safeMarginMm: 8,
    surfaces: ['front', 'back'], supportedObjects: ['text', 'image', 'shape']
  },
  'custom-product-boxes': {
    trimWidthMm: 150, trimHeightMm: 100, bleedMm: 3, safeMarginMm: 6,
    surfaces: ['front'], supportedObjects: ['text', 'image', 'shape'], packagingPanel: 'front'
  },
  'custom-product-labels': {
    trimWidthMm: 90, trimHeightMm: 55, bleedMm: 3, safeMarginMm: 4,
    surfaces: ['front'], supportedObjects: ['text', 'image', 'shape']
  },
  'photo-desk-calendars': {
    trimWidthMm: 210, trimHeightMm: 148, bleedMm: 3, safeMarginMm: 5,
    surfaces: ['page-1', 'page-2', 'page-3', 'page-4', 'page-5', 'page-6', 'page-7', 'page-8', 'page-9', 'page-10', 'page-11', 'page-12', 'cover'],
    supportedObjects: ['text', 'image', 'shape']
  },
  'event-posters': {
    trimWidthMm: 420, trimHeightMm: 594, bleedMm: 3, safeMarginMm: 8,
    surfaces: ['front'], supportedObjects: ['text', 'image', 'shape']
  }
};

module.exports = {
  up: async (queryInterface) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      for (const [slug, editor] of Object.entries(specs)) {
        await queryInterface.sequelize.query(
          `UPDATE products SET spec_json = COALESCE(spec_json, '{}'::jsonb) || CAST(:editor AS jsonb), updated_at = NOW() WHERE slug = :slug`,
          { replacements: { slug, editor: JSON.stringify({ editor }) }, transaction }
        );
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      for (const slug of Object.keys(specs)) {
        await queryInterface.sequelize.query(
          `UPDATE products SET spec_json = COALESCE(spec_json, '{}'::jsonb) - 'editor', updated_at = NOW() WHERE slug = :slug`,
          { replacements: { slug }, transaction }
        );
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
