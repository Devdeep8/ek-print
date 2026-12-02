'use strict';

const { createHash } = require('crypto');

const ids = {
  corporate: 'a1000000-0000-4000-8000-000000000001',
  marketing: 'a1000000-0000-4000-8000-000000000002',
  identity: 'a1000000-0000-4000-8000-000000000003',
  packaging: 'a1000000-0000-4000-8000-000000000004',
  labels: 'a1000000-0000-4000-8000-000000000005',
  photo: 'a1000000-0000-4000-8000-000000000007'
};

const categoryData = [
  ['Letterheads', 'letterheads', 'corporate_stationery', ids.corporate],
  ['Flyers & Leaflets', 'flyers-leaflets', 'marketing_materials', ids.marketing],
  ['Brochures', 'brochures', 'marketing_materials', ids.marketing],
  ['PVC ID Cards', 'pvc-id-cards', 'corporate_identity', ids.identity],
  ['Paper Bags', 'paper-bags', 'packaging', ids.packaging],
  ['Product Boxes', 'product-boxes', 'packaging', ids.packaging],
  ['Product Labels', 'product-labels', 'labels_stickers', ids.labels],
  ['Photo Calendars', 'photo-calendars', 'photo_personalization', ids.photo],
  ['Posters & Banners', 'posters-banners', 'marketing_materials', ids.marketing]
].map(([name, slug, family, parentId], index) => ({
  id: `a2000000-0000-4000-8000-${String(index + 2).padStart(12, '0')}`,
  name,
  slug,
  family,
  parent_id: parentId,
  sort_order: index + 2
}));

const productData = [
  {
    name: 'Premium Letterheads', slug: 'premium-letterheads', category: 0,
    description: 'Crisp, full-colour letterheads on smooth uncoated stock for everyday business correspondence.',
    image: '/images/products/letterheads.svg', sku: 'LH-A4-100', weight: 5,
    prices: [5000, 3500, 2500, 2000]
  },
  {
    name: 'A5 Promotional Flyers', slug: 'a5-promotional-flyers', category: 1,
    description: 'Bright, double-sided A5 flyers on sturdy art paper for offers, launches and local campaigns.',
    image: '/images/products/flyers.svg', sku: 'FL-A5-170', weight: 4,
    prices: [2500, 1200, 800, 600]
  },
  {
    name: 'Tri-fold Brochures', slug: 'tri-fold-brochures', category: 2,
    description: 'A polished six-panel brochure with rich colour and a clean fold for menus, services and product stories.',
    image: '/images/products/brochures.svg', sku: 'BR-A4-170', weight: 8,
    prices: [6500, 4200, 3200, 2400]
  },
  {
    name: 'PVC ID Cards', slug: 'pvc-id-cards', category: 3,
    description: 'Durable full-colour PVC identification cards for teams, events and membership programmes.',
    image: '/images/products/identity-cards.svg', sku: 'ID-PVC-STD', weight: 8,
    prices: [13000, 9500, 8000, 7000]
  },
  {
    name: 'Paper Shopping Bags', slug: 'paper-shopping-bags', category: 4,
    description: 'Sturdy kraft paper bags with twisted handles and a generous print area for your shop or event.',
    image: '/images/products/paper-bags.svg', sku: 'BAG-KRAFT-M', weight: 60,
    prices: [16000, 12500, 9500, 8000]
  },
  {
    name: 'Custom Product Boxes', slug: 'custom-product-boxes', category: 5,
    description: 'Made-to-order folding cartons with a clean full-colour finish for retail products and gifting.',
    image: '/images/products/packaging.svg', sku: 'BOX-FOLD-M', weight: 90,
    prices: [36000, 28000, 22000, 18000]
  },
  {
    name: 'Custom Product Labels', slug: 'custom-product-labels', category: 6,
    description: 'Colourful adhesive labels for jars, bottles and boxes, supplied in practical sheet format.',
    image: '/images/products/labels-stickers.svg', sku: 'LBL-SHEET-A4', weight: 3,
    prices: [1200, 800, 500, 350]
  },
  {
    name: 'Photo Desk Calendars', slug: 'photo-desk-calendars', category: 7,
    description: 'A compact tent-style desk calendar with a custom photo for every month and a sturdy stand.',
    image: '/images/products/photo-calendars.svg', sku: 'CAL-DESK-12M', weight: 180,
    prices: [18000, 13000, 10000, 8500]
  },
  {
    name: 'Event Posters', slug: 'event-posters', category: 8,
    description: 'Large-format colour posters with a smooth finish for storefronts, events and announcements.',
    image: '/images/products/posters.svg', sku: 'POSTER-A2-170', weight: 35,
    prices: [7000, 5500, 4000, 3000]
  }
];

const tierQuantities = [100, 250, 500, 1000];
const timestamped = (rows, now) => rows.map((row) => ({
  ...row,
  created_at: now,
  updated_at: now
}));

module.exports = {
  up: async (queryInterface) => {
    const transaction = await queryInterface.sequelize.transaction();
    const now = new Date();

    try {
      const categoryRows = categoryData.map((category, index) => ({
        ...category,
        id: `a2000000-0000-4000-8000-${String(index + 2).padStart(12, '0')}`,
        is_active: true,
        image_url: null
      }));

      await queryInterface.bulkUpdate('categories', { name: 'Corporate Stationery' }, { id: ids.corporate }, { transaction });
      await queryInterface.bulkUpdate('categories', { name: 'Marketing Materials' }, { id: ids.marketing }, { transaction });
      await queryInterface.bulkUpdate('categories', { name: 'Corporate Identity' }, { id: ids.identity }, { transaction });
      await queryInterface.bulkUpdate('categories', { name: 'Packaging' }, { id: ids.packaging }, { transaction });
      await queryInterface.bulkUpdate('categories', { name: 'Labels & Stickers' }, { id: ids.labels }, { transaction });
      await queryInterface.bulkUpdate('categories', { name: 'Custom Printing' }, { id: 'a1000000-0000-4000-8000-000000000006' }, { transaction });

      await queryInterface.bulkInsert('categories', timestamped(categoryRows, now), { transaction });

      const products = productData.map((product, index) => ({
        id: `a3000000-0000-4000-8000-${String(index + 2).padStart(12, '0')}`,
        category_id: categoryRows[product.category].id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        spec_json: JSON.stringify({ artwork: ['upload', 'design_assistance'] }),
        base_image: product.image,
        images_json: JSON.stringify([product.image]),
        artwork_methods: ['upload', 'design_assistance'],
        lead_time_days_min: 3,
        lead_time_days_max: 6,
        is_active: true,
        is_featured: index < 6,
        rating_avg: 0,
        rating_count: 0
      }));
      await queryInterface.bulkInsert('products', timestamped(products, now), { transaction });

      const emptyOptionsHash = createHash('sha256').update('{}').digest('hex');
      const variants = productData.map((product, index) => ({
        id: `a6000000-0000-4000-8000-${String(index + 4).padStart(12, '0')}`,
        product_id: products[index].id,
        sku: product.sku,
        option_combo_json: JSON.stringify({}),
        option_combo_hash: emptyOptionsHash,
        price_paise: product.prices[0],
        compare_at_paise: null,
        weight_grams: product.weight,
        is_active: true,
        stock_status: 'made_to_order'
      }));
      await queryInterface.bulkInsert('variants', timestamped(variants, now), { transaction });

      const tiers = productData.flatMap((product, productIndex) =>
        tierQuantities.map((minQty, tierIndex) => ({
          id: `a7000000-0000-4000-8000-${String(13 + productIndex * 4 + tierIndex).padStart(12, '0')}`,
          variant_id: variants[productIndex].id,
          min_qty: minQty,
          price_paise: product.prices[tierIndex]
        }))
      );
      await queryInterface.bulkInsert('price_tiers', timestamped(tiers, now), { transaction });
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const productIds = productData.map((_, index) =>
        `a3000000-0000-4000-8000-${String(index + 2).padStart(12, '0')}`
      );
      const categoryIds = categoryData.map((_, index) =>
        `a2000000-0000-4000-8000-${String(index + 2).padStart(12, '0')}`
      );
      const variantIds = productData.map((_, index) =>
        `a6000000-0000-4000-8000-${String(index + 4).padStart(12, '0')}`
      );

      await queryInterface.bulkDelete('price_tiers', { variant_id: variantIds }, { transaction });
      await queryInterface.bulkDelete('variants', { product_id: productIds }, { transaction });
      await queryInterface.bulkDelete('products', { id: productIds }, { transaction });
      await queryInterface.bulkDelete('categories', { id: categoryIds }, { transaction });
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
